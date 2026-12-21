import { productRequest } from "@/api/client";
import type {
  ConsentItemDto,
  ConsentsQuery,
  CreateCustomerRequest,
  CrmConsentsResponseDto,
  CrmCustomerDetailDto,
  CrmCustomerPageDto,
  CrmCustomerSummaryDto,
  CrmOverviewDto,
  CrmSegmentsResponseDto,
  CrmTimelinePageDto,
  CustomersQuery,
  LoyaltyAdjustmentRequest,
  LoyaltyEntryDto,
  LoyaltyPolicyDto,
  OverviewQuery,
  SegmentsQuery,
  UpdateConsentRequest,
  UpdateCustomerRequest,
} from "./types";
import type { ConsentChannel } from "./format";

function buildQuery(params: Record<string, string | number | undefined | null>): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    qs.set(key, String(value));
  }
  const str = qs.toString();
  return str ? `?${str}` : "";
}

export function buildOverviewPath(query: OverviewQuery = {}): string {
  return `/api/admin/crm/overview${buildQuery({
    from: query.from,
    to: query.to,
    inactiveDays: query.inactiveDays,
  })}`;
}

export function buildCustomersPath(query: CustomersQuery = {}): string {
  return `/api/admin/crm/customers${buildQuery({
    q: query.q?.trim(),
    segment: query.segment && query.segment !== "ALL" ? query.segment : undefined,
    inactiveDays: query.inactiveDays,
    vipSpendPaise: query.vipSpendPaise,
    frequentVisits: query.frequentVisits,
    consentChannel: query.consentChannel,
    consentStatus: query.consentStatus,
    limit: query.limit,
    offset: query.offset,
  })}`;
}

export function buildSegmentsPath(query: SegmentsQuery = {}): string {
  return `/api/admin/crm/segments${buildQuery({
    inactiveDays: query.inactiveDays,
    vipSpendPaise: query.vipSpendPaise,
    frequentVisits: query.frequentVisits,
  })}`;
}

export function buildConsentsPath(query: ConsentsQuery = {}): string {
  return `/api/admin/crm/consents${buildQuery({
    channel: query.channel,
    status: query.status,
    limit: query.limit,
    offset: query.offset,
  })}`;
}

export function buildTimelinePath(id: string, limit = 50, offset = 0): string {
  return `/api/admin/crm/customers/${encodeURIComponent(id)}/timeline${buildQuery({
    limit,
    offset,
  })}`;
}

export function buildLoyaltyEnrolPath(customerId: string): string {
  return `/api/admin/crm/customers/${encodeURIComponent(customerId)}/loyalty/enrol`;
}

export const crmApi = {
  // CRM Overview
  overview: (query: OverviewQuery = {}) =>
    productRequest<CrmOverviewDto>(buildOverviewPath(query)),

  // CRM Customers Directory & 360°
  customers: (query: CustomersQuery = {}) =>
    productRequest<CrmCustomerPageDto>(buildCustomersPath(query)),

  createCustomer: (body: CreateCustomerRequest) =>
    productRequest<CrmCustomerSummaryDto>("/api/admin/crm/customers", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  customer: (id: string) =>
    productRequest<CrmCustomerDetailDto>(`/api/admin/crm/customers/${encodeURIComponent(id)}`),

  updateCustomer: (id: string, body: UpdateCustomerRequest) =>
    productRequest<CrmCustomerDetailDto>(`/api/admin/crm/customers/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),

  enrolCustomerLoyalty: (customerId: string) =>
    productRequest<CrmCustomerDetailDto>(buildLoyaltyEnrolPath(customerId), {
      method: "POST",
    }),

  timeline: (id: string, limit = 50, offset = 0) =>
    productRequest<CrmTimelinePageDto>(buildTimelinePath(id, limit, offset)),

  // Segments
  segments: (query: SegmentsQuery = {}) =>
    productRequest<CrmSegmentsResponseDto>(buildSegmentsPath(query)),

  // Marketing Consent
  customerConsents: (id: string) =>
    productRequest<ConsentItemDto[]>(
      `/api/admin/crm/customers/${encodeURIComponent(id)}/consents`
    ),

  updateConsent: (id: string, channel: ConsentChannel, body: UpdateConsentRequest) =>
    productRequest<ConsentItemDto>(
      `/api/admin/crm/customers/${encodeURIComponent(id)}/consents/${encodeURIComponent(channel)}`,
      {
        method: "PUT",
        body: JSON.stringify(body),
      }
    ),

  consents: (query: ConsentsQuery = {}) =>
    productRequest<CrmConsentsResponseDto>(buildConsentsPath(query)),

  // Reused existing Loyalty admin endpoints
  getLoyaltyPolicy: () => productRequest<LoyaltyPolicyDto>("/api/admin/loyalty/policy"),

  updateLoyaltyPolicy: (body: LoyaltyPolicyDto) =>
    productRequest<LoyaltyPolicyDto>("/api/admin/loyalty/policy", {
      method: "PUT",
      body: JSON.stringify(body),
    }),

  loyaltyTransactions: (accountId: string) =>
    productRequest<LoyaltyEntryDto[]>(
      `/api/admin/loyalty/accounts/${encodeURIComponent(accountId)}/transactions`
    ),

  adjustLoyaltyPoints: (
    accountId: string,
    body: LoyaltyAdjustmentRequest,
    idempotencyKey: string
  ) =>
    productRequest<LoyaltyEntryDto>(
      `/api/admin/loyalty/accounts/${encodeURIComponent(accountId)}/adjustments`,
      {
        method: "POST",
        headers: { "Idempotency-Key": idempotencyKey },
        body: JSON.stringify(body),
      }
    ),
};
