package com.infinitycorp.resto.auth.service;
import org.springframework.stereotype.Component;
import org.springframework.boot.*;
@Component
public class ProvisionRunner implements ApplicationRunner {
 private final PasswordLinks links;
 private final StaffMfa mfa;
 public ProvisionRunner(PasswordLinks links,StaffMfa mfa) {this.links=links;this.mfa=mfa;}
 public void run(ApplicationArguments a) throws Exception {
  if(a.containsOption("enroll-owner-mfa")) {
   mfa.enrollToOutbox(value(a,"email"));
  }
  if(a.containsOption("create-restaurant")) links.provision(value(a,"name"),value(a,"owner-name"),value(a,"email"),value(a,"phone")); }
 private String value(ApplicationArguments a,String key) {var values=a.getOptionValues(key);if(values==null || values.size()!=1 || values.getFirst().isBlank())throw new IllegalArgumentException("Required provisioning option: "+key);return values.getFirst();}
}
