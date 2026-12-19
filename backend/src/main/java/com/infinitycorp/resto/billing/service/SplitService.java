package com.infinitycorp.resto.billing.service;
import com.infinitycorp.resto.billing.api.BillingDtos.*;
import com.infinitycorp.resto.common.*;
import org.springframework.stereotype.Service;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import java.util.*;
import java.math.BigInteger;
@Service
public class SplitService {
 public record Payer(String label,Long amountPaise,List<UUID> itemIds){}
 public record Share(UUID id,String payerLabel,long amountPaise,long taxPaise,long paidPaise,long reservedPaise,List<UUID> itemIds){}
 private final JdbcTemplate db;private final BillingService billing;private final AuditService audit;
 public SplitService(JdbcTemplate db,BillingService billing,AuditService audit){this.db=db;this.billing=billing;this.audit=audit;}
 public List<Share> list(AuthUser u,UUID bill){billing.staff(u,bill);return shares(u.restaurantId(),bill);}
 public List<Share> guest(GuestSession g){var bill=billing.guest(g);return shares(g.restaurantId(),bill.id());}
 private List<Share> shares(UUID rid,UUID bill){return db.query("SELECT s.*,(SELECT coalesce(sum(p.amount_paise),0) FROM payment p WHERE p.share_id=s.id AND p.status IN ('SUCCEEDED','REFUNDED')) paid,(SELECT coalesce(sum(p.amount_paise),0) FROM payment p WHERE p.share_id=s.id AND p.status='PENDING') reserved FROM bill_share s WHERE s.restaurant_id=? AND s.bill_id=? ORDER BY s.payer_label",(r,n)->{UUID id=r.getObject("id",UUID.class);return new Share(id,r.getString("payer_label"),r.getLong("amount_paise"),r.getLong("tax_paise"),r.getLong("paid"),r.getLong("reserved"),db.query("SELECT item_id FROM bill_share_item WHERE share_id=? AND restaurant_id=?",(x,k)->x.getObject(1,UUID.class),id,rid));},rid,bill);}
 @Transactional public List<Share> allocate(AuthUser u,UUID id,String mode,List<Payer> payers){
  var bill=billing.staff(u,id);if(!"PAYMENT_REQUESTED".equals(bill.status()) || db.queryForObject("SELECT count(*) FROM payment WHERE bill_id=? AND status IN ('PENDING','SUCCEEDED','REFUNDED','FAILED')",Long.class,id)>0)throw AppException.conflict("SPLIT_LOCKED","Freeze bill and split before receiving payments");
  if(!Set.of("ITEM","AMOUNT").contains(mode) || payers==null || payers.size()<2 || payers.size()>20)throw new AppException(org.springframework.http.HttpStatus.BAD_REQUEST,"VALIDATION","Use 2-20 named payers");
  Set<String> labels=new HashSet<>();for(var p:payers)if(p.label()==null || p.label().isBlank() || p.label().length()>60 || !labels.add(p.label()))throw AppException.conflict("INVALID_PAYER","Unique payer labels required");
  long[] amounts=new long[payers.size()],taxes=new long[payers.size()],weights=new long[payers.size()];Set<UUID> seen=new HashSet<>();
  if(mode.equals("ITEM")){var lines=new HashMap<UUID,BillCalculator.Charge>();bill.lines().forEach(l->lines.put(l.id(),l));
   for(int n=0;n<payers.size();n++){var p=payers.get(n);if(p.itemIds()==null || p.itemIds().isEmpty())throw AppException.conflict("INVALID_SPLIT","Select items for every payer");for(UUID item:p.itemIds()){var line=lines.get(item);if(line==null || !seen.add(item))throw AppException.conflict("ITEM_ALREADY_ALLOCATED","Every active item must belong to exactly one payer");var amount=BillCalculator.amount(line.unitPricePaise(),line.qty(),line.taxRateBp(),line.pricesIncludeTax());weights[n]=Math.addExact(weights[n],amount.total());taxes[n]=Math.addExact(taxes[n],amount.tax());}}
   if(seen.size()!=lines.size())throw AppException.conflict("UNALLOCATED_ITEMS","Allocate all items");amounts=distribute(bill.totals().totalPaise(),weights);
  }else {long sum=0;for(int n=0;n<payers.size();n++){Long a=payers.get(n).amountPaise();if(a==null || a<=0 || a>bill.totals().totalPaise())throw AppException.conflict("INVALID_SPLIT","Positive payer amounts required");amounts[n]=a;sum=Math.addExact(sum,a);}if(sum!=bill.totals().totalPaise())throw AppException.conflict("INVALID_SPLIT","Shares must equal the bill total");taxes=distribute(bill.totals().taxPaise(),amounts);}
  if(Arrays.stream(amounts).anyMatch(a->a<=0))throw AppException.conflict("INVALID_SPLIT","Each share must have a positive payable balance");
  db.update("DELETE FROM bill_share_item WHERE bill_id=? AND restaurant_id=?",id,u.restaurantId());db.update("DELETE FROM bill_share WHERE bill_id=? AND restaurant_id=?",id,u.restaurantId());
  for(int n=0;n<payers.size();n++){UUID share=UUID.randomUUID();db.update("INSERT INTO bill_share(id,restaurant_id,bill_id,payer_label,mode,amount_paise,tax_paise) VALUES (?,?,?,?,?,?,?)",share,u.restaurantId(),id,payers.get(n).label(),mode,amounts[n],taxes[n]);if(mode.equals("ITEM"))for(UUID item:payers.get(n).itemIds())db.update("INSERT INTO bill_share_item(restaurant_id,bill_id,share_id,item_id) VALUES (?,?,?,?)",u.restaurantId(),id,share,item);}
  audit.log(u,"BILL_SPLIT","bill",id.toString(),Map.of("mode",mode,"payers",Integer.toString(payers.size())));return shares(u.restaurantId(),id);
 }
 @Transactional public void clear(AuthUser u,UUID id){billing.staff(u,id);if(db.queryForObject("SELECT count(*) FROM payment WHERE bill_id=?",Long.class,id)>0)throw AppException.conflict("SPLIT_LOCKED","Payment history preserves allocations");db.update("DELETE FROM bill_share_item WHERE bill_id=? AND restaurant_id=?",id,u.restaurantId());db.update("DELETE FROM bill_share WHERE bill_id=? AND restaurant_id=?",id,u.restaurantId());audit.log(u,"BILL_SPLIT_CLEARED","bill",id.toString(),Map.of());}
 public static long[] distribute(long total,long[] weights){long sum=Arrays.stream(weights).reduce(0,Math::addExact);if(sum<=0)throw AppException.conflict("INVALID_SPLIT","No value to allocate");long[] result=new long[weights.length];BigInteger[] remainder=new BigInteger[weights.length];long assigned=0;for(int i=0;i<weights.length;i++){var parts=BigInteger.valueOf(total).multiply(BigInteger.valueOf(weights[i])).divideAndRemainder(BigInteger.valueOf(sum));result[i]=parts[0].longValueExact();remainder[i]=parts[1];assigned=Math.addExact(assigned,result[i]);}var indices=new ArrayList<Integer>();for(int i=0;i<weights.length;i++)indices.add(i);indices.sort((a,b)->remainder[b].compareTo(remainder[a]));for(long n=0;n<total-assigned;n++)result[indices.get((int)n)]++;return result;}
}
