package com.infinitycorp.resto.staff.service;
@org.springframework.stereotype.Component @org.springframework.context.annotation.Profile("dev")
public class DevSms implements SmsSender {
 public void send(String phone,String otp) {com.infinitycorp.resto.common.PrivateArtifacts.write("sms",phone+"\n"+otp);}
}
