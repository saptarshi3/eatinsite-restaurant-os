package com.infinitycorp.resto;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.*;
import com.infinitycorp.resto.billing.service.BillCalculator;
class BillingMathTest {
 @Test void inclusiveExclusiveDiscountServiceAndOddPaisaSplit(){
  var calculator=new BillCalculator();var id=java.util.UUID.randomUUID();
  var totals=calculator.calculate(java.util.List.of(new BillCalculator.Charge(id,"Dish",3333,3,500,false)),500,1000,500);
  assertThat(totals.subtotalPaise()).isEqualTo(9999);assertThat(totals.taxPaise()).isEqualTo(500);assertThat(totals.serviceChargePaise()).isEqualTo(500);assertThat(totals.totalPaise()).isEqualTo(9500);
  var included=calculator.calculate(java.util.List.of(new BillCalculator.Charge(id,"Dish",10500,1,500,true)),0,0,0);assertThat(included.subtotalPaise()).isEqualTo(10000);assertThat(included.taxPaise()).isEqualTo(500);
  var odd=calculator.calculate(java.util.List.of(new BillCalculator.Charge(id,"Dish",10,1,500,false)),0,0,0);assertThat(odd.taxes().getFirst().cgstPaise()).isZero();assertThat(odd.taxes().getFirst().sgstPaise()).isEqualTo(1);
 }
}
