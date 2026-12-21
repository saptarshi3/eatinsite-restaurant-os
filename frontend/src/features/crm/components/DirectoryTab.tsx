import { FormEvent, useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Users } from "lucide-react";
import { EmptyState, Modal, SearchField } from "@/components/common/ui";
import { crmApi } from "../api";
import {
  CONSENT_CHANNEL_LABEL,
  CONSENT_CHANNELS,
  CONSENT_STATUS_META,
  CONSENT_STATUSES,
  displayCustomerName,
  formatDateTime,
  formatPaise,
  SEGMENT_META,
  type ConsentChannel,
  type ConsentStatus,
} from "../format";
import type { CrmCustomerPageDto } from "../types";
import {
  ErrorAlert,
  LoadingPanel,
  LoyaltyEnrolmentBadge,
  PhoneVerificationBadge,
  SegmentBadge,
} from "./CrmUi";

const PAGE_SIZE = 25;

export function DirectoryTab({
  initialSegment = "ALL",
  onSegmentChange,
}: {
  initialSegment?: string;
  onSegmentChange?: (segment: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [segment, setSegment] = useState(initialSegment);
  const [inactiveDays, setInactiveDays] = useState<string>("");
  const [consentChannel, setConsentChannel] = useState<ConsentChannel | "">("");
  const [consentStatus, setConsentStatus] = useState<ConsentStatus | "">("");
  const [offset, setOffset] = useState(0);
  const [page, setPage] = useState<CrmCustomerPageDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [phone, setPhone] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [anniversaryDate, setAnniversaryDate] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [createError, setCreateError] = useState("");

  useEffect(() => {
    setSegment(initialSegment);
    setOffset(0);
  }, [initialSegment]);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setOffset(0);
    }, 250);
    return () => clearTimeout(t);
  }, [search]);

  const parsedInactiveDays =
    inactiveDays.trim() !== "" && Number.parseInt(inactiveDays, 10) >= 1
      ? Number.parseInt(inactiveDays, 10)
      : undefined;

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await crmApi.customers({
        q: debouncedSearch,
        segment,
        inactiveDays: parsedInactiveDays,
        consentChannel,
        consentStatus,
        limit: PAGE_SIZE,
        offset,
      });
      setPage(res);
    } catch (e) {
      setError((e as Error).message || "Failed to load customers");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, segment, parsedInactiveDays, consentChannel, consentStatus, offset]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSegment = (next: string) => {
    setSegment(next);
    setOffset(0);
    onSegmentChange?.(next);
  };

  const resetCreateForm = () => {
    setPhone("");
    setFullName("");
    setEmail("");
    setDateOfBirth("");
    setAnniversaryDate("");
    setTagsText("");
    setNotes("");
    setCreateError("");
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) {
      setCreateError("Phone number is required (E.164 format, e.g. +919876543210).");
      return;
    }
    setSubmitting(true);
    setCreateError("");
    try {
      const tags = tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      await crmApi.createCustomer({
        phone: phone.trim(),
        fullName: fullName.trim() || null,
        email: email.trim() || null,
        dateOfBirth: dateOfBirth || null,
        anniversaryDate: anniversaryDate || null,
        tags,
        notes: notes.trim() || null,
      });
      setCreateOpen(false);
      resetCreateForm();
      setOffset(0);
      await load();
    } catch (err) {
      setCreateError((err as Error).message || "Could not create or identify customer");
    } finally {
      setSubmitting(false);
    }
  };

  const totalPages = page ? Math.max(1, Math.ceil(page.total / PAGE_SIZE)) : 1;
  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;

  return (
    <div className="space-y-4">
      <div className="card space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SearchField
            value={search}
            onChange={setSearch}
            placeholder="Search by phone, name, email, or tag…"
            className="w-full sm:max-w-md"
          />
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              resetCreateForm();
              setCreateOpen(true);
            }}
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            Identify / Add customer
          </button>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-[11px] font-medium text-ink-500">
            Segment
            <select
              className="input h-9 w-auto py-1 text-xs"
              value={segment}
              onChange={(e) => handleSegment(e.target.value)}
            >
              {Object.entries(SEGMENT_META).map(([code, meta]) => (
                <option key={code} value={code}>
                  {meta.label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-[11px] font-medium text-ink-500">
            Inactive after (days)
            <input
              type="number"
              min={1}
              max={3650}
              placeholder="Optional"
              className="input h-9 w-28 py-1 text-xs tabular-nums"
              value={inactiveDays}
              onChange={(e) => {
                setInactiveDays(e.target.value);
                setOffset(0);
              }}
            />
          </label>

          <label className="flex flex-col gap-1 text-[11px] font-medium text-ink-500">
            Consent channel
            <select
              className="input h-9 w-auto py-1 text-xs"
              value={consentChannel}
              onChange={(e) => {
                setConsentChannel(e.target.value as ConsentChannel | "");
                setOffset(0);
              }}
            >
              <option value="">Any channel</option>
              {CONSENT_CHANNELS.map((c) => (
                <option key={c} value={c}>
                  {CONSENT_CHANNEL_LABEL[c]}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-[11px] font-medium text-ink-500">
            Consent status
            <select
              className="input h-9 w-auto py-1 text-xs"
              value={consentStatus}
              onChange={(e) => {
                setConsentStatus(e.target.value as ConsentStatus | "");
                setOffset(0);
              }}
            >
              <option value="">Any status</option>
              {CONSENT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {CONSENT_STATUS_META[s].label}
                </option>
              ))}
            </select>
          </label>

          {(search || segment !== "ALL" || inactiveDays || consentChannel || consentStatus) && (
            <button
              type="button"
              className="btn-outline h-9 px-3 text-xs"
              onClick={() => {
                setSearch("");
                setDebouncedSearch("");
                handleSegment("ALL");
                setInactiveDays("");
                setConsentChannel("");
                setConsentStatus("");
                setOffset(0);
              }}
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {error && <ErrorAlert message={error} onRetry={() => void load()} />}
      {loading && !page && <LoadingPanel label="Loading customer directory…" />}

      {page && (
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-4 py-3 text-xs text-ink-500">
            <span className="tabular-nums">
              {page.total} {page.total === 1 ? "customer" : "customers"}
              {segment !== "ALL" ? ` in ${SEGMENT_META[segment]?.label ?? segment}` : ""}
            </span>
            {loading && <span role="status">Refreshing…</span>}
          </div>

          {page.items.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<Users className="h-5 w-5" strokeWidth={1.75} />}
                title="No customers found"
                note="No identifiable customer records matched your current filters."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line bg-cream-50 text-xs font-medium text-ink-500">
                  <tr>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Segments</th>
                    <th className="px-4 py-3 text-right">Visits</th>
                    <th className="px-4 py-3 text-right">Total spend</th>
                    <th className="px-4 py-3 text-right">AOV</th>
                    <th className="px-4 py-3 text-right">Points</th>
                    <th className="px-4 py-3">Consent</th>
                    <th className="px-4 py-3 text-right">Last visit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {page.items.map((c) => (
                    <tr key={c.id} className="hover:bg-cream-50/70">
                      <td className="px-4 py-3">
                        <Link
                          to={`/owner/customers/${encodeURIComponent(c.id)}`}
                          className="font-medium text-brand-700 hover:underline"
                        >
                          {displayCustomerName(c.fullName, c.normalizedPhone)}
                        </Link>
                        <div className="text-xs text-ink-500">
                          {c.normalizedPhone}
                          {c.email ? ` · ${c.email}` : ""}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1">
                          <PhoneVerificationBadge
                            verified={Boolean(c.phoneVerified)}
                            method={c.phoneVerificationMethod}
                          />
                          <LoyaltyEnrolmentBadge enrolled={Boolean(c.loyaltyEnrolled)} />
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {c.segments.length === 0 ? (
                            <span className="text-xs text-ink-400">—</span>
                          ) : (
                            c.segments.slice(0, 3).map((s) => <SegmentBadge key={s} code={s} />)
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-ink-700">{c.visits}</td>
                      <td className="px-4 py-3 text-right font-medium tabular-nums text-ink-900">
                        {formatPaise(c.totalSpendPaise)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-ink-700">
                        {formatPaise(c.averageOrderValuePaise)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-ink-900">
                        {c.pointsBalance}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {(() => {
                            const optedIn = CONSENT_CHANNELS.filter(
                              (ch) => c.consents?.[ch] === "OPTED_IN"
                            );
                            if (optedIn.length === 0) {
                              return <span className="text-xs text-ink-400">None opted in</span>;
                            }
                            return optedIn.map((ch) => (
                              <span
                                key={ch}
                                className="rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700"
                              >
                                {CONSENT_CHANNEL_LABEL[ch]}
                              </span>
                            ));
                          })()}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right text-xs text-ink-500">
                        {formatDateTime(c.lastVisitAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-line px-4 py-3 text-xs text-ink-500">
            <span className="tabular-nums">
              Page {currentPage} of {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                className="btn-outline h-8 px-3 text-xs"
                disabled={offset === 0 || loading}
                onClick={() => setOffset((prev) => Math.max(0, prev - PAGE_SIZE))}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn-outline h-8 px-3 text-xs"
                disabled={offset + PAGE_SIZE >= page.total || loading}
                onClick={() => setOffset((prev) => prev + PAGE_SIZE)}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Identify or add customer"
        wide
      >
        <form onSubmit={(e) => void handleCreate(e)} className="space-y-4">
          <p className="text-xs text-ink-500">
            Customer identity is tenant-scoped by phone number, optionally linked to loyalty.
            Creating a customer does not automatically enrol them in the loyalty program or mark
            their phone as verified.
          </p>

          {createError && <ErrorAlert message={createError} />}

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs font-medium text-ink-700">
              Phone number (E.164) *
              <input
                required
                className="input"
                placeholder="+919876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-ink-700">
              Full name
              <input
                className="input"
                placeholder="Customer name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-ink-700">
              Email
              <input
                type="email"
                className="input"
                placeholder="guest@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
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
              Date of birth
              <input
                type="date"
                className="input"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-ink-700">
              Anniversary date
              <input
                type="date"
                className="input"
                value={anniversaryDate}
                onChange={(e) => setAnniversaryDate(e.target.value)}
              />
            </label>
          </div>

          <label className="flex flex-col gap-1 text-xs font-medium text-ink-700">
            Notes
            <textarea
              className="input min-h-[80px] resize-y"
              placeholder="Preferences, seating notes, allergies…"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              className="btn-outline"
              onClick={() => setCreateOpen(false)}
              disabled={submitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? "Saving…" : "Save customer"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
