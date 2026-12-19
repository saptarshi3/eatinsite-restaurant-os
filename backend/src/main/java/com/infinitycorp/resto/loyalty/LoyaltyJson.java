package com.infinitycorp.resto.loyalty;

import com.fasterxml.jackson.core.*;
import com.fasterxml.jackson.databind.*;
import java.io.IOException;

/** Policy ratios and points are integers; never truncate fractions or coerce strings. */
public final class LoyaltyJson {
 private LoyaltyJson() {}
 public static class ExactLong extends JsonDeserializer<Long> {
  @Override public Long deserialize(JsonParser p,DeserializationContext c)throws IOException {
   if(p.currentToken()!=JsonToken.VALUE_NUMBER_INT)return (Long)c.handleUnexpectedToken(Long.class,p);
   return p.getLongValue();
  }
 }
 public static class ExactInteger extends JsonDeserializer<Integer> {
  @Override public Integer deserialize(JsonParser p,DeserializationContext c)throws IOException {
   if(p.currentToken()!=JsonToken.VALUE_NUMBER_INT)return (Integer)c.handleUnexpectedToken(Integer.class,p);
   return p.getIntValue();
  }
 }
}
