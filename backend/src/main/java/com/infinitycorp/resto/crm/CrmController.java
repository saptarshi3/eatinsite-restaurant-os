package com.infinitycorp.resto.crm;

import com.infinitycorp.resto.common.AuthUser;
import com.infinitycorp.resto.crm.CrmDtos.*;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/crm")
public class CrmController {
  private final CrmAnalyticsService analytics;
  private final CrmCustomerService customers;

  public CrmController(CrmAnalyticsService analytics, CrmCustomerService customers) {
    this.analytics = analytics;
    this.customers = customers;
  }

  @GetMapping("/overview")
  public ResponseEntity<CrmOverview> overview(
      @AuthenticationPrincipal AuthUser user,
      @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
      @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
      @RequestParam(required = false) Integer inactiveDays
  ) {
    return noStore(analytics.overview(user, from, to, inactiveDays));
  }

  @GetMapping("/customers")
  public ResponseEntity<CustomerPage> listCustomers(
      @AuthenticationPrincipal AuthUser user,
      @RequestParam(required = false) String q,
      @RequestParam(required = false) String segment,
      @RequestParam(required = false) Integer inactiveDays,
      @RequestParam(required = false) String consentChannel,
      @RequestParam(required = false) String consentStatus,
      @RequestParam(required = false) Long vipSpendPaise,
      @RequestParam(required = false) Integer frequentVisits,
      @RequestParam(defaultValue = "50") int limit,
      @RequestParam(defaultValue = "0") int offset
  ) {
    return noStore(customers.listCustomers(
        user, q, segment, inactiveDays, consentChannel, consentStatus, vipSpendPaise, frequentVisits, limit, offset
    ));
  }

  @PostMapping("/customers")
  public ResponseEntity<CustomerSummary> upsertCustomer(
      @AuthenticationPrincipal AuthUser user,
      @Valid @RequestBody UpsertCustomerRequest request
  ) {
    return noStore(customers.upsertCustomer(user, request));
  }

  @GetMapping("/customers/{id}")
  public ResponseEntity<CustomerDetail> getCustomer(
      @AuthenticationPrincipal AuthUser user,
      @PathVariable UUID id
  ) {
    return noStore(customers.getCustomer(user, id));
  }

  @PutMapping("/customers/{id}")
  public ResponseEntity<CustomerDetail> updateCustomer(
      @AuthenticationPrincipal AuthUser user,
      @PathVariable UUID id,
      @Valid @RequestBody UpdateCustomerRequest request
  ) {
    return noStore(customers.updateCustomer(user, id, request));
  }

  @PostMapping("/customers/{id}/loyalty/enrol")
  public ResponseEntity<CustomerDetail> enrolLoyalty(
      @AuthenticationPrincipal AuthUser user,
      @PathVariable UUID id
  ) {
    return noStore(customers.enrolLoyalty(user, id));
  }

  @GetMapping("/customers/{id}/timeline")
  public ResponseEntity<TimelinePage> getTimeline(
      @AuthenticationPrincipal AuthUser user,
      @PathVariable UUID id,
      @RequestParam(defaultValue = "50") int limit,
      @RequestParam(defaultValue = "0") int offset
  ) {
    return noStore(customers.getTimeline(user, id, limit, offset));
  }

  @GetMapping("/segments")
  public ResponseEntity<SegmentList> segments(
      @AuthenticationPrincipal AuthUser user,
      @RequestParam(required = false) Integer inactiveDays,
      @RequestParam(required = false) Long vipSpendPaise,
      @RequestParam(required = false) Integer frequentVisits
  ) {
    return noStore(analytics.segments(user, inactiveDays, vipSpendPaise, frequentVisits));
  }

  @GetMapping("/customers/{id}/consents")
  public ResponseEntity<List<ConsentItem>> getCustomerConsents(
      @AuthenticationPrincipal AuthUser user,
      @PathVariable UUID id
  ) {
    return noStore(customers.getConsents(user, id));
  }

  @PutMapping("/customers/{id}/consents/{channel}")
  public ResponseEntity<ConsentItem> updateCustomerConsent(
      @AuthenticationPrincipal AuthUser user,
      @PathVariable UUID id,
      @PathVariable String channel,
      @Valid @RequestBody UpdateConsentRequest request
  ) {
    return noStore(customers.updateConsent(user, id, channel, request));
  }

  @GetMapping("/consents")
  public ResponseEntity<ConsentOverviewPage> listConsents(
      @AuthenticationPrincipal AuthUser user,
      @RequestParam(required = false) String channel,
      @RequestParam(required = false) String status,
      @RequestParam(defaultValue = "50") int limit,
      @RequestParam(defaultValue = "0") int offset
  ) {
    return noStore(customers.listConsents(user, channel, status, limit, offset));
  }

  private <T> ResponseEntity<T> noStore(T body) {
    return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(body);
  }
}
