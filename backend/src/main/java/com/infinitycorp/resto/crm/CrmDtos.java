package com.infinitycorp.resto.crm;

import jakarta.validation.constraints.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public final class CrmDtos {
  private CrmDtos() {}

  public enum ConsentChannel {
    SMS, EMAIL, WHATSAPP, PUSH
  }

  public enum ConsentStatus {
    OPTED_IN, OPTED_OUT, UNSET
  }

  public record DayCount(LocalDate day, long count) {}

  public record NewVsReturningPoint(LocalDate day, long newCustomers, long returningCustomers) {}

  public record AttributedRevenuePoint(
      LocalDate day,
      long attributedRevenuePaise,
      long totalRevenuePaise,
      long bills
  ) {}

  public record TopCustomer(
      UUID customerId,
      String fullName,
      String normalizedPhone,
      long visits,
      long totalSpendPaise,
      Instant lastVisitAt
  ) {}

  public record BucketCount(String bucket, long count) {}

  public record LoyaltyActivityPoint(LocalDate day, long pointsIssued, long pointsRedeemed) {}

  public record CrmOverview(
      LocalDate from,
      LocalDate to,
      String timezone,
      int inactiveDays,
      long totalIdentifiableCustomers,
      long newCustomers,
      long newCustomersFromVisits,
      long returningCustomers,
      int repeatCustomerRateBp,
      long totalRestaurantRevenuePaise,
      long attributedCustomerRevenuePaise,
      long anonymousRevenuePaise,
      long attributedBillCount,
      long averageOrderValuePaise,
      String averageVisitsPerCustomer,
      long customersWithPositivePointsBalance,
      long loyaltyPointsIssued,
      long loyaltyPointsRedeemed,
      long inactiveCustomers,
      Integer retentionRateBp,
      String retentionNote,
      List<DayCount> newCustomersOverTime,
      List<NewVsReturningPoint> newVsReturningOverTime,
      List<AttributedRevenuePoint> attributedRevenueOverTime,
      List<TopCustomer> topCustomers,
      List<BucketCount> visitFrequencyDistribution,
      List<LoyaltyActivityPoint> loyaltyActivityOverTime,
      List<BucketCount> inactivityDistribution
  ) {}

  public record CustomerSummary(
      UUID id,
      String normalizedPhone,
      boolean phoneVerified,
      Instant phoneVerifiedAt,
      String phoneVerificationMethod,
      UUID loyaltyAccountId,
      boolean loyaltyEnrolled,
      String fullName,
      String email,
      LocalDate dateOfBirth,
      LocalDate anniversaryDate,
      List<String> tags,
      String notes,
      long version,
      Instant createdAt,
      long visits,
      Instant firstVisitAt,
      Instant lastVisitAt,
      long totalSpendPaise,
      long averageOrderValuePaise,
      long pointsBalance,
      boolean isRepeat,
      List<String> segments,
      Map<String, String> consents
  ) {}

  public record CustomerPage(long total, int limit, int offset, List<CustomerSummary> items) {}

  public record ConsentItem(
      ConsentChannel channel,
      ConsentStatus status,
      String source,
      String purpose,
      String evidenceRef,
      String evidenceDescription,
      String initiationMode,
      UUID capturedBy,
      Instant capturedAt,
      Instant consentedAt,
      Instant revokedAt,
      Instant updatedAt
  ) {}

  public record CustomerDetail(
      UUID id,
      String normalizedPhone,
      boolean phoneVerified,
      Instant phoneVerifiedAt,
      String phoneVerificationMethod,
      UUID loyaltyAccountId,
      boolean loyaltyEnrolled,
      String fullName,
      String email,
      LocalDate dateOfBirth,
      LocalDate anniversaryDate,
      List<String> tags,
      String notes,
      long version,
      Instant createdAt,
      long visits,
      Instant firstVisitAt,
      Instant lastVisitAt,
      long totalSpendPaise,
      long averageOrderValuePaise,
      long pointsBalance,
      boolean isRepeat,
      List<String> segments,
      Map<String, String> consents,
      long loyaltyPointsEarned,
      long loyaltyPointsRedeemed,
      List<ConsentItem> consentDetails
  ) {}

  public record UpsertCustomerRequest(
      @NotBlank @Size(max = 64) String phone,
      @Size(max = 120) String fullName,
      @Email @Size(max = 255) String email,
      LocalDate dateOfBirth,
      LocalDate anniversaryDate,
      @Size(max = 20) List<@NotBlank @Size(max = 40) String> tags,
      @Size(max = 2000) String notes
  ) {
    @Override
    public String toString() {
      return "UpsertCustomerRequest[phone=REDACTED]";
    }
  }

  public record UpdateCustomerRequest(
      @Size(max = 120) String fullName,
      @Email @Size(max = 255) String email,
      LocalDate dateOfBirth,
      LocalDate anniversaryDate,
      @Size(max = 20) List<@NotBlank @Size(max = 40) String> tags,
      @Size(max = 2000) String notes,
      Long version
  ) {}

  public record TimelineItem(
      UUID id,
      String type,
      Instant occurredAt,
      String title,
      String subtitle,
      Long amountPaise,
      Long pointsDelta,
      String channel,
      String status,
      UUID referenceId
  ) {}

  public record TimelinePage(long total, int limit, int offset, List<TimelineItem> items) {}

  public record SegmentSummary(
      String key,
      String label,
      String description,
      long customerCount,
      long totalSpendPaise
  ) {}

  public record SegmentList(
      int inactiveDays,
      long vipSpendPaise,
      int frequentVisits,
      List<SegmentSummary> segments
  ) {}

  public record UpdateConsentRequest(
      @NotNull ConsentStatus status,
      @Size(max = 40) String source,
      @Size(max = 40) String purpose,
      @Size(max = 160) String evidenceRef,
      @Size(max = 500) String evidenceDescription,
      Instant capturedAt
  ) {}

  public record GuestConsentRequest(
      @NotNull ConsentStatus status,
      @Size(max = 40) String purpose
  ) {}

  public record ConsentChannelSummary(
      ConsentChannel channel,
      long optedIn,
      long optedOut,
      long unset
  ) {}

  public record ConsentCustomerRow(
      UUID customerId,
      String normalizedPhone,
      String fullName,
      String email,
      ConsentChannel channel,
      ConsentStatus status,
      String source,
      String purpose,
      String evidenceRef,
      String evidenceDescription,
      String initiationMode,
      UUID capturedBy,
      Instant capturedAt,
      Instant consentedAt,
      Instant revokedAt,
      Instant updatedAt
  ) {}

  public record ConsentOverviewPage(
      List<ConsentChannelSummary> summary,
      long total,
      int limit,
      int offset,
      List<ConsentCustomerRow> items
  ) {}
}
