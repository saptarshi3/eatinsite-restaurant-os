package com.infinitycorp.resto.orders.service;
import com.infinitycorp.resto.orders.api.OrderDtos.*;
import com.infinitycorp.resto.billing.service.BillCalculator;
import com.infinitycorp.resto.common.*;
import org.springframework.stereotype.Service;
import org.springframework.jdbc.core.JdbcTemplate;
import java.util.*;
/**
 * Authoritative server-side order quotation engine operating solely in integer paise.
 *
 * <p>Re-reads active menu items and restaurant tax-inclusion settings from PostgreSQL, rejecting
 * unavailable dishes and flagging {@code PRICE_CHANGED} when client-supplied expected unit prices,
 * tax rates, or tax-inclusion flags no longer match current persisted values.
 */
@Service
public class PricingService {
 private final JdbcTemplate db;
 public PricingService(JdbcTemplate db){this.db=db;}
 public Quote quote(UUID rid,List<Line> requests) {
  if(requests==null || requests.isEmpty() || requests.size()>30)throw new AppException(org.springframework.http.HttpStatus.BAD_REQUEST,"VALIDATION","Order must contain 1-30 lines");
  boolean inclusive=db.queryForObject("SELECT prices_include_tax FROM restaurant WHERE id=?",Boolean.class,rid);List<Priced> lines=new ArrayList<>();long net=0,tax=0;int longest=0;
  for(Line line:requests) {
   var rows=db.queryForList("SELECT m.* FROM menu_item m JOIN menu_category c ON c.id=m.category_id AND c.restaurant_id=m.restaurant_id WHERE m.id=? AND m.restaurant_id=? AND c.is_active=true",line.menuItemId(),rid);
   if(rows.isEmpty())throw AppException.notFound("Dish");var m=rows.getFirst();if(!Boolean.TRUE.equals(m.get("is_available")))throw AppException.conflict("ITEM_UNAVAILABLE","Dish is unavailable");
   long price=((Number)m.get("price_paise")).longValue();int rate=((Number)m.get("tax_rate_bp")).intValue(),prep=((Number)m.get("prep_minutes")).intValue();
   if(line.expectedUnitPricePaise()!=null && line.expectedUnitPricePaise()!=price)throw AppException.conflict("PRICE_CHANGED","Dish price changed; request a fresh quote");
   if((line.expectedTaxRateBp()!=null && line.expectedTaxRateBp()!=rate) || (line.expectedPricesIncludeTax()!=null && line.expectedPricesIncludeTax()!=inclusive))throw AppException.conflict("PRICE_CHANGED","Tax changed; request a fresh quote");
   var amount=BillCalculator.amount(price,line.qty(),rate,inclusive);net=Math.addExact(net,amount.net());tax=Math.addExact(tax,amount.tax());longest=Math.max(longest,prep);
   lines.add(new Priced(line.menuItemId(),m.get("name").toString(),price,rate,line.qty(),amount.net(),amount.tax(),prep,inclusive,line.notes()));
  }
  int queue=db.queryForObject("SELECT count(*) FROM customer_order WHERE restaurant_id=? AND status IN ('PLACED','ACCEPTED','PREPARING')",Integer.class,rid);
  return new Quote(lines,net,tax,Math.addExact(net,tax),longest+Math.min(15,queue),List.of());
 }
}
