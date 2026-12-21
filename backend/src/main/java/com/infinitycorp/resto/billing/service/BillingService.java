package com.infinitycorp.resto.billing.service;
import com.infinitycorp.resto.billing.api.BillingDtos.*;
import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.auth.service.Tokens;
import com.infinitycorp.resto.tables.service.TableService;
import com.infinitycorp.resto.sessions.service.SessionService;
import com.infinitycorp.resto.service.service.ServiceRequestService;
import com.infinitycorp.resto.realtime.DomainEvent;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.beans.factory.annotation.Value;
import java.util.*;
import java.time.*;
/**
 * Authoritative bill lifecycle service covering bill previews, bill requests, discounts, reopening,
 * manual counter payment recording, settlement with financial-year invoice numbering, and archived
 * receipt retrieval.
 *
 * <p>All monetary figures are integer paise. Session-level {@code FOR UPDATE} locks serialize bill
 * state changes and payment allocations. Waiters and kitchen staff cannot record payments; only
 * administrators ({@code OWNER}/{@code MANAGER}) may apply discounts, reopen paid bills, or write
 * off balances.
 */
@Service
public class BillingService {
 private final com.infinitycorp.resto.loyalty.LoyaltyEarning loyalty;private final JdbcTemplate db;private final BillLedger ledger;private final TableService tables;private final SessionService sessions;private final ServiceRequestService requests;private final AuditService audit;private final ApplicationEventPublisher events;private final String base;private final FinancialHistory history;private final com.infinitycorp.resto.partner.ReservationDepositAdjustment deposits;
 public BillingService(com.infinitycorp.resto.loyalty.LoyaltyEarning loyalty,JdbcTemplate db,BillLedger ledger,TableService tables,SessionService sessions,ServiceRequestService requests,AuditService audit,ApplicationEventPublisher events,FinancialHistory history,com.infinitycorp.resto.partner.ReservationDepositAdjustment deposits,@Value("${PUBLIC_BASE_URL:http://localhost:5173}") String base){this.loyalty=loyalty;this.db=db;this.ledger=ledger;this.tables=tables;this.sessions=sessions;this.requests=requests;this.audit=audit;this.events=events;this.base=base;this.history=history;this.deposits=deposits;}
 @Transactional
 public Bill guest(GuestSession g){lock(g);ledger.refreshOpen(g.restaurantId(),g.sessionId());return view(g.restaurantId(),billId(g));}
 @Transactional
 public Bill staff(AuthUser user,UUID id){var g=staffSession(user,id);lock(g);ledger.refreshOpen(g.restaurantId(),g.sessionId());return view(g.restaurantId(),id);}
 @Transactional
 public Bill request(GuestSession g){lock(g);UUID id=billId(g);var row=db.queryForMap("SELECT status FROM bill WHERE id=? AND restaurant_id=? FOR UPDATE",id,g.restaurantId());String status=row.get("status").toString();
  if("PAID".equals(status) || "PAYMENT_REQUESTED".equals(status))return view(g.restaurantId(),id);
  if(!"OPEN".equals(status) || ledger.charges(g.restaurantId(),g.sessionId()).isEmpty())throw AppException.conflict("BILL_NOT_READY","No active order lines to bill");
  ledger.refreshOpen(g.restaurantId(),g.sessionId());var before=ledger.totals(g.restaurantId(),g.sessionId());deposits.apply(g.restaurantId(),g.sessionId(),id,Math.subtractExact(before.totalPaise(),before.roundOffPaise()));ledger.refreshOpen(g.restaurantId(),g.sessionId());db.update("UPDATE bill SET status='PAYMENT_REQUESTED' WHERE id=? AND restaurant_id=?",id,g.restaurantId());db.update("UPDATE table_session SET status='PAYMENT_PENDING',version=version+1 WHERE id=? AND restaurant_id=?",g.sessionId(),g.restaurantId());
  if(db.queryForObject("SELECT total_paise FROM bill WHERE id=?",Long.class,id)==0)settle(g,id);else requests.billRequest(g);
  events.publishEvent(new DomainEvent.TableChanged(g.restaurantId(),g.tableId()));return view(g.restaurantId(),id);
 }
 @Transactional
 public Bill requestStaff(AuthUser user,UUID id,Long discount){return requestStaff(user,id,discount,null);}
 @Transactional
 public Bill requestStaff(AuthUser user,UUID id,Long discount,String discountReason){var g=staffSession(user,id);lock(g);
  if(discount!=null){if(db.queryForObject("SELECT count(*) FROM loyalty_bill_redemption WHERE restaurant_id=? AND bill_id=?",Long.class,user.restaurantId(),id)>0)throw AppException.conflict("LOYALTY_DISCOUNT_LOCKED","Loyalty redemption discount cannot be overwritten");if(!user.isAdmin())throw AppException.forbidden("Discount requires manager approval");if(discount<0)throw new AppException(org.springframework.http.HttpStatus.BAD_REQUEST,"VALIDATION","Discount cannot be negative");String trimmed=discountReason==null||discountReason.isBlank()?null:discountReason.trim();if(db.update("UPDATE bill SET discount_paise=?,discount_reason=? WHERE id=? AND restaurant_id=? AND status='OPEN'",discount,trimmed,id,user.restaurantId())!=1)throw AppException.conflict("BILL_LOCKED","Reopen unpaid bill before discount changes");var details=new LinkedHashMap<String,String>();details.put("paise",discount.toString());if(trimmed!=null)details.put("reason",trimmed);audit.log(user,"BILL_DISCOUNT","bill",id.toString(),details);}
  return request(g);
 }
 @Transactional
 public void reopen(AuthUser user,UUID id,String reason){var g=staffSession(user,id);lock(g);var b=db.queryForMap("SELECT status FROM bill WHERE id=? AND restaurant_id=? FOR UPDATE",id,user.restaurantId());
  if("PAID".equals(b.get("status"))){if(!user.isAdmin())throw AppException.forbidden("Administrator required");String token=db.queryForObject("SELECT receipt_token FROM bill WHERE id=?",String.class,id);history.capture(user.restaurantId(),id,token,receipt(token));history.reopen(user,id,reason);return;}
  if(db.queryForObject("SELECT count(*) FROM reservation_deposit_application WHERE restaurant_id=? AND bill_id=?",Long.class,user.restaurantId(),id)>0)throw AppException.conflict("DEPOSIT_APPLIED","Allocated deposit requires financial review before reopening");
  if(!"PAYMENT_REQUESTED".equals(b.get("status")) || succeeded(id,user.restaurantId())>0 || db.queryForObject("SELECT count(*) FROM payment WHERE bill_id=? AND status='PENDING'",Long.class,id)>0)throw AppException.conflict("BILL_LOCKED","Only a requested bill with no successful payments can reopen");
  if(db.queryForObject("SELECT count(*) FROM bill_share WHERE bill_id=?",Long.class,id)>0)throw AppException.conflict("ALLOCATIONS_EXIST","Clear allocations before reopening");
  db.update("UPDATE bill SET status='OPEN',version=version+1 WHERE id=? AND restaurant_id=?",id,user.restaurantId());db.update("UPDATE table_session SET status='OCCUPIED',version=version+1 WHERE id=? AND restaurant_id=?",g.sessionId(),user.restaurantId());audit.log(user,"BILL_REOPENED","bill",id.toString(),Map.of("reason",reason));events.publishEvent(new DomainEvent.TableChanged(user.restaurantId(),g.tableId()));
 }
 @Transactional
 public Paid record(AuthUser user,UUID id,String key,Manual r){return recordAllocated(user,id,key,r,null);}
 @Transactional public Paid recordAllocated(AuthUser user,UUID id,String key,Manual r,UUID share){
  if(user.role()==Role.WAITER || user.role()==Role.KITCHEN)throw AppException.forbidden("Recording payments requires cashier or manager access");
  var g=staffSession(user,id);lock(g);var b=db.queryForMap("SELECT * FROM bill WHERE id=? AND restaurant_id=? FOR UPDATE",id,user.restaurantId());
  if(key==null || key.length()<8 || key.length()>64)throw new AppException(org.springframework.http.HttpStatus.BAD_REQUEST,"IDEMPOTENCY_KEY","Valid Idempotency-Key required");
  var duplicate=db.query("SELECT id,method,amount_paise,share_id FROM payment WHERE bill_id=? AND restaurant_id=? AND idempotency_key=?",(row,n)->Map.of("id",row.getObject("id",UUID.class),"method",row.getString("method"),"amount",row.getLong("amount_paise")),id,user.restaurantId(),key);
  if(!duplicate.isEmpty()){var old=duplicate.getFirst();if(!old.get("method").equals(r.method().name()) || ((Long)old.get("amount")).longValue()!=r.amountPaise())throw AppException.conflict("IDEMPOTENCY_CONFLICT","Payment key was already used for another amount/method");if(!Objects.equals(db.queryForObject("SELECT share_id FROM payment WHERE id=?",UUID.class,old.get("id")),share))throw AppException.conflict("IDEMPOTENCY_CONFLICT","Payment belongs to another payer");return new Paid(payment(user.restaurantId(),(UUID)old.get("id")),view(user.restaurantId(),id));}
  long due=((Number)b.get("total_paise")).longValue()-succeeded(id,user.restaurantId());if(!"PAYMENT_REQUESTED".equals(b.get("status")) || r.amountPaise()<=0 || r.amountPaise()>due-db.queryForObject("SELECT coalesce(sum(amount_paise),0) FROM payment WHERE bill_id=? AND status='PENDING' AND method='ONLINE'",Long.class,id))throw AppException.conflict("INVALID_PAYMENT","Payment exceeds the balance or bill is not requested");
  if(db.queryForObject("SELECT count(*) FROM bill_share WHERE bill_id=?",Long.class,id)>0 && share==null)throw AppException.conflict("PAYER_REQUIRED","Select a payer share");
  if(share!=null){var allocation=db.queryForList("SELECT amount_paise FROM bill_share WHERE id=? AND bill_id=? AND restaurant_id=? FOR UPDATE",share,id,user.restaurantId());if(allocation.isEmpty())throw AppException.notFound("Payer share");long used=db.queryForObject("SELECT coalesce(sum(amount_paise),0) FROM payment WHERE share_id=? AND status IN ('PENDING','SUCCEEDED','REFUNDED')",Long.class,share);if(r.amountPaise()>((Number)allocation.getFirst().get("amount_paise")).longValue()-used)throw AppException.conflict("SHARE_OVERPAYMENT","Payment exceeds payer balance");}
  UUID pid=UUID.randomUUID();db.update("INSERT INTO payment(id,restaurant_id,bill_id,method,amount_paise,status,recorded_by,reference,idempotency_key,paid_at) VALUES (?,?,?,?,?,'SUCCEEDED',?,?,?,now())",pid,user.restaurantId(),id,r.method().name(),r.amountPaise(),user.userId(),r.reference(),key);
  if(share!=null)db.update("UPDATE payment SET share_id=? WHERE id=?",share,pid);
  audit.log(user,"PAYMENT_RECORDED","bill",id.toString(),Map.of("method",r.method().name(),"paise",r.amountPaise().toString()));settle(g,id);return new Paid(payment(user.restaurantId(),pid),view(user.restaurantId(),id));
 }
 @Transactional(propagation=org.springframework.transaction.annotation.Propagation.MANDATORY)
 public void settle(GuestSession g,UUID id){var b=db.queryForMap("SELECT * FROM bill WHERE id=? AND restaurant_id=? FOR UPDATE",id,g.restaurantId());if(!"PAYMENT_REQUESTED".equals(b.get("status")) || succeeded(id,g.restaurantId())<((Number)b.get("total_paise")).longValue())return;
  var settings=db.queryForMap("SELECT timezone FROM restaurant WHERE id=?",g.restaurantId());var now=ZonedDateTime.now(ZoneId.of(settings.get("timezone").toString()));int year=now.getMonthValue()>=4?now.getYear():now.getYear()-1;String fy=year+"-"+String.format(Locale.ROOT,"%02d",(year+1)%100);
  Long number=db.queryForObject("INSERT INTO invoice_counter(restaurant_id,fy,last_no) VALUES (?,?,1) ON CONFLICT(restaurant_id,fy) DO UPDATE SET last_no=invoice_counter.last_no+1 RETURNING last_no",Long.class,g.restaurantId(),fy);
  String invoice="INV/"+fy+"/"+String.format(Locale.ROOT,"%06d",number);
  db.update("UPDATE bill SET status='PAID',paid_at=now(),invoice_no=?,receipt_token=?,version=version+1 WHERE id=? AND restaurant_id=?",invoice,Tokens.random(),id,g.restaurantId());db.update("UPDATE table_session SET status='NEEDS_CLEANING',version=version+1 WHERE id=? AND restaurant_id=?",g.sessionId(),g.restaurantId());
  db.update("UPDATE service_request SET status='RESOLVED',resolved_at=now() WHERE session_id=? AND restaurant_id=? AND type='BILL' AND status<>'RESOLVED'",g.sessionId(),g.restaurantId());loyalty.settled(g.restaurantId(),id);String receiptToken=db.queryForObject("SELECT receipt_token FROM bill WHERE id=?",String.class,id);history.capture(g.restaurantId(),id,receiptToken,receipt(receiptToken));events.publishEvent(new DomainEvent.PaymentCompleted(g.restaurantId(),g.tableId(),g.sessionId(),id));events.publishEvent(new DomainEvent.TableChanged(g.restaurantId(),g.tableId()));
 }
 @Transactional
 public void writeOff(AuthUser user,UUID id,String reason){if(!user.isAdmin())throw AppException.forbidden("Write-off requires manager");var g=staffSession(user,id);tables.lock(g.restaurantId(),g.tableId());lock(g);String status=db.queryForObject("SELECT status FROM bill WHERE id=? AND restaurant_id=? FOR UPDATE",String.class,id,user.restaurantId());if("PAID".equals(status))throw AppException.conflict("PAYMENTS_EXIST","Paid bills require separate reconciliation");sessions.free(user,g.tableId(),reason);}
 @Transactional(readOnly=true)
 public Receipt receipt(String token){var archived=history.archived(token);if(archived!=null)return archived;var rows=db.queryForList("SELECT b.*,r.name,r.gstin,r.address FROM bill b JOIN restaurant r ON r.id=b.restaurant_id WHERE b.receipt_token=? AND b.status='PAID'",token);if(rows.isEmpty())throw AppException.notFound("Receipt");var row=rows.getFirst();UUID rid=(UUID)row.get("restaurant_id");var bill=view(rid,(UUID)row.get("id"));return new Receipt(bill.invoiceNo(),row.get("name").toString(),(String)row.get("gstin"),(String)row.get("address"),bill.paidAt(),bill.totals(),bill.lines().stream().map(l->{var a=BillCalculator.amount(l.unitPricePaise(),l.qty(),l.taxRateBp(),l.pricesIncludeTax());return new ReceiptLine(l.name(),l.unitPricePaise(),l.qty(),l.taxRateBp(),a.net(),a.tax());}).toList());}
 public List<Bill> list(AuthUser user){String filter=user.role()==Role.WAITER?" AND EXISTS(SELECT 1 FROM waiter_assignment a JOIN table_session s ON s.table_id=a.table_id WHERE s.id=b.session_id AND s.status<>'CLOSED' AND a.restaurant_id=b.restaurant_id AND a.waiter_id=? AND a.valid_to IS NULL)":"";var args=new ArrayList<Object>();args.add(user.restaurantId());if(user.role()==Role.WAITER)args.add(user.userId());return db.query("SELECT b.id FROM bill b WHERE b.restaurant_id=?"+filter+" ORDER BY b.created_at DESC",(r,n)->r.getObject(1,UUID.class),args.toArray()).stream().map(id->view(user.restaurantId(),id)).toList();}
 @Transactional public void archiveExisting(){for(var row:db.queryForList("SELECT id,restaurant_id,receipt_token FROM bill WHERE status='PAID' AND receipt_token IS NOT NULL AND NOT EXISTS(SELECT 1 FROM invoice_archive a WHERE a.bill_id=bill.id)"))history.capture((UUID)row.get("restaurant_id"),(UUID)row.get("id"),row.get("receipt_token").toString(),receipt(row.get("receipt_token").toString()));}
 private Bill view(UUID rid,UUID id){var rows=db.queryForList("SELECT * FROM bill WHERE id=? AND restaurant_id=?",id,rid);if(rows.isEmpty())throw AppException.notFound("Bill");var b=rows.getFirst();UUID sid=(UUID)b.get("session_id");var lines=ledger.charges(rid,sid);var groups=new BillCalculator().calculate(lines,0,0,0).taxes();long paid=succeeded(id,rid);
  var totals=new BillCalculator.Totals(number(b,"subtotal_paise"),number(b,"tax_paise"),number(b,"service_charge_paise"),number(b,"discount_paise"),number(b,"advance_adjustment_paise"),number(b,"round_off_paise"),number(b,"total_paise"),groups);
  var table=db.queryForMap("SELECT t.id,t.number FROM table_session s JOIN dining_table t ON t.id=s.table_id AND t.restaurant_id=s.restaurant_id WHERE s.id=? AND s.restaurant_id=?",sid,rid);
  return new Bill(id,sid,(UUID)table.get("id"),((Number)table.get("number")).intValue(),b.get("status").toString(),(String)b.get("invoice_no"),((java.sql.Timestamp)b.get("created_at")).toInstant(),b.get("paid_at")==null?null:((java.sql.Timestamp)b.get("paid_at")).toInstant(),paid,Math.max(0,totals.totalPaise()-paid),totals,lines,b.get("receipt_token")==null?null:base+"/receipt/"+b.get("receipt_token"),(String)b.get("discount_reason"));
 }
 public List<Payment> payments(AuthUser user,UUID id){staffSession(user,id);return db.query(PAYMENT_SELECT+" WHERE p.bill_id=? AND p.restaurant_id=? ORDER BY p.created_at,p.id",BillingService::mapPayment,id,user.restaurantId());}

