package com.infinitycorp.resto.billing.service;
import com.infinitycorp.resto.common.Money;
import org.springframework.stereotype.Component;
import java.util.*;
/**
 * Deterministic bill totals calculator operating exclusively on integer paise and basis points.
 *
 * <p>Supports both tax-inclusive and tax-exclusive menu items, groups tax into CGST/SGST splits,
 * applies service charges, discounts, and advance adjustments, and rounds the final payable total
 * to the nearest rupee using exact integer math ({@link Math#addExact}, {@link Math#subtractExact},
 * {@link Math#multiplyExact}).
 */
@Component
public class BillCalculator {
 @io.swagger.v3.oas.annotations.media.Schema(name="BillCharge")
 public record Charge(UUID id,String name,long unitPricePaise,int qty,int taxRateBp,boolean pricesIncludeTax) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="BillAmount")
 public record Amount(long net,long tax,long total) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="BillTaxGroup")
 public record TaxGroup(int rateBp,long taxPaise,long cgstPaise,long sgstPaise) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="BillTotals")
 public record Totals(long subtotalPaise,long taxPaise,long serviceChargePaise,long discountPaise,long advanceAdjustmentPaise,long roundOffPaise,long totalPaise,List<TaxGroup> taxes) {}
 public static Amount amount(long price,int qty,int rate,boolean inclusive) {long line=Math.multiplyExact(price,qty);long tax=inclusive?Money.taxFromGross(line,rate):Money.percentBp(line,rate);return new Amount(inclusive?line-tax:line,tax,inclusive?line:Math.addExact(line,tax));}
 public Totals calculate(List<Charge> lines,int serviceBp,long discount,long advance) {
  if(discount<0 || advance<0)throw new IllegalArgumentException("Negative adjustment");long net=0,tax=0;Map<Integer,Long> groups=new TreeMap<>();
  for(var line:lines){Amount a=amount(line.unitPricePaise(),line.qty(),line.taxRateBp(),line.pricesIncludeTax());net=Math.addExact(net,a.net());tax=Math.addExact(tax,a.tax());groups.merge(line.taxRateBp(),a.tax(),Math::addExact);}
  long service=Money.percentBp(net,serviceBp);long before=Math.max(0,Math.subtractExact(Math.subtractExact(Math.addExact(Math.addExact(net,tax),service),discount),advance));long round=Money.roundOffToRupee(before);
  return new Totals(net,tax,service,discount,advance,round,Math.addExact(before,round),groups.entrySet().stream().map(e->new TaxGroup(e.getKey(),e.getValue(),e.getValue()/2,e.getValue()-e.getValue()/2)).toList());
 }
}
