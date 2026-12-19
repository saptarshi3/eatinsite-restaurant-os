package com.infinitycorp.resto.partner;
import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.auth.service.Tokens;
import org.springframework.stereotype.Service;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import java.security.*;
import java.util.*;
import org.springframework.http.HttpStatus;
@Service
public class PartnerKeys {
 public static final Set<String> SCOPES=Set.of("AVAILABILITY_READ","HOLD_CREATE");
 public record Issued(UUID id,String prefix,String secret){@Override public String toString(){return "Issued[id="+id+", secret=REDACTED]";}}
 private final JdbcTemplate db;private final AuditService audit;private final SecureRandom random=new SecureRandom();
 public PartnerKeys(JdbcTemplate db,AuditService audit){this.db=db;this.audit=audit;}
 private void admin(AuthUser actor){if(!actor.isAdmin())throw AppException.forbidden("Administrator required");}
 private String secret(){byte[] bytes=new byte[32];random.nextBytes(bytes);return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);}
 @Transactional public Issued create(AuthUser actor,String label,Set<String> scopes){
  admin(actor);if(label==null||label.isBlank()||label.length()>100||scopes==null||scopes.isEmpty()||scopes.stream().anyMatch(scope->scope==null||!SCOPES.contains(scope)))throw new AppException(HttpStatus.BAD_REQUEST,"VALIDATION","Valid label and partner scopes required");
  UUID id=UUID.randomUUID();String prefix="pk_"+id.toString().replace("-", ""),secret=secret();
  db.update("INSERT INTO partner_key(id,restaurant_id,label,secret_hash,prefix,scopes) VALUES (?,?,?,?,?,?::varchar[])",id,actor.restaurantId(),label,Tokens.hash(secret),prefix,"{"+String.join(",",new TreeSet<>(scopes))+"}");
  audit.log(actor,"PARTNER_KEY_CREATED","partner_key",id.toString(),Map.of());return new Issued(id,prefix,prefix+"."+secret);
 }
 public List<Map<String,Object>> list(AuthUser actor){admin(actor);var rows=db.queryForList("SELECT id,label,prefix,scopes,status,created_at,last_used_at,revoked_at FROM partner_key WHERE restaurant_id=? ORDER BY created_at",actor.restaurantId());for(var row:rows){try{row.put("scopes",List.of((String[])((java.sql.Array)row.get("scopes")).getArray()));}catch(java.sql.SQLException e){throw new IllegalStateException("Partner scope unavailable");}}return rows;}
 @Transactional public Issued rotate(AuthUser actor,UUID id){
  admin(actor);var rows=db.queryForList("SELECT prefix FROM partner_key WHERE id=? AND restaurant_id=? AND status='ACTIVE' FOR UPDATE",id,actor.restaurantId());if(rows.isEmpty())throw AppException.notFound("Active partner key");
  String secret=secret(),prefix=rows.getFirst().get("prefix").toString();db.update("UPDATE partner_key SET secret_hash=? WHERE id=? AND restaurant_id=?",Tokens.hash(secret),id,actor.restaurantId());audit.log(actor,"PARTNER_KEY_ROTATED","partner_key",id.toString(),Map.of());return new Issued(id,prefix,prefix+"."+secret);
 }
 @Transactional public void revoke(AuthUser actor,UUID id){admin(actor);if(db.update("UPDATE partner_key SET status='REVOKED',revoked_at=now() WHERE id=? AND restaurant_id=? AND status='ACTIVE'",id,actor.restaurantId())>0)audit.log(actor,"PARTNER_KEY_REVOKED","partner_key",id.toString(),Map.of());else if(db.queryForObject("SELECT count(*) FROM partner_key WHERE id=? AND restaurant_id=?",Long.class,id,actor.restaurantId())==0)throw AppException.notFound("Partner key");}
 public PartnerPrincipal authenticate(String credential){
  if(credential==null||!credential.matches("pk_[a-f0-9]{32}\\.[A-Za-z0-9_-]{43}"))throw invalid();
  String prefix=credential.substring(0,35),secret=credential.substring(36);
  var rows=db.queryForList("SELECT id,restaurant_id,secret_hash,scopes,status FROM partner_key WHERE prefix=?",prefix);
  String expected=rows.isEmpty()?"0".repeat(64):rows.getFirst().get("secret_hash").toString();
  boolean matches=MessageDigest.isEqual(HexFormat.of().parseHex(expected),HexFormat.of().parseHex(Tokens.hash(secret)));
  if(!matches||rows.isEmpty()||!"ACTIVE".equals(rows.getFirst().get("status")))throw invalid();
  var row=rows.getFirst();UUID id=(UUID)row.get("id");
  db.update("UPDATE partner_key SET last_used_at=now() WHERE id=? AND status='ACTIVE' AND (last_used_at IS NULL OR last_used_at<now()-interval '1 minute')",id);
  try{return new PartnerPrincipal((UUID)row.get("restaurant_id"),id,Set.of((String[])((java.sql.Array)row.get("scopes")).getArray()));}catch(java.sql.SQLException e){throw new IllegalStateException("Partner scope unavailable");}
 }
 public static AppException invalid(){return new AppException(HttpStatus.UNAUTHORIZED,"INVALID_PARTNER_KEY","Invalid partner credentials");}
}
