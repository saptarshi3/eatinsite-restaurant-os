package com.infinitycorp.resto.staff.service;
@org.springframework.stereotype.Component @org.springframework.context.annotation.Profile("dev")
public class DevCaptcha implements CaptchaVerifier {
 public boolean verify(String token,String ip) {return "development-only".equals(token);}
}
