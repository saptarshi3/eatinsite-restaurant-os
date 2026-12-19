package com.infinitycorp.resto.billing.api;
import com.infinitycorp.resto.billing.service.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.*;
@RestController
public class ReceiptPdfController {
 private final BillingService billing;private final ReceiptPdf pdf;
 public ReceiptPdfController(BillingService billing,ReceiptPdf pdf){this.billing=billing;this.pdf=pdf;}
 @GetMapping(value="/api/public/receipts/{token}/pdf",produces="application/pdf") public ResponseEntity<byte[]> pdf(@PathVariable String token){if(token.length()>128)throw com.infinitycorp.resto.common.AppException.notFound("Receipt");return ResponseEntity.ok().header("Content-Disposition","attachment; filename=receipt.pdf").header("Cache-Control","private, max-age=300").body(pdf.render(billing.receipt(token)));}
}
