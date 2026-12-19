package com.infinitycorp.resto.billing.service;
import com.infinitycorp.resto.billing.api.BillingDtos.Receipt;
import com.infinitycorp.resto.common.*;
import org.springframework.stereotype.Service;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.*;
@Service
public class FinancialHistory {
 private final JdbcTemplate db;private final ObjectMapper json;private final AuditService audit;
 public FinancialHistory(JdbcTemplate db,ObjectMapper json,AuditService audit){this.db=db;this.json=json;this.audit=audit;}
 public Receipt archived(String token){return db.query("SELECT document::text FROM invoice_archive WHERE receipt_token=?",(r,n)->{try{return json.readValue(r.getString(1),Receipt.class);}catch(Exception e){throw new IllegalStateException("Invalid archived invoice");}},token).stream().findFirst().orElse(null);}
 public void capture(UUID rid,UUID bill,String token,Receipt document){try{db.update("INSERT INTO invoice_archive(receipt_token,restaurant_id,bill_id,invoice_no,document,payment_snapshot) VALUES (?,?,?,?,?::jsonb,(SELECT coalesce(jsonb_agg(to_jsonb(p)),'[]'::jsonb) FROM payment p WHERE p.bill_id=? AND p.restaurant_id=?)) ON CONFLICT(receipt_token) DO NOTHING",token,rid,bill,document.invoiceNo(),json.writeValueAsString(document),bill,rid);}catch(com.fasterxml.jackson.core.JsonProcessingException e){throw new IllegalStateException("Invoice archival failed");}}
 @Transactional
 public Map<String,Object> reopen(AuthUser u,UUID bill,String reason){
  admin(u);if(reason==null || reason.isBlank() || reason.length()>300)throw new AppException(org.springframework.http.HttpStatus.BAD_REQUEST,"REASON_REQUIRED","Written reason required");
  var rows=db.queryForList("SELECT * FROM bill WHERE id=? AND restaurant_id=? AND status='PAID' FOR UPDATE",bill,u.restaurantId());if(rows.isEmpty())throw AppException.notFound("Paid invoice");
  if(db.queryForObject("SELECT count(*) FROM invoice_archive WHERE bill_id=? AND restaurant_id=?",Long.class,bill,u.restaurantId())!=1)throw AppException.conflict("ARCHIVE_REQUIRED","Archive invoice first");
  var old=list(u,bill).stream().filter(r->"OPEN".equals(r.get("status"))).findFirst();if(old.isPresent())return old.get();
  UUID id=UUID.randomUUID();db.update("INSERT INTO bill_revision(id,restaurant_id,bill_id,opened_by,reason,original_total_paise,original_received_paise) VALUES (?,?,?,?,?,?,(SELECT coalesce(sum(amount_paise),0) FROM payment WHERE bill_id=? AND restaurant_id=? AND status IN ('SUCCEEDED','REFUNDED') AND captured_unallocated=false))",id,u.restaurantId(),bill,u.userId(),reason,rows.getFirst().get("total_paise"),bill,u.restaurantId());
  audit.log(u,"PAID_INVOICE_REOPENED","bill_revision",id.toString(),Map.of("reason",reason,"posting","REVIEW_ONLY"));return list(u,bill).stream().filter(r->id.equals(r.get("id"))).findFirst().orElseThrow();
 }
 public List<Map<String,Object>> list(AuthUser u,UUID bill){admin(u);return db.queryForList("SELECT * FROM bill_revision WHERE restaurant_id=? AND bill_id=? ORDER BY created_at",u.restaurantId(),bill);}
 public List<Map<String,Object>> entries(AuthUser u,UUID id){admin(u);return db.queryForList("SELECT * FROM revision_entry WHERE restaurant_id=? AND revision_id=? ORDER BY created_at",u.restaurantId(),id);}
 @Transactional public void entry(AuthUser u,UUID id,long delta,String reason){admin(u);lock(u,id);db.update("INSERT INTO revision_entry(restaurant_id,revision_id,proposed_delta_paise,reason,actor_id) VALUES (?,?,?,?,?)",u.restaurantId(),id,delta,reason,u.userId());audit.log(u,"REVISION_PROPOSED","bill_revision",id.toString(),Map.of("proposedPaise",Long.toString(delta),"reason",reason));}
 @Transactional public void close(AuthUser u,UUID id,boolean accounting){admin(u);lock(u,id);db.update("UPDATE bill_revision SET status=?,closed_at=now() WHERE id=? AND restaurant_id=?",accounting?"ACCOUNTING_REVIEW_REQUIRED":"REVIEWED_NO_CHANGE",id,u.restaurantId());audit.log(u,"REVISION_REVIEWED","bill_revision",id.toString(),Map.of("posted","false"));}
 private void lock(AuthUser u,UUID id){if(db.queryForList("SELECT id FROM bill_revision WHERE id=? AND restaurant_id=? AND status='OPEN' FOR UPDATE",id,u.restaurantId()).isEmpty())throw AppException.notFound("Open revision");}
 private void admin(AuthUser u){if(!u.isAdmin())throw AppException.forbidden("Administrator required");}
}
