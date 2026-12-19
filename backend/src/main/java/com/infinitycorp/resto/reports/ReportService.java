package com.infinitycorp.resto.reports;
import com.infinitycorp.resto.common.*;
import org.springframework.stereotype.Service;
import org.springframework.jdbc.core.JdbcTemplate;
import java.time.*;
import java.util.*;
@Service
public class ReportService {
 public record Page(String kind,LocalDate from,LocalDate to,String timezone,int limit,int offset,List<Map<String,Object>> rows){}
 private final JdbcTemplate db;public ReportService(JdbcTemplate db){this.db=db;}
 public Page read(AuthUser u,String kind,LocalDate from,LocalDate to,int limit,int offset){
  if(!u.isAdmin())throw AppException.forbidden("Reports require administrator");
  String zone=db.queryForObject("SELECT timezone FROM restaurant WHERE id=?",String.class,u.restaurantId());ZoneId tz=ZoneId.of(zone);
  if(to==null)to=LocalDate.now(tz);if(from==null)from=to.minusDays(29);
  if(from.isAfter(to) || java.time.temporal.ChronoUnit.DAYS.between(from,to)>366 || limit<1 || limit>200 || offset<0 || offset>100000)throw new AppException(org.springframework.http.HttpStatus.BAD_REQUEST,"VALIDATION","Use up to 367 days and page size 1-200");
  var start=java.sql.Timestamp.from(from.atStartOfDay(tz).toInstant());var end=java.sql.Timestamp.from(to.plusDays(1).atStartOfDay(tz).toInstant());String sql;
  switch(kind){
   case "sales"->sql="SELECT (b.paid_at AT TIME ZONE r.timezone)::date AS report_day,count(*) bills,sum(b.subtotal_paise) subtotal_paise,sum(b.tax_paise) gst_paise,sum(b.service_charge_paise) service_paise,sum(b.discount_paise) discount_paise,sum(b.total_paise) total_paise FROM bill b JOIN restaurant r ON r.id=b.restaurant_id WHERE b.restaurant_id=? AND b.status='PAID' AND b.paid_at>=? AND b.paid_at<? GROUP BY 1 ORDER BY 1 DESC LIMIT ? OFFSET ?";
   case "items"->sql="SELECT i.name_snapshot name,sum(i.qty) qty,sum(i.qty*i.unit_price_paise) menu_value_paise FROM order_item i JOIN customer_order o ON o.id=i.order_id AND o.restaurant_id=i.restaurant_id JOIN bill b ON b.session_id=o.session_id AND b.restaurant_id=o.restaurant_id WHERE b.restaurant_id=? AND b.status='PAID' AND b.paid_at>=? AND b.paid_at<? AND i.status<>'CANCELLED' GROUP BY i.name_snapshot ORDER BY qty DESC,i.name_snapshot LIMIT ? OFFSET ?";
   case "waiters"->sql="";
   case "reconciliation"->sql="SELECT p.id payment_id,b.id bill_id,p.method,p.status,coalesce(p.amount_paise,0) amount_paise,p.currency,p.review_reason,p.captured_unallocated,p.provider_received_paise,p.provider_received_currency,coalesce((SELECT sum(r.amount_paise) FROM payment_refund r WHERE r.payment_id=p.id AND r.status='SUCCEEDED'),0) refunded_paise,b.status bill_status,b.total_paise bill_total_paise,p.recorded_by,coalesce(p.created_at,b.paid_at,b.created_at) activity_at,(SELECT count(*) FROM order_item i JOIN customer_order o ON o.id=i.order_id WHERE o.session_id=b.session_id AND i.status='CANCELLED') cancelled_item_lines,(SELECT a.details->>'reason' FROM audit_log a WHERE a.restaurant_id=b.restaurant_id AND a.entity_id=b.id::text AND a.action='BILL_WRITTEN_OFF' ORDER BY a.created_at DESC LIMIT 1) write_off_reason,CASE WHEN b.status='PAID' AND b.total_paise>(SELECT coalesce(sum(x.amount_paise),0) FROM payment x WHERE x.bill_id=b.id AND x.status IN ('SUCCEEDED','REFUNDED') AND x.captured_unallocated=false) THEN 'PAID_WITHOUT_FUNDS' WHEN b.status<>'PAID' AND b.total_paise>0 AND b.total_paise<=(SELECT coalesce(sum(x.amount_paise),0) FROM payment x WHERE x.bill_id=b.id AND x.status IN ('SUCCEEDED','REFUNDED') AND x.captured_unallocated=false) THEN 'UNSETTLED_FUNDS' ELSE p.review_reason END reconciliation_issue FROM bill b LEFT JOIN payment p ON b.id=p.bill_id AND b.restaurant_id=p.restaurant_id WHERE b.restaurant_id=? AND coalesce(p.created_at,b.paid_at,b.created_at)>=? AND coalesce(p.created_at,b.paid_at,b.created_at)<? ORDER BY activity_at DESC,b.id LIMIT ? OFFSET ?";
   default->throw AppException.notFound("Report");
  }
  if(kind.equals("waiters")){
   sql="SELECT u.id,u.full_name,(SELECT count(*) FROM bill b JOIN table_session s ON s.id=b.session_id WHERE b.restaurant_id=u.restaurant_id AND b.status='PAID' AND b.paid_at>=? AND b.paid_at<? AND EXISTS(SELECT 1 FROM waiter_assignment w WHERE w.table_id=s.table_id AND w.restaurant_id=u.restaurant_id AND w.waiter_id=u.id AND w.valid_from<=b.paid_at AND (w.valid_to IS NULL OR w.valid_to>b.paid_at))) bills,(SELECT avg(extract(epoch FROM sr.acknowledged_at-sr.created_at)) FROM service_request sr WHERE sr.assigned_to=u.id AND sr.restaurant_id=u.restaurant_id AND sr.created_at>=? AND sr.created_at<?) avg_ack_seconds FROM app_user u WHERE u.restaurant_id=? AND u.role='WAITER' ORDER BY bills DESC,u.id LIMIT ? OFFSET ?";
   return new Page(kind,from,to,zone,limit,offset,db.queryForList(sql,start,end,start,end,u.restaurantId(),limit,offset));
  }
  return new Page(kind,from,to,zone,limit,offset,db.queryForList(sql,u.restaurantId(),start,end,limit,offset));
 }
 public String csv(Page page){if(page.rows().isEmpty())return "";var keys=new ArrayList<>(page.rows().getFirst().keySet());StringBuilder out=new StringBuilder();out.append(String.join(",",keys)).append("\r\n");for(var row:page.rows()){for(int i=0;i<keys.size();i++){if(i>0)out.append(',');Object cell=row.get(keys.get(i));String value=Objects.toString(cell,"");if(cell instanceof String && value.stripLeading().matches("^[=+@\\t\\r-].*"))value="'"+value;out.append('"').append(value.replace("\"","\"\"")).append('"');}out.append("\r\n");}return out.toString();}
}
