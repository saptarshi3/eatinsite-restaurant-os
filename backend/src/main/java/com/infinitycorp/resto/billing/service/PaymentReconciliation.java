package com.infinitycorp.resto.billing.service;
import com.infinitycorp.resto.billing.gateway.PaymentGateway;
import org.springframework.stereotype.Component;
import org.springframework.jdbc.core.JdbcTemplate;
@Component
public class PaymentReconciliation {
 private final JdbcTemplate db;private final PaymentGateway gateway;private final OnlinePayments online;private final RefundService refunds;
 public PaymentReconciliation(JdbcTemplate db,PaymentGateway gateway,OnlinePayments online,RefundService refunds){this.db=db;this.gateway=gateway;this.online=online;this.refunds=refunds;}
 @org.springframework.scheduling.annotation.Scheduled(fixedDelay=60000,initialDelay=60000)
 @net.javacrumbs.shedlock.spring.annotation.SchedulerLock(name="paymentReconciliation",lockAtMostFor="PT55S")
 public void reconcile(){
  for(String id:db.query("SELECT gateway_order_id FROM payment WHERE method='ONLINE' AND status IN ('PENDING','FAILED') AND created_at<now()-interval '10 minutes' ORDER BY created_at LIMIT 100",(r,n)->r.getString(1)))try{gateway.fetch(id).ifPresent(online::apply);}catch(RuntimeException ignored){}
  for(java.util.UUID id:db.query("SELECT id FROM payment_refund WHERE status='PENDING' OR status IN ('UNKNOWN','SENDING') AND attempted_at<clock_timestamp()-interval '5 minutes' ORDER BY created_at LIMIT 100",(r,n)->r.getObject(1,java.util.UUID.class)))try{refunds.process(id);}catch(RuntimeException ignored){}
 }
}
