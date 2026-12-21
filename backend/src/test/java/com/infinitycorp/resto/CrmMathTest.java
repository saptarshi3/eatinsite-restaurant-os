package com.infinitycorp.resto;

import com.infinitycorp.resto.crm.CrmMath;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;

import static org.assertj.core.api.Assertions.assertThat;

class CrmMathTest {
  private static final ZoneId IST = ZoneId.of("Asia/Kolkata");

  @Test
  void averagePaiseUsesHalfUpRoundingAndHandlesZero() {
    assertThat(CrmMath.averagePaise(0, 0)).isZero();
    assertThat(CrmMath.averagePaise(1000, 0)).isZero();
    assertThat(CrmMath.averagePaise(0, 5)).isZero();
    assertThat(CrmMath.averagePaise(100, 2)).isEqualTo(50);
    assertThat(CrmMath.averagePaise(101, 2)).isEqualTo(51);
    assertThat(CrmMath.averagePaise(1000, 3)).isEqualTo(333);
    assertThat(CrmMath.averagePaise(2000, 3)).isEqualTo(667);
  }

  @Test
  void ratioBpBoundsAndHalfUpRounding() {
    assertThat(CrmMath.ratioBp(0, 0)).isZero();
    assertThat(CrmMath.ratioBp(0, 10)).isZero();
    assertThat(CrmMath.ratioBp(10, 10)).isEqualTo(10000);
    assertThat(CrmMath.ratioBp(12, 10)).isEqualTo(10000);
    assertThat(CrmMath.ratioBp(1, 2)).isEqualTo(5000);
    assertThat(CrmMath.ratioBp(1, 3)).isEqualTo(3333);
    assertThat(CrmMath.ratioBp(2, 3)).isEqualTo(6667);
  }

  @Test
  void ratioDecimalProducesExactScale() {
    assertThat(CrmMath.ratioDecimal(0, 0)).isEqualTo("0.00");
    assertThat(CrmMath.ratioDecimal(5, 2)).isEqualTo("2.50");
    assertThat(CrmMath.ratioDecimal(10, 3)).isEqualTo("3.33");
    assertThat(CrmMath.ratioDecimal(20, 3)).isEqualTo("6.67");
  }

  @Test
  void segmentsReflectVisitsSpendLoyaltyInactivityAndConsent() {
    Instant now = Instant.parse("2026-12-20T12:00:00Z");

    assertThat(CrmMath.computeSegments(1, 100_000, 0, now.minus(2, ChronoUnit.DAYS), now, IST, 30, 500_000, 3, false))
        .containsExactlyInAnyOrder("NEW");

    assertThat(CrmMath.computeSegments(3, 600_000, 50, now.minus(20, ChronoUnit.DAYS), now, IST, 30, 500_000, 3, true))
        .containsExactlyInAnyOrder("REPEAT", "VIP", "LOYALTY_ACTIVE", "AT_RISK", "CONSENTED");

    assertThat(CrmMath.computeSegments(0, 0, 0, null, now, IST, 30, 500_000, 3, false))
        .containsExactlyInAnyOrder("INACTIVE");

    assertThat(CrmMath.computeSegments(2, 50_000, 10, now.minus(45, ChronoUnit.DAYS), now, IST, 30, 500_000, 3, false))
        .containsExactlyInAnyOrder("REPEAT", "LOYALTY_ACTIVE", "INACTIVE");
  }

  @Test
  void visitAndInactivityBucketsMatchContract() {
    assertThat(CrmMath.visitBucket(1)).isEqualTo("1");
    assertThat(CrmMath.visitBucket(2)).isEqualTo("2-3");
    assertThat(CrmMath.visitBucket(3)).isEqualTo("2-3");
    assertThat(CrmMath.visitBucket(4)).isEqualTo("4-5");
    assertThat(CrmMath.visitBucket(7)).isEqualTo("6-10");
    assertThat(CrmMath.visitBucket(11)).isEqualTo("11+");

    Instant now = Instant.parse("2026-12-20T12:00:00Z");
    assertThat(CrmMath.inactivityBucket(null, now, IST)).isEqualTo("never");
    assertThat(CrmMath.inactivityBucket(now.minus(5, ChronoUnit.DAYS), now, IST)).isEqualTo("0-30d");
    assertThat(CrmMath.inactivityBucket(now.minus(40, ChronoUnit.DAYS), now, IST)).isEqualTo("31-60d");
    assertThat(CrmMath.inactivityBucket(now.minus(75, ChronoUnit.DAYS), now, IST)).isEqualTo("61-90d");
    assertThat(CrmMath.inactivityBucket(now.minus(120, ChronoUnit.DAYS), now, IST)).isEqualTo("90d+");
  }

  @Test
  void segmentsRespectRestaurantTimezoneMidnightBoundary() {
    // 2026-12-20T18:35:00Z is 2026-12-21 00:05 IST; 2026-11-20T18:25:00Z is 2026-11-20 23:55 IST (31 days earlier in IST).
    Instant now = Instant.parse("2026-12-20T18:35:00Z");
    Instant lastVisit = Instant.parse("2026-11-20T18:25:00Z");
    assertThat(CrmMath.computeSegments(1, 10_000, 0, lastVisit, now, IST, 30, 500_000, 3, false))
        .contains("INACTIVE");
    // In UTC, both are 30 days apart -> AT_RISK rather than INACTIVE.
    ZoneId utc = ZoneId.of("UTC");
    assertThat(CrmMath.computeSegments(1, 10_000, 0, lastVisit, now, utc, 30, 500_000, 3, false))
        .contains("AT_RISK")
        .doesNotContain("INACTIVE");
  }

  @Test
  void averagePaiseHandlesValuesBeyondIntegerMax() {
    long total = 6_000_000_000L; // Rs 6 crore
    assertThat(CrmMath.averagePaise(total, 3)).isEqualTo(2_000_000_000L);
    assertThat(CrmMath.ratioBp(1, 10_000)).isEqualTo(1);
  }
}
