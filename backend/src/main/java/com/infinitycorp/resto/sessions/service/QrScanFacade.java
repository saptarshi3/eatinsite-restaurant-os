package com.infinitycorp.resto.sessions.service;
import org.springframework.stereotype.Service;
import com.infinitycorp.resto.auth.service.AuthRateLimit;
@Service
public class QrScanFacade {
 private final SessionService sessions;private final AuthRateLimit limits;
 public QrScanFacade(SessionService sessions,AuthRateLimit limits){this.sessions=sessions;this.limits=limits;}
 public SessionService.Scan scan(String qr,String existing,String ip){limits.check("scan-ip:"+ip,30);limits.check("scan-token:"+qr,60);try{return sessions.scanOnce(qr,existing);}catch(org.springframework.dao.DataIntegrityViolationException e){if(!e.getMostSpecificCause().getMessage().contains("uq_open_session_per_table"))throw e;return sessions.scanOnce(qr,existing);}}
 public SessionService.Scan join(String qr,String code,String ip){limits.check("join-token:"+qr,5,600);limits.check("join-ip:"+ip,10,600);return sessions.join(qr,code);}
}
