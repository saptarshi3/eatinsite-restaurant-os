package com.infinitycorp.resto.tables.service;
import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.auth.service.Tokens;
import com.infinitycorp.resto.tables.api.TableDtos.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import java.sql.SQLException;
import java.util.*;
import java.time.Instant;
/**
 * Tenant-scoped dining table management service covering CRUD, section renaming, out-of-service
 * toggles, QR token rotation, and waiter table-access enforcement.
 *
 * <p>Protects active sessions by preventing capacity reductions below the seated party size and
 * blocking out-of-service toggles while tables are occupied, awaiting payment, or awaiting cleaning.
 */
@Service
public class TableService {
 private final org.springframework.context.ApplicationEventPublisher events;
 private final JdbcTemplate db;private final AuditService audit;private final String base;
 public TableService(JdbcTemplate db,AuditService audit,@Value("${PUBLIC_BASE_URL:http://localhost:5173}") String base,org.springframework.context.ApplicationEventPublisher events){this.events=events;this.db=db;this.audit=audit;this.base=base;}
 @Transactional
 public UUID save(AuthUser admin,UUID id,Request r) {
  String section=normalizeSection(r.section());
  try {
   if(id==null){
    id=UUID.randomUUID();
    db.update("INSERT INTO dining_table(id,restaurant_id,number,capacity,section,qr_token) VALUES (?,?,?,?,?,?)",id,admin.restaurantId(),r.number(),r.capacity(),section,Tokens.random());
   } else {
    lock(admin.restaurantId(),id);
    Integer activeParty=activePartySize(admin.restaurantId(),id);
    if(activeParty!=null && r.capacity()<activeParty){
     throw AppException.conflict("CAPACITY_BELOW_PARTY_SIZE","Cannot reduce capacity below currently seated party size ("+activeParty+")");
    }
    require(db.update("UPDATE dining_table SET number=?,capacity=?,section=? WHERE id=? AND restaurant_id=?",r.number(),r.capacity(),section,id,admin.restaurantId()));
   }
  } catch (DataIntegrityViolationException ex) {
   if(isUniqueViolation(ex)) throw AppException.conflict("DUPLICATE_TABLE_NUMBER","Table number "+r.number()+" already exists");
   throw ex;
  }
  events.publishEvent(new com.infinitycorp.resto.realtime.DomainEvent.TableChanged(admin.restaurantId(),id));
  audit.log(admin,"TABLE_CHANGED","dining_table",id.toString(),Map.of("number",Integer.toString(r.number()),"capacity",Integer.toString(r.capacity())));
  return id;
 }
 @Transactional
 public int renameSection(AuthUser admin,String fromSection,String toSection) {
  if(!admin.isAdmin()) throw AppException.forbidden("Section rename requires manager");
  String from=normalizeSection(fromSection);
  String to=normalizeSection(toSection);
  if(from==null || to==null) throw new AppException(HttpStatus.BAD_REQUEST,"VALIDATION","Section names cannot be blank");
  int updated=db.update("UPDATE dining_table SET section=? WHERE restaurant_id=? AND section=?",to,admin.restaurantId(),from);
  if(updated==0) throw AppException.notFound("Section");
  audit.log(admin,"SECTION_RENAMED","dining_table",from,Map.of("fromSection",from,"toSection",to,"updatedTables",Integer.toString(updated)));
  events.publishEvent(new com.infinitycorp.resto.realtime.DomainEvent.TableChanged(admin.restaurantId(),admin.restaurantId()));
  return updated;
 }
 @Transactional
 public void state(AuthUser admin,UUID id,boolean unavailable){
  lock(admin.restaurantId(),id);
  if(unavailable){
   Long active=db.queryForObject("SELECT count(*) FROM table_session WHERE restaurant_id=? AND table_id=? AND status IN ('OCCUPIED','PAYMENT_PENDING','NEEDS_CLEANING')",Long.class,admin.restaurantId(),id);
   if(active!=null && active>0) throw AppException.conflict("TABLE_BUSY","Cannot mark a table out of service while it has an active dining session");
  }
  require(db.update("UPDATE dining_table SET out_of_service=? WHERE id=? AND restaurant_id=?",unavailable,id,admin.restaurantId()));
  events.publishEvent(new com.infinitycorp.resto.realtime.DomainEvent.TableChanged(admin.restaurantId(),id));
  audit.log(admin,"TABLE_SERVICE_CHANGED","dining_table",id.toString(),Map.of("outOfService",Boolean.toString(unavailable)));
 }
 @Transactional
 public void rotate(AuthUser admin,UUID id){require(db.update("UPDATE dining_table SET qr_token=? WHERE id=? AND restaurant_id=?",Tokens.random(),id,admin.restaurantId()));events.publishEvent(new com.infinitycorp.resto.realtime.DomainEvent.TableChanged(admin.restaurantId(),id));audit.log(admin,"QR_ROTATED","dining_table",id.toString(),Map.of());}
 public byte[] qr(AuthUser admin,UUID id) {
  var tokens=db.query("SELECT qr_token FROM dining_table WHERE id=? AND restaurant_id=?",(r,n)->r.getString(1),id,admin.restaurantId());if(tokens.isEmpty())throw AppException.notFound("Table");
  try {var matrix=new com.google.zxing.qrcode.QRCodeWriter().encode(base+"/t/"+tokens.getFirst(),com.google.zxing.BarcodeFormat.QR_CODE,600,600);var output=new java.io.ByteArrayOutputStream();com.google.zxing.client.j2se.MatrixToImageWriter.writeToStream(matrix,"PNG",output);return output.toByteArray();}
  catch(java.io.IOException|com.google.zxing.WriterException e){throw new IllegalStateException("QR generation unavailable");}
 }
 @Transactional
 public void assign(AuthUser admin,UUID id,UUID waiter) {
  if(db.queryForList("SELECT id FROM app_user WHERE id=? AND restaurant_id=? FOR UPDATE",waiter,admin.restaurantId()).isEmpty())throw AppException.notFound("Waiter");
  if(Boolean.TRUE.equals(db.queryForObject("SELECT shift_managed FROM app_user WHERE id=? AND restaurant_id=?",Boolean.class,waiter,admin.restaurantId())) && db.queryForObject("SELECT count(*) FROM staff_shift WHERE waiter_id=? AND restaurant_id=? AND ended_at IS NULL",Long.class,waiter,admin.restaurantId())==0)throw AppException.conflict("OFF_DUTY","Start waiter shift before assignment");
  lock(admin.restaurantId(),id);
  if(db.queryForObject("SELECT count(*) FROM app_user WHERE id=? AND restaurant_id=? AND role='WAITER' AND status='ACTIVE'",Long.class,waiter,admin.restaurantId())!=1)throw AppException.notFound("Active waiter");
  db.update("UPDATE waiter_assignment SET valid_to=now() WHERE table_id=? AND restaurant_id=? AND valid_to IS NULL",id,admin.restaurantId());
  db.update("INSERT INTO waiter_assignment(restaurant_id,table_id,waiter_id) VALUES (?,?,?)",admin.restaurantId(),id,waiter);
  events.publishEvent(new com.infinitycorp.resto.realtime.DomainEvent.TableChanged(admin.restaurantId(),id));
  audit.log(admin,"WAITER_ASSIGNED","dining_table",id.toString(),Map.of("waiterId",waiter.toString()));
 }
 @Transactional
 public void unassign(AuthUser admin,UUID id) {
  if(!admin.isAdmin()) throw AppException.forbidden("Waiter unassignment requires manager");
  lock(admin.restaurantId(),id);
  db.update("UPDATE waiter_assignment SET valid_to=now() WHERE table_id=? AND restaurant_id=? AND valid_to IS NULL",id,admin.restaurantId());
  events.publishEvent(new com.infinitycorp.resto.realtime.DomainEvent.TableChanged(admin.restaurantId(),id));
  audit.log(admin,"WAITER_UNASSIGNED","dining_table",id.toString(),Map.of());
 }
 @Transactional
 public void reassign(AuthUser admin,UUID old,UUID next){var ids=db.query("SELECT table_id FROM waiter_assignment WHERE waiter_id=? AND restaurant_id=? AND valid_to IS NULL ORDER BY table_id",(r,n)->r.getObject(1,UUID.class),old,admin.restaurantId());for(UUID id:ids)assign(admin,id,next);}
 public void lock(UUID rid,UUID id){if(db.query("SELECT id FROM dining_table WHERE id=? AND restaurant_id=? FOR UPDATE",(r,n)->r.getObject(1,UUID.class),id,rid).isEmpty())throw AppException.notFound("Table");}
 public void access(AuthUser user,UUID table) {
  if(db.queryForObject("SELECT count(*) FROM dining_table WHERE id=? AND restaurant_id=?",Long.class,table,user.restaurantId())!=1)throw AppException.notFound("Table");
  if(!user.isAdmin() && user.role()!=Role.CASHIER && db.queryForObject("SELECT count(*) FROM waiter_assignment WHERE table_id=? AND restaurant_id=? AND waiter_id=? AND valid_to IS NULL",Long.class,table,user.restaurantId(),user.userId())!=1)throw AppException.notFound("Assigned table");
 }
 public List<SectionSummary> sections(AuthUser user) {
  String sql="""
    SELECT coalesce(nullif(btrim(t.section),''),'Unassigned') AS sec,
      count(t.id)::int AS table_count,
      coalesce(sum(t.capacity),0)::int AS total_capacity,
      count(s.id) FILTER (WHERE s.id IS NOT NULL)::int AS occupied_count,
      count(t.id) FILTER (WHERE NOT t.out_of_service AND s.id IS NULL)::int AS available_count,
      coalesce(sum(greatest(0,
        coalesce((SELECT b.total_paise FROM bill b WHERE b.restaurant_id=t.restaurant_id AND b.session_id=s.id AND b.status IN ('OPEN','PAYMENT_REQUESTED')),0)
        - coalesce((SELECT sum(p.amount_paise) FROM payment p JOIN bill b ON b.id=p.bill_id AND b.restaurant_id=p.restaurant_id WHERE p.restaurant_id=t.restaurant_id AND b.session_id=s.id AND b.status IN ('OPEN','PAYMENT_REQUESTED') AND p.status IN ('SUCCEEDED','REFUNDED') AND NOT p.captured_unallocated),0)
      )),0)::bigint AS outstanding_paise
    FROM dining_table t
    LEFT JOIN table_session s ON s.table_id=t.id AND s.restaurant_id=t.restaurant_id AND s.status<>'CLOSED'
    WHERE t.restaurant_id=?
    GROUP BY sec
    ORDER BY sec
    """;
  return db.query(sql,(r,n)->new SectionSummary(
    r.getString("sec"),r.getInt("table_count"),r.getInt("total_capacity"),
    r.getInt("occupied_count"),r.getInt("available_count"),r.getLong("outstanding_paise")
  ),user.restaurantId());
 }
 public List<WaiterWorkload> waiterWorkloads(AuthUser user) {
  String sql="""
    SELECT u.id,u.full_name,u.status,
      EXISTS(SELECT 1 FROM staff_shift sh WHERE sh.restaurant_id=u.restaurant_id AND sh.waiter_id=u.id AND sh.ended_at IS NULL) AS shift_active,
      count(a.table_id)::int AS assigned_count,
      count(s.id) FILTER (WHERE s.id IS NOT NULL)::int AS active_sessions,
      coalesce(array_agg(t.number ORDER BY t.number) FILTER (WHERE t.number IS NOT NULL),ARRAY[]::int[]) AS table_numbers
    FROM app_user u
    LEFT JOIN waiter_assignment a ON a.restaurant_id=u.restaurant_id AND a.waiter_id=u.id AND a.valid_to IS NULL
    LEFT JOIN dining_table t ON t.restaurant_id=u.restaurant_id AND t.id=a.table_id
    LEFT JOIN table_session s ON s.restaurant_id=u.restaurant_id AND s.table_id=t.id AND s.status<>'CLOSED'
    WHERE u.restaurant_id=? AND u.role='WAITER' AND u.status='ACTIVE'
    GROUP BY u.id,u.full_name,u.status
    ORDER BY u.full_name
    """;
  return db.query(sql,(r,n)->{
   java.sql.Array arr=r.getArray("table_numbers");
   List<Integer> nums=new ArrayList<>();
   if(arr!=null){Integer[] raw=(Integer[])arr.getArray();if(raw!=null)nums.addAll(Arrays.asList(raw));}
   return new WaiterWorkload(r.getObject("id",UUID.class),r.getString("full_name"),r.getString("status"),r.getBoolean("shift_active"),r.getInt("assigned_count"),r.getInt("active_sessions"),nums);
  },user.restaurantId());
 }
 public List<View> map(AuthUser user) {
  boolean includeGuestName=user.role()!=Role.CASHIER;
  String sql="""
    SELECT t.*,s.id session_id,s.status session_status,s.party_size,s.started_at,s.occupied_at,
      a.waiter_id,u.full_name waiter_name,b.status bill_status,
      (SELECT coalesce(sum(oi.qty),0) FROM order_item oi JOIN customer_order o ON o.id=oi.order_id WHERE o.session_id=s.id AND o.restaurant_id=t.restaurant_id AND oi.status<>'CANCELLED') item_count,
      EXISTS(SELECT 1 FROM service_request sr WHERE sr.session_id=s.id AND sr.restaurant_id=t.restaurant_id AND sr.status<>'RESOLVED') open_request,
      nr.id AS next_res_id, lower(nr.during) AS next_res_at, nr.party_size AS next_res_party, nr.status AS next_res_status, nr.guest_name AS next_res_guest
    FROM dining_table t
    LEFT JOIN table_session s ON s.table_id=t.id AND s.restaurant_id=t.restaurant_id AND s.status<>'CLOSED'
    LEFT JOIN waiter_assignment a ON a.table_id=t.id AND a.restaurant_id=t.restaurant_id AND a.valid_to IS NULL
    LEFT JOIN app_user u ON u.id=a.waiter_id AND u.restaurant_id=t.restaurant_id
    LEFT JOIN bill b ON b.session_id=s.id AND b.restaurant_id=t.restaurant_id
    LEFT JOIN LATERAL (
      SELECT r.id,r.during,r.party_size,r.status,r.guest_name
      FROM reservation r
      WHERE r.restaurant_id=t.restaurant_id AND r.table_id=t.id
        AND r.status IN ('HELD','CONFIRMED','ARRIVED')
        AND upper(r.during) > now()
        AND (r.status<>'HELD' OR r.hold_expires_at > now())
      ORDER BY lower(r.during) ASC
      LIMIT 1
    ) nr ON true
    WHERE t.restaurant_id=?""";
  List<Object> args=new ArrayList<>();
  args.add(user.restaurantId());
  if(user.role()==Role.WAITER){
   sql+=" AND a.waiter_id=?";
   args.add(user.userId());
  }
  sql+=" ORDER BY t.number";
  return db.query(sql,(r,n)->{
   String status=r.getBoolean("out_of_service")?"OUT_OF_SERVICE":r.getString("session_status");
   int capacity=r.getInt("capacity");
   Integer party=(Integer)r.getObject("party_size");
   Integer remaining=party==null?null:Math.max(0,capacity-party);
   return new View(
     r.getObject("id",UUID.class),r.getInt("number"),capacity,r.getString("section"),
     r.getBoolean("out_of_service"),status==null?"FREE":status,
     r.getObject("session_id",UUID.class),r.getString("session_status"),
     party,remaining,
     r.getTimestamp("started_at")==null?null:r.getTimestamp("started_at").toInstant(),
     r.getTimestamp("occupied_at")==null?null:r.getTimestamp("occupied_at").toInstant(),
     r.getObject("waiter_id",UUID.class),r.getString("waiter_name"),
     r.getLong("item_count"),r.getBoolean("open_request"),r.getString("bill_status"),
     r.getObject("next_res_id",UUID.class),
     r.getTimestamp("next_res_at")==null?null:r.getTimestamp("next_res_at").toInstant(),
     (Integer)r.getObject("next_res_party"),
     r.getString("next_res_status"),
     includeGuestName?r.getString("next_res_guest"):null,
     Instant.now()
   );
  },args.toArray());
 }
 private Integer activePartySize(UUID rid,UUID tableId){
  var rows=db.query("SELECT party_size FROM table_session WHERE restaurant_id=? AND table_id=? AND status<>'CLOSED'",(r,n)->(Integer)r.getObject(1),rid,tableId);
  return rows.isEmpty()?null:rows.getFirst();
 }
 private String normalizeSection(String raw){
  if(raw==null) return null;
  String trimmed=raw.trim();
  return trimmed.isEmpty()?null:trimmed;
 }
 private boolean isUniqueViolation(Throwable error){
  for(Throwable cause=error;cause!=null;cause=cause.getCause())
   if(cause instanceof SQLException sql && "23505".equals(sql.getSQLState())) return true;
  return false;
 }
 private void require(int n){if(n!=1)throw AppException.notFound("Table");}
}
