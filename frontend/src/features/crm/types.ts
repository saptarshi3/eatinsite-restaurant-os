import type { ConsentChannel, ConsentStatus } from "./format";

export type ExpiryMode = "UNCONFIGURED" | "NEVER" | "DAYS";

/** Matches backend LoyaltyPolicy.Policy */
export interface LoyaltyPolicyDto {
  enabled: boolean;
  earnSpendPaise: number | null;
  earnPoints: number | null;
  redeemPoints: number | null;
  redeemValuePaise: number | null;
  expiryMode: ExpiryMode;
  expiryDays: number | null;
}

/** Matches backend LoyaltyAccounts.Account */
export interface LoyaltyAccountDto {
  id: string;
  pointsBalance: number;
  createdAt: string;
}

/** Matches backend LoyaltyAccounts.Entry */
export interface LoyaltyEntryDto {
  id: string;
  accountId: string;
  transactionType: string;
  pointsDelta: number;
  reason: string | null;
  orderId: string | null;
  billId: string | null;
  createdAt: string;
}

/** Matches backend LoyaltyController.Adjustment */
export interface LoyaltyAdjustmentRequest {
  pointsDelta: number;
  reason: string;
  orderId?: string | null;
  billId?: string | null;
}

/* -------------------------------------------------------------------------- */
/*  CRM Overview                                                              */
/* -------------------------------------------------------------------------- */

export interface DayCountPoint {
  day: string;
  count: number;
}

export interface NewVsReturningPoint {
  day: string;
  newCustomers: number;
  returningCustomers: number;
}

export interface AttributedRevenuePoint {
  day: string;
  attributedRevenuePaise: number;
  totalRevenuePaise: number;
  bills: number;
}

export interface TopCustomerItem {
  customerId: string;
  fullName: string | null;
  normalizedPhone: string;
  visits: number;
  totalSpendPaise: number;
  lastVisitAt: string | null;
}

export interface BucketCountPoint {
  bucket: string;
  count: number;
}

export interface LoyaltyActivityPoint {
  day: string;
  pointsIssued: number;
  pointsRedeemed: number;
}

export interface CrmOverviewDto {
  from: string;
  to: string;
  timezone: string;
  inactiveDays?: number;
  totalIdentifiableCustomers: number;
  newCustomers: number;
  returningCustomers: number;
  repeatCustomerRateBp: number;
  totalRestaurantRevenuePaise: number;
  attributedCustomerRevenuePaise: number;
  anonymousRevenuePaise: number;
  attributedBillCount: number;
  averageOrderValuePaise: number;
  averageVisitsPerCustomer: string | number;
  customersWithPositivePointsBalance: number;
  loyaltyPointsIssued: number;
  loyaltyPointsRedeemed: number;
  inactiveCustomers: number;
  retentionRateBp: number | null;
  retentionNote?: string | null;
  newCustomersOverTime: DayCountPoint[];
  newVsReturningOverTime: NewVsReturningPoint[];
  attributedRevenueOverTime: AttributedRevenuePoint[];
  topCustomers: TopCustomerItem[];
  visitFrequencyDistribution: BucketCountPoint[];
  loyaltyActivityOverTime: LoyaltyActivityPoint[];
  inactivityDistribution: BucketCountPoint[];
}

/* -------------------------------------------------------------------------- */
/*  CRM Directory & Customer 360                                              */
/* -------------------------------------------------------------------------- */

export type ConsentMap = Record<ConsentChannel, ConsentStatus>;

export type ConsentInitiationMode = "CUSTOMER_INITIATED" | "STAFF_CAPTURED";

export interface ConsentItemDto {
  channel: ConsentChannel;
  status: ConsentStatus;
  source: string | null;
  purpose: string | null;
  evidenceRef: string | null;
  evidenceDescription: string | null;
  initiationMode: ConsentInitiationMode | null;
  capturedBy: string | null;
  capturedAt: string | null;
  consentedAt: string | null;
  revokedAt: string | null;
  updatedAt: string | null;
}

