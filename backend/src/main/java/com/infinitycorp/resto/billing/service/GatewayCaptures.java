package com.infinitycorp.resto.billing.service;
import com.infinitycorp.resto.common.AppException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import java.util.UUID;
@Service
public class GatewayCaptures {
 private final JdbcTemplate db;
 public GatewayCaptures(JdbcTemplate db){this.db=db;}
 @org.springframework.transaction.annotation.Transactional(propagation=org.springframework.transaction.annotation.Propagation.MANDATORY)
 public void claim(String provider,String reference,UUID restaurant,String kind,UUID record){
  db.update("INSERT INTO gateway_capture(provider,payment_reference,restaurant_id,kind,record_id) VALUES (?,?,?,?,?) ON CONFLICT DO NOTHING",provider,reference,restaurant,kind,record);
  var owner=db.queryForMap("SELECT restaurant_id,kind,record_id FROM gateway_capture WHERE provider=? AND payment_reference=?",provider,reference);
  if(!restaurant.equals(owner.get("restaurant_id"))||!kind.equals(owner.get("kind"))||!record.equals(owner.get("record_id")))throw AppException.conflict("PAYMENT_REFERENCE_REUSED","Gateway payment reference is already allocated");
 }
}
