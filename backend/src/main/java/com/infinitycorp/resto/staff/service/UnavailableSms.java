package com.infinitycorp.resto.staff.service;
@org.springframework.stereotype.Component @org.springframework.context.annotation.Profile("!dev")
public class UnavailableSms implements SmsSender {
 public void send(String phone,String otp) {throw new com.infinitycorp.resto.common.AppException(org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE,"SMS_UNAVAILABLE","SMS provider not configured");}
}
