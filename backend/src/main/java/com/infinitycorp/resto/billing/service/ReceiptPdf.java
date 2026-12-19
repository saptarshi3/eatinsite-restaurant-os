package com.infinitycorp.resto.billing.service;
import com.infinitycorp.resto.billing.api.BillingDtos.Receipt;
import org.springframework.stereotype.Service;
import org.apache.pdfbox.pdmodel.*;
import org.apache.pdfbox.pdmodel.font.*;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import java.util.*;
@Service
public class ReceiptPdf {
 public byte[] render(Receipt receipt){
  try(var document=new PDDocument();var fontStream=getClass().getResourceAsStream("/fonts/NotoSans-Regular.ttf")){
   var font=PDType0Font.load(document,Objects.requireNonNull(fontStream));List<String> lines=new ArrayList<>();
   lines.add(receipt.restaurantName());lines.add("Invoice "+receipt.invoiceNo());lines.add("Paid "+receipt.paidAt());if(receipt.gstin()!=null)lines.add("GSTIN "+receipt.gstin());if(receipt.address()!=null)lines.add(receipt.address());lines.add("");
   for(var line:receipt.lines()){lines.add(line.qty()+" x "+line.name());lines.add("  INR "+money(line.netPaise()+line.taxPaise())+"   GST "+money(line.taxPaise()));}
   var t=receipt.totals();lines.add("");lines.add("Subtotal INR "+money(t.subtotalPaise()));lines.add("GST INR "+money(t.taxPaise()));for(var tax:t.taxes())lines.add("Rate "+(tax.rateBp()/100.0)+"% CGST "+money(tax.cgstPaise())+" SGST "+money(tax.sgstPaise()));lines.add("Service INR "+money(t.serviceChargePaise()));lines.add("Discount INR "+money(t.discountPaise()));lines.add("Advance INR "+money(t.advanceAdjustmentPaise()));lines.add("Round off INR "+money(t.roundOffPaise()));lines.add("TOTAL PAID INR "+money(t.totalPaise()));lines.add("Refunds and adjustments are recorded separately; issued invoice preserved.");
   List<String> wrapped=new ArrayList<>();for(String line:lines){String clean=line.replaceAll("[\\r\\n\\t]"," ");while(clean.length()>82){int split=clean.lastIndexOf(' ',82);if(split<1)split=82;wrapped.add(clean.substring(0,split));clean=clean.substring(split).stripLeading();}wrapped.add(clean);}
   PDPageContentStream stream=null;int y=0;try{for(String line:wrapped){if(y<55){if(stream!=null)stream.close();var page=new PDPage(PDRectangle.A4);document.addPage(page);stream=new PDPageContentStream(document,page);y=795;}stream.beginText();stream.setFont(font,10);stream.newLineAtOffset(40,y);stream.showText(line);stream.endText();y-=16;}}finally{if(stream!=null)stream.close();}
   var out=new java.io.ByteArrayOutputStream();document.save(out);return out.toByteArray();
  }catch(java.io.IOException e){throw new IllegalStateException("Receipt rendering unavailable");}
 }
 private String money(long paise){return java.math.BigDecimal.valueOf(paise,2).toPlainString();}
}
