import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Award, ReceiptText, ShieldCheck } from "lucide-react";
import { EmptyState, PageHeader, SectionCard } from "@/components/common/ui";
import { crmApi } from "./api";
import { CustomerTransactions } from "./CustomerTransactions";
import {
  CONSENT_CHANNEL_LABEL,
  CONSENT_CHANNELS,
  displayCustomerName,
  formatDateOnly,
  formatDateTime,
  formatPaise,
  makeIdempotencyKey,
  type ConsentChannel,
  type ConsentStatus,
} from "./format";
import type {
  ConsentItemDto,
  CrmCustomerDetailDto,
  CrmTimelinePageDto,
  LoyaltyEntryDto,
  UpdateConsentRequest,
} from "./types";
import {
  ConsentBadge,
  ConsentOptInModal,
  ErrorAlert,
  LoadingPanel,
  LoyaltyEnrolmentBadge,
  PhoneVerificationBadge,
  SegmentBadge,
} from "./components/CrmUi";

const TIMELINE_PAGE_SIZE = 25;

export default function CustomerDetailPage() {
  const { id = "" } = useParams<{ id: string }>();

  const [customer, setCustomer] = useState<CrmCustomerDetailDto | null>(null);
  const [timeline, setTimeline] = useState<CrmTimelinePageDto | null>(null);
  const [timelineOffset, setTimelineOffset] = useState(0);
  const [loyaltyTxns, setLoyaltyTxns] = useState<LoyaltyEntryDto[]>([]);
  const [loyaltyError, setLoyaltyError] = useState("");
  const [enrollingLoyalty, setEnrollingLoyalty] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Editable profile state
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [anniversaryDate, setAnniversaryDate] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [notes, setNotes] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");
  const [profileError, setProfileError] = useState("");

  // Loyalty adjustment form + draft-scoped idempotency key reuse across retries
  const [pointsDelta, setPointsDelta] = useState("");
  const [adjustReason, setAdjustReason] = useState("");
  const [adjusting, setAdjusting] = useState(false);
  const [adjustMsg, setAdjustMsg] = useState("");
  const [adjustError, setAdjustError] = useState("");
  const adjustDraftRef = useRef<{ signature: string; key: string } | null>(null);

  // Consent update state
  const [consentBusy, setConsentBusy] = useState<ConsentChannel | null>(null);
  const [consentError, setConsentError] = useState("");
  const [optInChannel, setOptInChannel] = useState<ConsentChannel | null>(null);
  const [optInError, setOptInError] = useState("");

  const syncProfileForm = (c: CrmCustomerDetailDto) => {
    setFullName(c.fullName ?? "");
    setEmail(c.email ?? "");
    setDateOfBirth(c.dateOfBirth ?? "");
    setAnniversaryDate(c.anniversaryDate ?? "");
    setTagsText((c.tags ?? []).join(", "));
    setNotes(c.notes ?? "");
  };

  const loadLoyaltyTransactions = useCallback(async (loyaltyAccountId: string) => {
    setLoyaltyError("");
    try {
      const txns = await crmApi.loyaltyTransactions(loyaltyAccountId);
      setLoyaltyTxns(txns);
    } catch (e) {
      setLoyaltyTxns([]);
      setLoyaltyError((e as Error).message || "Failed to load loyalty transactions");
    }
  }, []);

  const loadCustomer = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    setLoyaltyError("");
    try {
      const detail = await crmApi.customer(id);
      setCustomer(detail);
      syncProfileForm(detail);
      if (detail.loyaltyEnrolled && detail.loyaltyAccountId) {
        await loadLoyaltyTransactions(detail.loyaltyAccountId);
      } else {
        setLoyaltyTxns([]);
      }
    } catch (e) {
      setError((e as Error).message || "Failed to load customer profile");
    } finally {
      setLoading(false);
    }
  }, [id, loadLoyaltyTransactions]);

  const loadTimeline = useCallback(async () => {
    if (!id) return;
    try {
      const page = await crmApi.timeline(id, TIMELINE_PAGE_SIZE, timelineOffset);
      setTimeline(page);
    } catch (e) {
      setError((e as Error).message || "Failed to load customer timeline");
    }
  }, [id, timelineOffset]);

  useEffect(() => {
    void loadCustomer();
  }, [loadCustomer]);

  useEffect(() => {
    void loadTimeline();
  }, [loadTimeline]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!customer) return;
    setSavingProfile(true);
    setProfileMsg("");
    setProfileError("");
    try {
      const tags = tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const updated = await crmApi.updateCustomer(customer.id, {
        fullName: fullName.trim() || null,
        email: email.trim() || null,
        dateOfBirth: dateOfBirth || null,
        anniversaryDate: anniversaryDate || null,
        tags,
        notes: notes.trim() || null,
        version: customer.version,
      });
      setCustomer(updated);
      syncProfileForm(updated);
      setProfileMsg("Profile updated.");
    } catch (err) {
      setProfileError((err as Error).message || "Could not update customer profile");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleEnrolLoyalty = async () => {
    if (!customer) return;
    setEnrollingLoyalty(true);
    setError("");
    setLoyaltyError("");
    try {
      const updated = await crmApi.enrolCustomerLoyalty(customer.id);
      setCustomer(updated);
      syncProfileForm(updated);
      if (updated.loyaltyAccountId) {
        await loadLoyaltyTransactions(updated.loyaltyAccountId);
      }
      void loadTimeline();
    } catch (err) {
      setError((err as Error).message || "Could not enrol customer in loyalty");
    } finally {
      setEnrollingLoyalty(false);
    }
  };

  const handleAdjustPoints = async (e: FormEvent) => {
    e.preventDefault();
    if (!customer || !customer.loyaltyEnrolled || !customer.loyaltyAccountId) {
      setAdjustError("Enrol this customer in loyalty before adjusting points.");
      return;
    }
    const rawDelta = pointsDelta.trim();
    const rawReason = adjustReason.trim();
    if (!/^-?\d+$/.test(rawDelta)) {
      setAdjustError("Enter a non-zero integer points delta (positive to credit, negative to debit).");
      return;
    }
    const delta = Number.parseInt(rawDelta, 10);
    if (!Number.isSafeInteger(delta) || delta === 0) {
      setAdjustError("Enter a non-zero integer points delta (positive to credit, negative to debit).");
      return;
    }
    if (!rawReason) {
      setAdjustError("A reason is required for every loyalty adjustment.");
      return;
    }

    const signature = `${customer.loyaltyAccountId}|${delta}|${rawReason}`;
    if (!adjustDraftRef.current || adjustDraftRef.current.signature !== signature) {
      adjustDraftRef.current = {
        signature,
        key: makeIdempotencyKey("crm-adj"),
      };
    }
    const idempotencyKey = adjustDraftRef.current.key;

    setAdjusting(true);
    setAdjustMsg("");
    setAdjustError("");
    try {
      const entry = await crmApi.adjustLoyaltyPoints(
        customer.loyaltyAccountId,
        {
          pointsDelta: delta,
          reason: rawReason,
        },
        idempotencyKey
      );
      adjustDraftRef.current = null;
      setPointsDelta("");
      setAdjustReason("");
      setAdjustMsg("Loyalty points adjusted.");
      setLoyaltyTxns((prev) => [entry, ...prev.filter((tx) => tx.id !== entry.id)]);
      setCustomer((prev) =>
        prev
          ? {
              ...prev,
              pointsBalance: prev.pointsBalance + entry.pointsDelta,
              loyaltyPointsEarned:
                entry.pointsDelta > 0
                  ? prev.loyaltyPointsEarned + entry.pointsDelta
                  : prev.loyaltyPointsEarned,
              loyaltyPointsRedeemed:
                entry.pointsDelta < 0
                  ? prev.loyaltyPointsRedeemed + Math.abs(entry.pointsDelta)
                  : prev.loyaltyPointsRedeemed,
            }
          : prev
      );
      void loadTimeline();
    } catch (err) {
      setAdjustError((err as Error).message || "Could not adjust loyalty points");
    } finally {
      setAdjusting(false);
    }
  };

  const applyConsentUpdateToState = (updated: ConsentItemDto) => {
    setCustomer((prev) => {
      if (!prev) return prev;
      const others = (prev.consentDetails ?? []).filter((c) => c.channel !== updated.channel);
      return {
        ...prev,
        consents: {
          ...prev.consents,
          [updated.channel]: updated.status,
        },
        consentDetails: [...others, updated],
      };
    });
  };

  const handleRecordOptIn = async (payload: UpdateConsentRequest) => {
    if (!customer || !optInChannel) return;
    setConsentBusy(optInChannel);
    setOptInError("");
    try {
      const updated = await crmApi.updateConsent(customer.id, optInChannel, payload);
      applyConsentUpdateToState(updated);
      setOptInChannel(null);
      void loadTimeline();
    } catch (err) {
      setOptInError((err as Error).message || `Could not record ${optInChannel} opt-in`);
    } finally {
      setConsentBusy(null);
    }
  };

  const handleImmediateOptOut = async (channel: ConsentChannel) => {
    if (!customer) return;
    setConsentBusy(channel);
    setConsentError("");
    try {
      const updated = await crmApi.updateConsent(customer.id, channel, {
        status: "OPTED_OUT",
        source: "ADMIN_WITHDRAWAL",
      });
      applyConsentUpdateToState(updated);
      void loadTimeline();
    } catch (err) {
      setConsentError((err as Error).message || `Could not opt out of ${channel}`);
    } finally {
      setConsentBusy(null);
    }
  };

  const consentMap = new Map<ConsentChannel, ConsentItemDto>();
  for (const item of customer?.consentDetails ?? []) {
    consentMap.set(item.channel, item);
  }

  return (
    <div className="mx-auto min-w-0 max-w-[1440px] space-y-4 break-words">
      <div className="flex items-center gap-2">
        <Link
          to="/owner/customers"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-600 hover:text-brand-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
          Back to Customers & CRM
        </Link>
      </div>

      {error && <ErrorAlert message={error} onRetry={() => void loadCustomer()} />}
      {loading && !customer && <LoadingPanel label="Loading customer 360° profile…" />}

      {customer && (
        <>
          <PageHeader
            title={displayCustomerName(customer.fullName, customer.normalizedPhone)}
            subtitle={`${customer.normalizedPhone}${customer.email ? ` · ${customer.email}` : ""} · Member since ${formatDateOnly(customer.createdAt)}`}
            action={
              <div className="flex flex-wrap items-center gap-1.5">
                <PhoneVerificationBadge
                  verified={Boolean(customer.phoneVerified)}
                  method={customer.phoneVerificationMethod}
                />
                <LoyaltyEnrolmentBadge enrolled={Boolean(customer.loyaltyEnrolled)} />
                {customer.isRepeat && <SegmentBadge code="REPEAT" />}
                {customer.segments
                  .filter((s) => !(customer.isRepeat && s === "REPEAT"))
                  .map((s) => (
                    <SegmentBadge key={s} code={s} />
                  ))}
              </div>
            }
          />

          <CustomerTransactions key={customer.id} customerId={customer.id} onUpdated={() => { void loadCustomer(); void loadTimeline(); }} />
          {/* Legacy CRM.1 paid-bill metrics retain their existing definitions. */}
          <div className="card grid grid-cols-2 divide-x divide-y divide-line overflow-hidden lg:grid-cols-5 lg:divide-y-0">
            <div className="p-4">
              <div className="text-xs font-medium text-ink-500">Legacy paid visits</div>
              <div className="mt-1.5 text-2xl font-semibold leading-none text-ink-900 tabular-nums">
                {customer.visits}
              </div>
              <div className="mt-2 text-xs text-ink-500">
                First: {formatDateOnly(customer.firstVisitAt)}
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs font-medium text-ink-500">Last visit</div>
              <div className="mt-1.5 text-base font-semibold leading-tight text-ink-900">
                {formatDateTime(customer.lastVisitAt)}
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs font-medium text-ink-500">Total attributed spend</div>
              <div className="mt-1.5 text-2xl font-semibold leading-none text-ink-900 tabular-nums">
                {formatPaise(customer.totalSpendPaise)}
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs font-medium text-ink-500">Average order value</div>
              <div className="mt-1.5 text-2xl font-semibold leading-none text-ink-900 tabular-nums">
                {formatPaise(customer.averageOrderValuePaise)}
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs font-medium text-ink-500">Loyalty balance</div>
              {customer.loyaltyEnrolled ? (
                <>
                  <div className="mt-1.5 text-2xl font-semibold leading-none text-brand-700 tabular-nums">
                    {customer.pointsBalance} pts
                  </div>
                  <div className="mt-2 text-xs text-ink-500 tabular-nums">
                    +{customer.loyaltyPointsEarned} earned · −{customer.loyaltyPointsRedeemed} redeemed
                  </div>
                </>
              ) : (
                <div className="mt-2 space-y-2">
                  <div className="text-xs font-medium text-ink-600">Not enrolled</div>
                  <button
                    type="button"
                    className="btn-outline h-7 px-2.5 text-[11px]"
                    disabled={enrollingLoyalty}
                    onClick={() => void handleEnrolLoyalty()}
                  >
                    {enrollingLoyalty ? "Enrolling…" : "Enrol in Loyalty"}
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-3">
            {/* Left column: Profile form + Consent + Loyalty adjust */}
            <div className="min-w-0 space-y-4 lg:col-span-1">
              <SectionCard
                title="Customer profile"
                subtitle={`Version ${customer.version} (optimistic lock)`}
              >
                <form onSubmit={(e) => void handleSaveProfile(e)} className="space-y-3">
                  {profileError && <ErrorAlert message={profileError} />}
                  {profileMsg && (
                    <div
                      role="status"
                      className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800"
                    >
                      {profileMsg}
                    </div>
                  )}

                  <label className="flex flex-col gap-1 text-xs font-medium text-ink-700">
                    Full name
                    <input
                      className="input"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-medium text-ink-700">
                    Email
                    <input
                      type="email"
                      className="input"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex flex-col gap-1 text-xs font-medium text-ink-700">
                      Date of birth
                      <input
                        type="date"
                        className="input"
                        value={dateOfBirth}
                        onChange={(e) => setDateOfBirth(e.target.value)}
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-xs font-medium text-ink-700">
                      Anniversary
                      <input
                        type="date"
                        className="input"
                        value={anniversaryDate}
                        onChange={(e) => setAnniversaryDate(e.target.value)}
                      />
                    </label>
                  </div>
                  <label className="flex flex-col gap-1 text-xs font-medium text-ink-700">
                    Tags (comma separated)
                    <input
                      className="input"
                      placeholder="regular, vegan"
                      value={tagsText}
                      onChange={(e) => setTagsText(e.target.value)}
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-medium text-ink-700">
                    Notes
                    <textarea
                      className="input min-h-[80px] resize-y"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </label>

                  <button type="submit" className="btn-primary w-full" disabled={savingProfile}>
                    {savingProfile ? "Saving…" : "Save profile"}
                  </button>
                </form>
              </SectionCard>

              <SectionCard
                title="Marketing consent"
                subtitle="Opt-in requires verifiable evidence; opt-out is immediate and logged in the immutable audit trail."
              >
                {consentError && <ErrorAlert message={consentError} className="mb-3" />}
                <div className="divide-y divide-line">
                  {CONSENT_CHANNELS.map((ch) => {
                    const detail = consentMap.get(ch);
                    const status: ConsentStatus = detail?.status ?? customer.consents[ch] ?? "UNSET";
                    const busy = consentBusy === ch;
                    return (
                      <div key={ch} className="space-y-2 py-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs font-semibold text-ink-900">
                              {CONSENT_CHANNEL_LABEL[ch]}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                              <ConsentBadge status={status} />
                              {(detail?.capturedAt || detail?.updatedAt) && (
                                <span className="text-[10px] text-ink-400">
                                  {formatDateTime(detail.capturedAt ?? detail.updatedAt)}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex shrink-0 gap-1">
                            {status !== "OPTED_IN" && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => {
                                  setOptInError("");
                                  setOptInChannel(ch);
                                }}
                                className="btn-outline h-7 px-2 text-[11px]"
                              >
                                Record Opt-In
                              </button>
                            )}
                            {status !== "OPTED_OUT" && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleImmediateOptOut(ch)}
                                className="btn-outline h-7 px-2 text-[11px]"
                              >
                                {busy ? "Saving…" : "Opt out"}
                              </button>
                            )}
                          </div>
                        </div>

                        {detail &&
                          (detail.source ||
                            detail.purpose ||
                            detail.evidenceRef ||
                            detail.evidenceDescription ||
                            detail.initiationMode ||
                            detail.capturedBy) && (
                            <div className="rounded-lg border border-line bg-cream-50 px-2.5 py-2 text-[11px] text-ink-600 space-y-0.5">
                              {detail.source && (
                                <div>
                                  <span className="font-medium text-ink-700">Source:</span>{" "}
                                  {detail.source}
                                  {detail.initiationMode ? ` (${detail.initiationMode})` : ""}
                                </div>
                              )}
                              {detail.purpose && (
                                <div>
                                  <span className="font-medium text-ink-700">Purpose:</span>{" "}
                                  {detail.purpose}
                                </div>
                              )}
                              {(detail.evidenceRef || detail.evidenceDescription) && (
                                <div>
                                  <span className="font-medium text-ink-700">Evidence:</span>{" "}
                                  {[detail.evidenceRef, detail.evidenceDescription]
                                    .filter(Boolean)
                                    .join(" — ")}
                                </div>
                              )}
                              {detail.capturedBy && (
                                <div className="text-ink-500">
                                  <span className="font-medium text-ink-600">Actor:</span>{" "}
                                  {detail.capturedBy}
                                </div>
                              )}
                            </div>
                          )}
                      </div>
                    );
                  })}
                </div>
              </SectionCard>

              <SectionCard
                title="Adjust loyalty points"
                subtitle={
                  customer.loyaltyEnrolled && customer.loyaltyAccountId
                    ? "Idempotent ledger adjustment for the linked loyalty account."
                    : "Customer is not yet enrolled in loyalty."
                }
              >
                {!customer.loyaltyEnrolled || !customer.loyaltyAccountId ? (
                  <div className="space-y-3">
                    <p className="text-xs text-ink-600">
                      Customer identity and loyalty enrolment are separate. Enrol this customer to
                      create a linked loyalty account and adjust points.
                    </p>
                    <button
                      type="button"
                      className="btn-primary w-full"
                      disabled={enrollingLoyalty}
                      onClick={() => void handleEnrolLoyalty()}
                    >
                      {enrollingLoyalty ? "Enrolling…" : "Enrol in Loyalty"}
                    </button>
                  </div>
                ) : (
                  <form onSubmit={(e) => void handleAdjustPoints(e)} className="space-y-3">
                    {adjustError && <ErrorAlert message={adjustError} />}
                    {adjustMsg && (
                      <div
                        role="status"
                        className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800"
                      >
                        {adjustMsg}
                      </div>
                    )}

                    <label className="flex flex-col gap-1 text-xs font-medium text-ink-700">
                      Points delta (integer)
                      <input
                        type="number"
                        step={1}
                        required
                        className="input tabular-nums"
                        placeholder="e.g. 50 or -20"
                        value={pointsDelta}
                        onChange={(e) => {
                          setPointsDelta(e.target.value);
                          adjustDraftRef.current = null;
                        }}
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-xs font-medium text-ink-700">
                      Reason *
                      <input
                        required
                        maxLength={300}
                        className="input"
                        placeholder="Goodwill credit, correction…"
                        value={adjustReason}
                        onChange={(e) => {
                          setAdjustReason(e.target.value);
                          adjustDraftRef.current = null;
                        }}
                      />
                    </label>
                    <button type="submit" className="btn-primary w-full" disabled={adjusting}>
                      {adjusting ? "Submitting…" : "Apply adjustment"}
                    </button>
                  </form>
                )}
              </SectionCard>
            </div>

            {/* Right column: Unified Timeline + Loyalty ledger */}
            <div className="min-w-0 space-y-4 lg:col-span-2">
              <SectionCard
                title="Unified customer timeline"
                subtitle="Persisted attribution changes, orders, legacy paid bills, loyalty transactions and consent events."
              >
                {!timeline || timeline.items.length === 0 ? (
                  <EmptyState
                    title="No timeline events yet"
                    note="Verified paid bills, loyalty activity, and consent updates will appear here."
                  />
                ) : (
                  <>
                    <div className="divide-y divide-line">
                      {timeline.items.map((ev) => {
                        const icon =
                          ev.type === "BILL" ? (
                            <ReceiptText className="h-4 w-4 text-brand-700" strokeWidth={1.75} />
                          ) : ev.type === "LOYALTY" ? (
                            <Award className="h-4 w-4 text-amber-600" strokeWidth={1.75} />
                          ) : (
                            <ShieldCheck className="h-4 w-4 text-emerald-700" strokeWidth={1.75} />
                          );
                        return (
                          <div key={`${ev.type}-${ev.id}`} className="flex items-start gap-3 py-3">
                            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-cream-50">
                              {icon}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <span className="text-sm font-medium text-ink-900">{ev.title}</span>
                                <span className="text-xs text-ink-500">
                                  {formatDateTime(ev.occurredAt)}
                                </span>
                              </div>
                              {ev.subtitle && (
                                <p className="mt-0.5 text-xs text-ink-600">{ev.subtitle}</p>
                              )}
                              <div className="mt-1 flex flex-wrap gap-2 text-xs tabular-nums">
                                {ev.amountPaise != null && (
                                  <span className="font-medium text-ink-900">
                                    {formatPaise(ev.amountPaise)}
                                  </span>
                                )}
                                {ev.pointsDelta != null && (
                                  <span
                                    className={`font-medium ${
                                      ev.pointsDelta >= 0 ? "text-emerald-700" : "text-rose-700"
                                    }`}
                                  >
                                    {ev.pointsDelta >= 0 ? `+${ev.pointsDelta}` : ev.pointsDelta} pts
                                  </span>
                                )}
                                {ev.channel && (
                                  <span className="text-ink-500">Channel: {ev.channel}</span>
                                )}
                                {ev.status && (
                                  <span className="text-ink-500">Status: {ev.status}</span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-xs text-ink-500">
                      <span className="tabular-nums">{timeline.total} total events</span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          className="btn-outline h-8 px-3 text-xs"
                          disabled={timelineOffset === 0}
                          onClick={() =>
                            setTimelineOffset((prev) => Math.max(0, prev - TIMELINE_PAGE_SIZE))
                          }
                        >
                          Previous
                        </button>
                        <button
                          type="button"
                          className="btn-outline h-8 px-3 text-xs"
                          disabled={timelineOffset + TIMELINE_PAGE_SIZE >= timeline.total}
                          onClick={() => setTimelineOffset((prev) => prev + TIMELINE_PAGE_SIZE)}
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </SectionCard>

              <SectionCard
                title="Loyalty transactions"
                subtitle="Backed directly by GET /api/admin/loyalty/accounts/{loyaltyAccountId}/transactions."
              >
                {loyaltyError && (
                  <ErrorAlert
                    message={loyaltyError}
                    className="mb-3"
                    onRetry={() =>
                      customer.loyaltyAccountId
                        ? void loadLoyaltyTransactions(customer.loyaltyAccountId)
                        : undefined
                    }
                  />
                )}
                {!customer.loyaltyEnrolled || !customer.loyaltyAccountId ? (
                  <EmptyState
                    title="No linked loyalty account"
                    note="Enrol this customer in loyalty to start tracking points transactions."
                  />
                ) : loyaltyTxns.length === 0 ? (
                  <EmptyState title="No loyalty transactions" />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-line text-ink-500">
                        <tr>
                          <th className="pb-2 pr-3 font-medium">Type</th>
                          <th className="pb-2 pr-3 font-medium">Points</th>
                          <th className="pb-2 pr-3 font-medium">Reason</th>
                          <th className="pb-2 text-right font-medium">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {loyaltyTxns.map((tx) => (
                          <tr key={tx.id}>
                            <td className="py-2 pr-3 font-medium text-ink-700">
                              {tx.transactionType}
                            </td>
                            <td
                              className={`py-2 pr-3 font-semibold tabular-nums ${
                                tx.pointsDelta >= 0 ? "text-emerald-700" : "text-rose-700"
                              }`}
                            >
                              {tx.pointsDelta >= 0 ? `+${tx.pointsDelta}` : tx.pointsDelta}
                            </td>
                            <td className="py-2 pr-3 text-ink-600">{tx.reason ?? "—"}</td>
                            <td className="py-2 text-right text-ink-500">
                              {formatDateTime(tx.createdAt)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </SectionCard>
            </div>
          </div>

          <ConsentOptInModal
            open={optInChannel != null}
            customerLabel={displayCustomerName(customer.fullName, customer.normalizedPhone)}
            channel={optInChannel}
            submitting={optInChannel != null && consentBusy === optInChannel}
            serverError={optInError}
            onClose={() => {
              setOptInError("");
              setOptInChannel(null);
            }}
            onSubmit={handleRecordOptIn}
          />
        </>
      )}
    </div>
  );
}
