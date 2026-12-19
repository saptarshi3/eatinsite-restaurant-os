package com.infinitycorp.resto.common;
import org.springframework.stereotype.Component;
import org.springframework.http.HttpStatus;
@Component
public class PasswordPolicy {
 public void validate(String password) {
  if(password==null || password.length()<10 || password.length()>64 || password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length>72 || password.chars().noneMatch(Character::isLetter) || password.chars().noneMatch(Character::isDigit) || password.chars().allMatch(Character::isLetterOrDigit)) throw new AppException(HttpStatus.BAD_REQUEST,"WEAK_PASSWORD","Use 10-64 characters including a letter, number and symbol");
 }
}
