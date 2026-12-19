package com.infinitycorp.resto.billing.gateway;
import java.util.*;
public interface PaymentGateway {
 record Order(String id,String provider,String publicKey,long amountPaise,String currency){}
 record Event(String eventId,String orderId,String paymentId,long amountPaise,String currency,String state){}
 record Refund(String id,String state,long amountPaise){}
 Order create(UUID receipt,long amount);
 boolean verify(byte[] raw,String signature);
 Event parse(byte[] raw);
 Optional<Event> fetch(String orderId);
 Refund refund(String paymentId,long amount,UUID requestId);
 default Optional<Refund> refundStatus(String reference){return Optional.empty();}
 default Optional<Refund> findRefund(String payment,UUID request){return Optional.empty();}
 String name();
 String publicKey();
}
