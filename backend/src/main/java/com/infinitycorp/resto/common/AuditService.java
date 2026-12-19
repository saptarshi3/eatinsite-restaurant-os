package com.infinitycorp.resto.common;

import java.util.UUID;
import java.util.Map;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
/** Inserts audit events in the caller transaction. Callers must supply only allowlisted, non-secret details. */
@Service
public class AuditService {
 @Transactional public void system(UUID restaurant,String action,String entity,String id,Map<String,String> details){
  try{jdbc.update("INSERT INTO audit_log(restaurant_id,action,entity,entity_id,details) VALUES (?,?,?,?,?::jsonb)",restaurant,action,entity,id,json.writeValueAsString(details));}catch(com.fasterxml.jackson.core.JsonProcessingException e){throw new IllegalStateException("Invalid audit details");}
 }
 private final JdbcTemplate jdbc;
 private final ObjectMapper json;
 public AuditService(JdbcTemplate jdbc,ObjectMapper json) { this.jdbc=jdbc; this.json=json; }
 @Transactional
 public void log(AuthUser actor,String action,String entity,String entityId,Map<String,String> details) {
  if(action==null || action.isBlank() || action.length()>60) throw new IllegalArgumentException("Invalid audit action");
  try {
   String payload=json.writeValueAsString(details);
   jdbc.update("INSERT INTO audit_log(restaurant_id,actor_id,action,entity,entity_id,details) VALUES (?,?,?,?,?,CAST(? AS jsonb))", actor.restaurantId(),actor.userId(),action,entity,entityId,payload);
  } catch(com.fasterxml.jackson.core.JsonProcessingException e) { throw new IllegalArgumentException("Invalid audit details"); }
 }
}
