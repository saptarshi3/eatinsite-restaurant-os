package com.infinitycorp.resto.billing.api;
import com.infinitycorp.resto.billing.service.BillCalculator;
import jakarta.validation.constraints.*;
import java.util.*;
import java.time.Instant;
public final class BillingDtos {
 private BillingDtos() {}
 public enum Method { CASH,CARD }
 @io.swagger.v3.oas.annotations.media.Schema(name="BillingManual")
 public record Manual(@NotNull Method method,@NotNull @Min(1) Long amountPaise,@Size(max=120) String reference) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="BillingAdjust")
 public record Adjust(@Min(0) Long discountPaise) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="BillingReason")
 public record Reason(@NotBlank @Size(max=300) String reason) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="BillingBill")
 public record Bill(UUID id,UUID sessionId,UUID tableId,int tableNumber,String status,String invoiceNo,Instant paidAt,long paidPaise,long duePaise,BillCalculator.Totals totals,List<BillCalculator.Charge> lines,String receiptUrl) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="BillingPayment")
 public record Payment(UUID id,UUID billId,String method,long amountPaise,String status,String reference,UUID recordedBy,Instant createdAt,long refundedPaise,boolean capturedUnallocated) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="BillingPaid")
 public record Paid(Payment payment,Bill bill) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="BillingReceiptLine")
 public record ReceiptLine(String name,long unitPricePaise,int qty,int taxRateBp,long netPaise,long taxPaise) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="BillingReceipt")
 public record Receipt(String invoiceNo,String restaurantName,String gstin,String address,Instant paidAt,BillCalculator.Totals totals,List<ReceiptLine> lines) {}
}
