package com.infinitycorp.resto.billing.service;
import org.springframework.stereotype.Service;
import org.springframework.jdbc.core.JdbcTemplate;
import java.util.*;
@Service
public class BillLedger {
 private final JdbcTemplate db;private final BillCalculator calculator;
 public BillLedger(JdbcTemplate db,BillCalculator calculator){this.db=db;this.calculator=calculator;}
 public List<BillCalculator.Charge> charges(UUID rid,UUID sid){return db.query("SELECT i.* FROM order_item i JOIN customer_order o ON o.id=i.order_id AND o.restaurant_id=i.restaurant_id WHERE o.session_id=? AND o.restaurant_id=? AND i.status<>'CANCELLED'",(r,n)->new BillCalculator.Charge(r.getObject("id",UUID.class),r.getString("name_snapshot"),r.getLong("unit_price_paise"),r.getInt("qty"),r.getInt("tax_rate_bp"),r.getBoolean("prices_include_tax")),sid,rid);}
 public BillCalculator.Totals totals(UUID rid,UUID sid) {
  var settings=db.queryForMap("SELECT r.service_charge_bp,b.discount_paise,b.advance_adjustment_paise FROM restaurant r JOIN bill b ON b.restaurant_id=r.id WHERE r.id=? AND b.session_id=?",rid,sid);
  return calculator.calculate(charges(rid,sid),((Number)settings.get("service_charge_bp")).intValue(),((Number)settings.get("discount_paise")).longValue(),((Number)settings.get("advance_adjustment_paise")).longValue());
 }
 public void refreshOpen(UUID rid,UUID sid){
  var rows=db.queryForList("SELECT id,status FROM bill WHERE restaurant_id=? AND session_id=? FOR UPDATE",rid,sid);if(rows.isEmpty() || !"OPEN".equals(rows.getFirst().get("status")))return;
  var t=totals(rid,sid);db.update("UPDATE bill SET subtotal_paise=?,tax_paise=?,service_charge_paise=?,round_off_paise=?,total_paise=?,version=version+1 WHERE id=? AND restaurant_id=? AND status='OPEN'",t.subtotalPaise(),t.taxPaise(),t.serviceChargePaise(),t.roundOffPaise(),t.totalPaise(),rows.getFirst().get("id"),rid);
 }
}
