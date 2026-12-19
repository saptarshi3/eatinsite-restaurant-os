package com.infinitycorp.resto;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/** Single deployable application; business features are organised by module. */
@SpringBootApplication(exclude=org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration.class)
public class RestoApplication {
    public static void main(String[] args) {
        SpringApplication.run(RestoApplication.class, args);
    }
}