 @Transactional(readOnly=true)
 public List<Payment> paymentsForBills(AuthUser user,List<UUID> requested){
  if(requested.size()>100 || requested.stream().anyMatch(Objects::isNull))throw new AppException(org.springframework.http.HttpStatus.BAD_REQUEST,"INVALID_BILL_IDS","Provide at most 100 valid bill IDs");
  if(requested.isEmpty())return List.of();
  var ids=new LinkedHashSet<>(requested);
  var parameters=Map.of("rid",user.restaurantId(),"uid",user.userId(),"ids",ids);
  var named=new org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate(db);
  String scope=user.role()==Role.WAITER?" AND EXISTS(SELECT 1 FROM waiter_assignment a WHERE a.restaurant_id=b.restaurant_id AND a.table_id=s.table_id AND a.waiter_id=:uid AND a.valid_to IS NULL AND s.status<>'CLOSED')":"";
  var visible=named.query("SELECT b.id FROM bill b JOIN table_session s ON s.id=b.session_id AND s.restaurant_id=b.restaurant_id WHERE b.restaurant_id=:rid AND b.id IN (:ids)"+scope,parameters,(r,n)->r.getObject(1,UUID.class));
  if(visible.size()!=ids.size())throw AppException.notFound("Bill");
  return named.query(PAYMENT_SELECT+" JOIN bill b ON b.id=p.bill_id AND b.restaurant_id=p.restaurant_id JOIN table_session s ON s.id=b.session_id AND s.restaurant_id=b.restaurant_id WHERE p.restaurant_id=:rid AND p.bill_id IN (:ids)"+scope+" ORDER BY p.created_at,p.id",parameters,BillingService::mapPayment);
 }
 private static final String PAYMENT_SELECT="SELECT p.*,coalesce(ref.refunded_paise,0) AS refunded_paise FROM payment p LEFT JOIN LATERAL (SELECT sum(r.amount_paise) AS refunded_paise FROM payment_refund r WHERE r.restaurant_id=p.restaurant_id AND r.payment_id=p.id AND r.status='SUCCEEDED') ref ON true";
 private static Payment mapPayment(java.sql.ResultSet r,int row)throws java.sql.SQLException{
  var paidAt=r.getTimestamp("paid_at");
  return new Payment(r.getObject("id",UUID.class),r.getObject("bill_id",UUID.class),r.getString("method"),r.getLong("amount_paise"),r.getString("status"),r.getString("reference"),r.getObject("recorded_by",UUID.class),r.getTimestamp("created_at").toInstant(),paidAt==null?null:paidAt.toInstant(),r.getLong("refunded_paise"),r.getBoolean("captured_unallocated"));
 }
 private Payment payment(UUID rid,UUID id){return db.query(PAYMENT_SELECT+" WHERE p.id=? AND p.restaurant_id=?",BillingService::mapPayment,id,rid).stream().findFirst().orElseThrow(()->AppException.notFound("Payment"));}
 private long number(Map<String,Object> row,String field){return ((Number)row.get(field)).longValue();}
 private long succeeded(UUID bill,UUID rid){return db.queryForObject("SELECT coalesce(sum(amount_paise),0) FROM payment WHERE bill_id=? AND restaurant_id=? AND status IN ('SUCCEEDED','REFUNDED') AND captured_unallocated=false",Long.class,bill,rid);}
 private UUID billId(GuestSession g){return db.query("SELECT id FROM bill WHERE session_id=? AND restaurant_id=?",(r,n)->r.getObject(1,UUID.class),g.sessionId(),g.restaurantId()).stream().findFirst().orElseThrow(()->AppException.notFound("Bill"));}
 private GuestSession staffSession(AuthUser user,UUID id){var rows=db.queryForList("SELECT b.session_id,s.table_id FROM bill b JOIN table_session s ON s.id=b.session_id AND s.restaurant_id=b.restaurant_id WHERE b.id=? AND b.restaurant_id=?",id,user.restaurantId());if(rows.isEmpty())throw AppException.notFound("Bill");var row=rows.getFirst();tables.access(user,(UUID)row.get("table_id"));return new GuestSession((UUID)row.get("session_id"),(UUID)row.get("table_id"),user.restaurantId());}
 private void lock(GuestSession g){if(db.query("SELECT id FROM table_session WHERE id=? AND restaurant_id=? AND table_id=? FOR UPDATE",(r,n)->r.getObject(1,UUID.class),g.sessionId(),g.restaurantId(),g.tableId()).isEmpty())throw AppException.notFound("Session");}
}
