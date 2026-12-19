package com.infinitycorp.resto.auth.service;
import org.springframework.stereotype.Component;
import org.springframework.context.annotation.Profile;
@Component @Profile("dev")
public class DevelopmentLinkDelivery implements LinkDelivery {
 public void send(String email,String token){com.infinitycorp.resto.common.PrivateArtifacts.write("auth",email+"\n/set-password#token="+token);}
}
