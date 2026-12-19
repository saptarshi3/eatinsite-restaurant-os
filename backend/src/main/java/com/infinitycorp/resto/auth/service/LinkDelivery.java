package com.infinitycorp.resto.auth.service;
/** Secret-bearing delivery boundary. Never send password links to application logs. */
public interface LinkDelivery { void send(String email,String token); }
