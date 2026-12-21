package com.infinitycorp.resto.crm;

import java.math.BigDecimal;
import java.math.BigInteger;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

/** Exact integer paise and basis-point math for CRM metrics (half-up rounding, no float/double). */
public final class CrmMath {
  private CrmMath() {}

  /** Computes floor-half-up average paise per order: round(totalPaise / count). Returns 0 if count <= 0. */
  public static long averagePaise(long totalPaise, long count) {
    if (count <= 0 || totalPaise <= 0) return 0L;
    BigInteger num = BigInteger.valueOf(totalPaise);
    BigInteger den = BigInteger.valueOf(count);
    return num.add(den.divide(BigInteger.TWO)).divide(den).longValueExact();
  }

  /** Computes basis points (0..10000) with half-up rounding. Returns 0 if denominator <= 0. */
  public static int ratioBp(long numerator, long denominator) {
    if (denominator <= 0 || numerator <= 0) return 0;
    if (numerator >= denominator) return 10000;
    BigInteger scaled = BigInteger.valueOf(numerator).multiply(BigInteger.valueOf(10000));
    BigInteger den = BigInteger.valueOf(denominator);
    int result = scaled.add(den.divide(BigInteger.TWO)).divide(den).intValueExact();
    return Math.max(0, Math.min(10000, result));
  }

  /** Exact decimal string with 2 decimal places (HALF_UP) for non-monetary ratios such as visits/customer. */
  public static String ratioDecimal(long numerator, long denominator) {
    if (denominator <= 0 || numerator <= 0) return "0.00";
    return BigDecimal.valueOf(numerator)
        .divide(BigDecimal.valueOf(denominator), 2, RoundingMode.HALF_UP)
        .toPlainString();
  }

  /** Computes server-derived CRM segments for a single customer. */
  public static List<String> computeSegments(
      long visits,
      long totalSpendPaise,
      long pointsBalance,
      Instant lastVisitAt,
      Instant now,
      ZoneId tz,
      int inactiveDays,
      long vipSpendPaise,
      int frequentVisits,
      boolean hasOptedInConsent
  ) {
    List<String> segments = new ArrayList<>();
    if (visits == 1) {
      segments.add("NEW");
    }
    if (visits >= 2) {
      segments.add("REPEAT");
    }
    if (totalSpendPaise >= vipSpendPaise || visits >= frequentVisits) {
      segments.add("VIP");
    }
    if (pointsBalance > 0) {
      segments.add("LOYALTY_ACTIVE");
    }
    if (lastVisitAt != null) {
      LocalDate lastDay = lastVisitAt.atZone(tz).toLocalDate();
      LocalDate today = now.atZone(tz).toLocalDate();
      long daysSince = ChronoUnit.DAYS.between(lastDay, today);
      if (daysSince > inactiveDays) {
        segments.add("INACTIVE");
      } else if (daysSince > Math.max(1, inactiveDays / 2)) {
        segments.add("AT_RISK");
      }
    } else {
      segments.add("INACTIVE");
    }
    if (hasOptedInConsent) {
      segments.add("CONSENTED");
    }
    return segments;
  }

  /** Visit frequency bucket label matching CRM overview chart contract. */
  public static String visitBucket(long visits) {
    if (visits <= 1) return "1";
    if (visits <= 3) return "2-3";
    if (visits <= 5) return "4-5";
    if (visits <= 10) return "6-10";
    return "11+";
  }

  /** Inactivity bucket label matching CRM overview chart contract. */
  public static String inactivityBucket(Instant lastVisitAt, Instant now, ZoneId tz) {
    if (lastVisitAt == null) return "never";
    long days = ChronoUnit.DAYS.between(lastVisitAt.atZone(tz).toLocalDate(), now.atZone(tz).toLocalDate());
    if (days <= 30) return "0-30d";
    if (days <= 60) return "31-60d";
    if (days <= 90) return "61-90d";
    return "90d+";
  }
}
