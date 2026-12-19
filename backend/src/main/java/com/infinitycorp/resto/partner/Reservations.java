package com.infinitycorp.resto.partner;
import com.infinitycorp.resto.common.*;
import org.springframework.stereotype.Service;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.*;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpStatus;
import java.time.*;
import java.util.*;
@Service
public class Reservations {
 public record Window(Instant startAt,Instant endAt){}
 public record Available(UUID tableId,int tableNumber,int capacity){}
 public record Hold(UUID id,UUID tableId,int tableNumber,Instant startAt,Instant endAt,String status,Instant holdExpiresAt,long depositPaise){}
 private final JdbcTemplate db;private final AuditService audit;private final ReservationDepositPolicy deposits;private final TransactionTemplate attempt;private final int holdMinutes,defaultDuration,maxDuration,maxDays;
 public Reservations(JdbcTemplate db,AuditService audit,PlatformTransactionManager manager,Environment env,ReservationDepositPolicy deposits){
  this.db=db;this.audit=audit;this.deposits=deposits;attempt=new TransactionTemplate(manager);attempt.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
  holdMinutes=env.getProperty("app.partner.booking.hold-minutes",Integer.class,15);defaultDuration=env.getProperty("app.partner.booking.default-duration-minutes",Integer.class,120);maxDuration=env.getProperty("app.partner.booking.max-duration-minutes",Integer.class,240);maxDays=env.getProperty("app.partner.booking.max-days-ahead",Integer.class,365);
  if(holdMinutes<1||holdMinutes>60||defaultDuration<1||defaultDuration>maxDuration||maxDuration>1440||maxDays<1||maxDays>730)throw new IllegalStateException("Invalid partner booking configuration");
 }
 public Window range(OffsetDateTime start,OffsetDateTime end,Integer duration){
  if(start==null)throw invalidRange();Instant from=start.toInstant().truncatedTo(java.time.temporal.ChronoUnit.MICROS),to;
  try{to=end!=null?end.toInstant().truncatedTo(java.time.temporal.ChronoUnit.MICROS):from.plusSeconds(Math.multiplyExact((long)(duration==null?defaultDuration:duration),60));}catch(RuntimeException e){throw invalidRange();}
  if(duration!=null&&(duration<1||duration>maxDuration)||!to.isAfter(from)||Duration.between(from,to).compareTo(Duration.ofMinutes(maxDuration))>0||from.isBefore(Instant.now())||from.isAfter(Instant.now().plus(Duration.ofDays(maxDays))))throw invalidRange();return new Window(from,to);
 }
 private AppException invalidRange(){return new AppException(HttpStatus.BAD_REQUEST,"INVALID_BOOKING_RANGE","Provide a future range with explicit UTC offsets within booking limits");}
 private void party(int count){if(count<1||count>50)throw new AppException(HttpStatus.BAD_REQUEST,"INVALID_PARTY_SIZE","Party size must be between 1 and 50");}
 private java.sql.Timestamp ts(Instant value){return java.sql.Timestamp.from(value);}
 private void reclaim(UUID restaurant){
  var expired=db.query("UPDATE reservation SET status='EXPIRED' WHERE restaurant_id=? AND status='HELD' AND hold_expires_at<=now() RETURNING id",(row,n)->row.getObject(1,UUID.class),restaurant);
  for(UUID id:expired)audit.system(restaurant,"RESERVATION_HOLD_EXPIRED","reservation",id.toString(),Map.of());
 }
 private List<Available> candidates(UUID rid,Window window,int party,UUID table){return db.query("SELECT t.id,t.number,t.capacity FROM dining_table t WHERE t.restaurant_id=? AND t.capacity>=? AND NOT t.out_of_service AND (?::uuid IS NULL OR t.id=?::uuid) AND NOT EXISTS (SELECT 1 FROM reservation r WHERE r.restaurant_id=t.restaurant_id AND r.table_id=t.id AND r.status IN ('HELD','CONFIRMED','ARRIVED') AND r.during && tstzrange(?,?,'[)')) ORDER BY t.capacity,t.number,t.id",(row,n)->new Available(row.getObject(1,UUID.class),row.getInt(2),row.getInt(3)),rid,party,table,table,ts(window.startAt()),ts(window.endAt()));}
 public List<Available> availability(PartnerPrincipal partner,Window window,int party){partner.require("AVAILABILITY_READ");party(party);return attempt.execute(status->{active(partner);reclaim(partner.restaurantId());return candidates(partner.restaurantId(),window,party,null);});}
 private void active(PartnerPrincipal partner){if(db.queryForList("SELECT id FROM partner_key WHERE id=? AND restaurant_id=? AND status='ACTIVE' FOR SHARE",partner.partnerKeyId(),partner.restaurantId()).isEmpty())throw PartnerKeys.invalid();}
 public Hold hold(PartnerPrincipal partner,Window window,int party,String name,String phone,UUID requestedTable){
  partner.require("HOLD_CREATE");party(party);if(name==null||name.isBlank()||name.length()>120||phone==null||!phone.matches("\\+[1-9][0-9]{7,14}"))throw new AppException(HttpStatus.BAD_REQUEST,"VALIDATION","Guest name and international phone required");
  List<Available> tables=attempt.execute(status->{active(partner);reclaim(partner.restaurantId());if(requestedTable!=null&&db.queryForObject("SELECT count(*) FROM dining_table WHERE restaurant_id=? AND id=?",Long.class,partner.restaurantId(),requestedTable)==0)throw AppException.notFound("Table");return candidates(partner.restaurantId(),window,party,requestedTable);});
  for(Available table:tables){try{
   Hold held=attempt.execute(status->{active(partner);var selected=db.queryForList("SELECT id FROM dining_table WHERE restaurant_id=? AND id=? AND capacity>=? AND NOT out_of_service FOR UPDATE",partner.restaurantId(),table.tableId(),party);if(selected.isEmpty())return null;
    reclaim(partner.restaurantId());long deposit=deposits.snapshotAmount(partner.restaurantId());UUID id=UUID.randomUUID();Instant expires=db.queryForObject("INSERT INTO reservation(id,restaurant_id,partner_key_id,table_id,guest_name,guest_phone,party_size,during,hold_expires_at,deposit_paise) VALUES (?,?,?,?,?,?,?,tstzrange(?,?,'[)'),now()+(?*interval '1 minute'),?) RETURNING hold_expires_at",java.sql.Timestamp.class,id,partner.restaurantId(),partner.partnerKeyId(),table.tableId(),name,phone,party,ts(window.startAt()),ts(window.endAt()),holdMinutes,deposit).toInstant();
    audit.system(partner.restaurantId(),"RESERVATION_HELD","reservation",id.toString(),Map.of("partnerKeyId",partner.partnerKeyId().toString()));return new Hold(id,table.tableId(),table.tableNumber(),window.startAt(),window.endAt(),"HELD",expires,deposit);
   });if(held!=null)return held;
  }catch(org.springframework.dao.DataIntegrityViolationException conflict){if(!overlap(conflict))throw conflict;/* REQUIRES_NEW has rolled back before retrying another table. */}}
  throw new AppException(HttpStatus.CONFLICT,"NO_TABLE","No suitable table is available");
 }
 private boolean overlap(Throwable error){for(Throwable cause=error;cause!=null;cause=cause.getCause())if(cause instanceof java.sql.SQLException sql&&"23P01".equals(sql.getSQLState()))return true;return false;}
}
