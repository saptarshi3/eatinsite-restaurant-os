package com.infinitycorp.resto.staff.service;
public interface CaptchaVerifier { boolean verify(String token,String ip); }
