package com.infinitycorp.resto;
import com.infinitycorp.resto.common.Money;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.*;
class FoundationTest {
 @Test void knownTotpVector() { assertThat(com.infinitycorp.resto.auth.service.StaffMfa.totp("12345678901234567890".getBytes(java.nio.charset.StandardCharsets.US_ASCII),1)).isEqualTo("287082"); }
 @Test void moneyRoundingAndOverflow() {
  assertThat(Money.percentBp(9999,500)).isEqualTo(500);
  assertThat(Money.taxFromGross(10500,500)).isEqualTo(500);
  assertThat(Money.roundOffToRupee(10049)).isEqualTo(-49);
  assertThat(Money.roundOffToRupee(10050)).isEqualTo(50);
  assertThat(Money.percentBp(Long.MAX_VALUE,10000)).isEqualTo(Long.MAX_VALUE);
  assertThatThrownBy(()->Money.percentBp(-1,500)).isInstanceOf(IllegalArgumentException.class);
  assertThatThrownBy(()->Money.percentBp(Long.MAX_VALUE,20000)).isInstanceOf(ArithmeticException.class);
 }
}
