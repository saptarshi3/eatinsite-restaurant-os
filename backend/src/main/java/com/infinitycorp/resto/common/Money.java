package com.infinitycorp.resto.common;

import java.math.BigInteger;
/** Integer paise arithmetic with half-up rounding and explicit overflow rejection. */
public final class Money {
 private Money() {}
 public static long percentBp(long amount, int rate) { check(amount,rate); return rounded(BigInteger.valueOf(amount).multiply(BigInteger.valueOf(rate)),10000); }
 public static long taxFromGross(long gross,int rate) { check(gross,rate); return gross-rounded(BigInteger.valueOf(gross).multiply(BigInteger.valueOf(10000)),10000L+rate); }
 public static long roundOffToRupee(long total) { check(total,0); long remainder=total%100; return remainder<50 ? -remainder : 100-remainder; }
 private static long rounded(BigInteger value,long divisor) { return value.add(BigInteger.valueOf(divisor/2)).divide(BigInteger.valueOf(divisor)).longValueExact(); }
 private static void check(long value,int rate) { if(value<0 || rate<0) throw new IllegalArgumentException("Amounts and rates must be non-negative"); }
}
