package com.infinitycorp.resto.staff.service;
@org.springframework.stereotype.Component @org.springframework.context.annotation.Profile("!dev")
public class TurnstileCaptcha implements CaptchaVerifier {
 private final String secret;
 public TurnstileCaptcha(@org.springframework.beans.factory.annotation.Value("${CAPTCHA_SECRET:}") String secret) {this.secret=secret;}
 public boolean verify(String token,String ip) {
  if(secret.isBlank())return false;
  try {
   var data=new org.springframework.util.LinkedMultiValueMap<String,String>();data.add("secret",secret);data.add("response",token);data.add("remoteip",ip);
   var response=org.springframework.web.client.RestClient.create().post().uri("https://challenges.cloudflare.com/turnstile/v0/siteverify").contentType(org.springframework.http.MediaType.APPLICATION_FORM_URLENCODED).body(data).retrieve().body(java.util.Map.class);
   return response!=null && Boolean.TRUE.equals(response.get("success"));
  }catch(org.springframework.web.client.RestClientException e){return false;}
 }
}