export interface CrmCustomerSummaryDto {
  id: string;
  normalizedPhone: string;
  phoneVerified: boolean;
  phoneVerifiedAt: string | null;
  phoneVerificationMethod: string | null;
  loyaltyAccountId: string | null;
  loyaltyEnrolled: boolean;
  fullName: string | null;
  email: string | null;
  dateOfBirth: string | null;
  anniversaryDate: string | null;
  tags: string[];
  notes: string | null;
  version: number;
  createdAt: string;
  visits: number;
  firstVisitAt: string | null;
  lastVisitAt: string | null;
  totalSpendPaise: number;
  averageOrderValuePaise: number;
  pointsBalance: number;
  isRepeat: boolean;
  segments: string[];
  consents: ConsentMap;
}

export interface CrmCustomerPageDto {
  items: CrmCustomerSummaryDto[];
  total: number;
  limit: number;
  offset: number;
}

export interface CrmCustomerDetailDto extends CrmCustomerSummaryDto {
  loyaltyPointsEarned: number;
  loyaltyPointsRedeemed: number;
  consentDetails: ConsentItemDto[];
}

export interface CreateCustomerRequest {
  phone: string;
  fullName?: string | null;
  email?: string | null;
  dateOfBirth?: string | null;
  anniversaryDate?: string | null;
  tags?: string[] | null;
  notes?: string | null;
}

export interface UpdateCustomerRequest {
  fullName?: string | null;
  email?: string | null;
  dateOfBirth?: string | null;
  anniversaryDate?: string | null;
  tags?: string[] | null;
  notes?: string | null;
  version?: number | null;
}

/* -------------------------------------------------------------------------- */
/*  Timeline                                                                  */
/* -------------------------------------------------------------------------- */

export interface CrmTimelineItemDto {
  id: string;
  type: "BILL" | "LOYALTY" | "CONSENT";
  occurredAt: string;
  title: string;
  subtitle: string | null;
  amountPaise: number | null;
  pointsDelta: number | null;
  channel: string | null;
  status: string | null;
  referenceId: string | null;
}

export interface CrmTimelinePageDto {
  items: CrmTimelineItemDto[];
  total: number;
  limit: number;
  offset: number;
}

/* -------------------------------------------------------------------------- */
/*  Segments                                                                  */
/* -------------------------------------------------------------------------- */

export interface CrmSegmentDto {
  key: string;
  label: string;
  description: string;
  customerCount: number;
  totalSpendPaise: number;
}

export interface CrmSegmentsResponseDto {
  inactiveDays: number;
  vipSpendPaise: number;
  frequentVisits: number;
  segments: CrmSegmentDto[];
}

/* -------------------------------------------------------------------------- */
/*  Marketing Consent                                                         */
/* -------------------------------------------------------------------------- */

export interface UpdateConsentRequest {
  status: ConsentStatus;
  source?: string | null;
  purpose?: string | null;
  evidenceRef?: string | null;
  evidenceDescription?: string | null;
  capturedAt?: string | null;
}

export interface ConsentChannelSummaryDto {
  channel: ConsentChannel;
  optedIn: number;
  optedOut: number;
  unset: number;
}

export interface ConsentListItemDto {
  customerId: string;
  normalizedPhone: string;
  fullName: string | null;
  email: string | null;
  channel: ConsentChannel;
  status: ConsentStatus;
  source: string | null;
  purpose: string | null;
  evidenceRef: string | null;
  evidenceDescription: string | null;
  initiationMode: ConsentInitiationMode | null;
  capturedBy: string | null;
  capturedAt: string | null;
  consentedAt: string | null;
  revokedAt: string | null;
  updatedAt: string | null;
}

export interface CrmConsentsResponseDto {
  summary: ConsentChannelSummaryDto[];
  items: ConsentListItemDto[];
  total: number;
  limit: number;
  offset: number;
}

/* -------------------------------------------------------------------------- */
/*  Query Params                                                              */
/* -------------------------------------------------------------------------- */

export interface OverviewQuery {
  from?: string;
  to?: string;
  inactiveDays?: number;
}

export interface CustomersQuery {
  q?: string;
  segment?: string;
  inactiveDays?: number;
  vipSpendPaise?: number;
  frequentVisits?: number;
  consentChannel?: ConsentChannel | "";
  consentStatus?: ConsentStatus | "";
  limit?: number;
  offset?: number;
}

export interface SegmentsQuery {
  inactiveDays?: number;
  vipSpendPaise?: number;
  frequentVisits?: number;
}

export interface ConsentsQuery {
  channel?: ConsentChannel | "";
  status?: ConsentStatus | "";
  limit?: number;
  offset?: number;
}
