package com.infinitycorp.resto.auth.service;
import org.springframework.stereotype.Component;
import org.springframework.context.annotation.Profile;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSenderImpl;
@Component @Profile("!dev")
public class SmtpLinkDelivery implements LinkDelivery {
 private final JavaMailSenderImpl sender=new JavaMailSenderImpl();
 private final String from,base;
 public SmtpLinkDelivery(@Value("${MAIL_HOST:}") String host,@Value("${MAIL_PORT:587}") int port,@Value("${MAIL_USERNAME:}") String username,@Value("${MAIL_PASSWORD:}") String password,@Value("${MAIL_FROM:}") String from,@Value("${PUBLIC_BASE_URL:http://localhost:5173}") String base) {
  sender.setHost(host);sender.setPort(port);sender.setUsername(username);sender.setPassword(password);
  var p=sender.getJavaMailProperties();p.setProperty("mail.smtp.auth","true");p.setProperty("mail.smtp.starttls.enable","true");p.setProperty("mail.smtp.starttls.required","true");p.setProperty("mail.smtp.ssl.checkserveridentity","true");p.setProperty("mail.smtp.connectiontimeout","5000");p.setProperty("mail.smtp.timeout","5000");
  this.from=from;this.base=base;
 }
 public boolean configured() { return sender.getHost()!=null && !sender.getHost().isBlank() && !from.isBlank(); }
 public void send(String email,String token) {
  if(!configured()) throw new IllegalStateException("Email provider must be configured before password-link delivery");
  var message=new SimpleMailMessage();message.setFrom(from);message.setTo(email);message.setSubject("Set your restaurant staff password");message.setText(base+"/set-password#token="+token);try { sender.send(message); }
  catch(org.springframework.mail.MailException e) { throw new com.infinitycorp.resto.common.AppException(org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE,"DELIVERY_UNAVAILABLE","Password delivery temporarily unavailable"); }
 }
}
