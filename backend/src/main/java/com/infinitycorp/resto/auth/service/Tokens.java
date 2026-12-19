package com.infinitycorp.resto.auth.service;
import java.security.*;
import java.util.*;
import java.nio.charset.StandardCharsets;
public final class Tokens {
 private static final SecureRandom RANDOM=new SecureRandom();
 private Tokens() {}
 public static String random() { byte[] b=new byte[32]; RANDOM.nextBytes(b); return Base64.getUrlEncoder().withoutPadding().encodeToString(b); }
 public static String hash(String value) { try { return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8))); } catch(NoSuchAlgorithmException e) { throw new IllegalStateException(e); } }
}
