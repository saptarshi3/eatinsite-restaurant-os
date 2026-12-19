package com.infinitycorp.resto.config;

import org.springframework.boot.web.embedded.tomcat.TomcatServletWebServerFactory;
import org.springframework.boot.web.server.WebServerFactoryCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RegistrationMultipartLimits {
 @Bean WebServerFactoryCustomizer<TomcatServletWebServerFactory> boundedMultipartParts(){
  return factory->factory.addConnectorCustomizers(connector->{
   connector.setMaxPartCount(8);
  });
 }
}
