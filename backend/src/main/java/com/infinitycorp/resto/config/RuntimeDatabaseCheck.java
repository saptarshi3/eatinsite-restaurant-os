package com.infinitycorp.resto.config;
import org.springframework.stereotype.Component;
import org.springframework.boot.*;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import javax.sql.DataSource;
/** Explicit operational check against the application's actual datasource, never a role impersonation. */
@Component @ConditionalOnProperty(name="app.runtime.verify",havingValue="true")
public class RuntimeDatabaseCheck implements ApplicationRunner {
 private final DataSource data;
 public RuntimeDatabaseCheck(DataSource data) {this.data=data;}
 public void run(ApplicationArguments args) throws Exception {
  try(var c=data.getConnection();var s=c.createStatement()) {
   c.setAutoCommit(false);
   try {
    try(var r=s.executeQuery("SELECT current_user,rolsuper FROM pg_roles WHERE rolname=current_user")) {r.next();if(r.getBoolean(2))throw new IllegalStateException("Application database login is privileged");System.out.println("Runtime datasource identity: "+r.getString(1));}
    s.executeQuery("SELECT count(*) FROM restaurant").close();
    s.executeUpdate("INSERT INTO audit_log(action) VALUES ('RUNTIME_VERIFIED')");
    for(String sql:new String[]{"UPDATE audit_log SET action='denied'","DELETE FROM audit_log","TRUNCATE audit_log","UPDATE flyway_schema_history SET success=false"}) {
     var point=c.setSavepoint();boolean denied=false;
     try {s.execute(sql);} catch(java.sql.SQLException e) {if(!"42501".equals(e.getSQLState()))throw e;denied=true;}
     finally {c.rollback(point);}
     if(!denied)throw new IllegalStateException("Audit mutation was unexpectedly allowed");
    }
    c.commit();System.out.println("Runtime datasource read/write and audit denial checks: PASS");
   } catch(Exception e) {c.rollback();throw e;}
  }
 }
}
