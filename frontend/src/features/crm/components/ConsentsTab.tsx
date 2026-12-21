import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { EmptyState } from "@/components/common/ui";
import { crmApi } from "../api";
import {
  CONSENT_CHANNEL_LABEL,
  CONSENT_CHANNELS,
  CONSENT_STATUS_META,
  CONSENT_STATUSES,
  displayCustomerName,
  formatDateTime,
  type ConsentChannel,
  type ConsentStatus,
} from "../format";
import type {
  ConsentListItemDto,
  CrmConsentsResponseDto,
  UpdateConsentRequest,
} from "../types";
import { ConsentBadge, ConsentOptInModal, ErrorAlert, LoadingPanel } from "./CrmUi";

const PAGE_SIZE = 25;

export function ConsentsTab() {
  const [channel, setChannel] = useState<ConsentChannel | "">("");
  const [status, setStatus] = useState<ConsentStatus | "">("");
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState<CrmConsentsResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [optInTarget, setOptInTarget] = useState<ConsentListItemDto | null>(null);
  const [optInError, setOptInError] = useState("");
  const [updatingKey, setUpdatingKey] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await crmApi.consents({
        channel,
        status,
        limit: PAGE_SIZE,
        offset,
      });
      setData(res);
    } catch (e) {
      setError((e as Error).message || "Failed to load marketing consents");
    } finally {
      setLoading(false);
    }
  }, [channel, status, offset]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleRecordOptIn = async (payload: UpdateConsentRequest) => {
    if (!optInTarget) return;
    const key = `${optInTarget.customerId}-${optInTarget.channel}`;
    setUpdatingKey(key);
    setOptInError("");
    try {
      await crmApi.updateConsent(optInTarget.customerId, optInTarget.channel, payload);
      setOptInTarget(null);
      await load();
    } catch (e) {
      setOptInError((e as Error).message || "Failed to record opt-in consent");
    } finally {
      setUpdatingKey(null);
    }
  };

  const handleImmediateOptOut = async (item: ConsentListItemDto) => {
    const key = `${item.customerId}-${item.channel}`;
    setUpdatingKey(key);
    setError("");
    try {
      await crmApi.updateConsent(item.customerId, item.channel, {
        status: "OPTED_OUT",
        source: "ADMIN_WITHDRAWAL",
      });
      await load();
    } catch (e) {
      setError((e as Error).message || "Failed to opt out customer");
    } finally {
      setUpdatingKey(null);
    }
  };

  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;
  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} onRetry={() => void load()} />}
      {loading && !data && <LoadingPanel label="Loading marketing consent overview…" />}

      {data && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {data.summary.map((s) => (
              <div key={s.channel} className="card p-4">
                <div className="text-xs font-medium text-ink-500">
                  {CONSENT_CHANNEL_LABEL[s.channel] ?? s.channel}
                </div>
                <div className="mt-1.5 text-2xl font-semibold leading-none text-emerald-700 tabular-nums">
                  {s.optedIn}
                </div>
                <div className="mt-1 text-[11px] text-ink-500">Opted in</div>
                <div className="mt-3 flex items-center justify-between border-t border-line pt-2 text-[11px] text-ink-500 tabular-nums">
                  <span>Opted out: {s.optedOut}</span>
                  <span>Unset: {s.unset}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="card flex flex-wrap items-end gap-3 p-4">
            <label className="flex flex-col gap-1 text-[11px] font-medium text-ink-500">
              Channel
              <select
                className="input h-9 w-auto py-1 text-xs"
                value={channel}
                onChange={(e) => {
                  setChannel(e.target.value as ConsentChannel | "");
                  setOffset(0);
                }}
              >
                <option value="">All channels</option>
                {CONSENT_CHANNELS.map((c) => (
                  <option key={c} value={c}>
                    {CONSENT_CHANNEL_LABEL[c]}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-[11px] font-medium text-ink-500">
              Status
              <select
                className="input h-9 w-auto py-1 text-xs"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value as ConsentStatus | "");
                  setOffset(0);
                }}
              >
                <option value="">All statuses</option>
                {CONSENT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {CONSENT_STATUS_META[st].label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="card overflow-hidden">
            {data.items.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="No consent records matched"
                  note="Adjust the channel or status filter and try again."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-line bg-cream-50 text-xs font-medium text-ink-500">
                    <tr>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Channel</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Source & purpose</th>
                      <th className="px-4 py-3">Evidence</th>
                      <th className="px-4 py-3">Captured / actor</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.items.map((item) => {
                      const rowKey = `${item.customerId}-${item.channel}`;
                      const busy = updatingKey === rowKey;
                      const evidence = [item.evidenceRef, item.evidenceDescription]
                        .filter(Boolean)
                        .join(" · ");
                      return (
                        <tr key={rowKey} className="hover:bg-cream-50/70">
                          <td className="px-4 py-3">
                            <Link
                              to={`/owner/customers/${encodeURIComponent(item.customerId)}`}
                              className="font-medium text-brand-700 hover:underline"
                            >
                              {displayCustomerName(item.fullName, item.normalizedPhone)}
                            </Link>
                            <div className="text-xs text-ink-500">{item.normalizedPhone}</div>
                          </td>
                          <td className="px-4 py-3 text-xs font-medium text-ink-700">
                            {CONSENT_CHANNEL_LABEL[item.channel] ?? item.channel}
                          </td>
                          <td className="px-4 py-3">
                            <ConsentBadge status={item.status} />
                          </td>
                          <td className="px-4 py-3 text-xs text-ink-600">
                            <div>{item.source ?? "—"}</div>
                            {item.purpose && (
                              <div className="text-[11px] text-ink-500">{item.purpose}</div>
                            )}
                          </td>
                          <td className="max-w-[240px] px-4 py-3 text-xs text-ink-600">
                            <div className="truncate" title={evidence || undefined}>
                              {evidence || "—"}
                            </div>
                            {item.initiationMode && (
                              <div className="text-[11px] text-ink-500">{item.initiationMode}</div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-xs text-ink-500">
                            <div>{formatDateTime(item.capturedAt ?? item.updatedAt)}</div>
                            {item.capturedBy && (
                              <div className="text-[11px] text-ink-400">
                                Actor: {item.capturedBy}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex gap-1.5">
                              {item.status !== "OPTED_IN" && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  className="btn-outline h-8 px-3 text-xs"
                                  onClick={() => {
                                    setOptInError("");
                                    setOptInTarget(item);
                                  }}
                                >
                                  Record Opt-In
                                </button>
                              )}
                              {item.status !== "OPTED_OUT" && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  className="btn-outline h-8 px-3 text-xs"
                                  onClick={() => void handleImmediateOptOut(item)}
                                >
                                  {busy ? "Saving…" : "Opt out"}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex items-center justify-between border-t border-line px-4 py-3 text-xs text-ink-500">
              <span className="tabular-nums">
                Page {currentPage} of {totalPages} · {data.total} rows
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
                  disabled={offset + PAGE_SIZE >= data.total || loading}
                  onClick={() => setOffset((prev) => prev + PAGE_SIZE)}
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      <ConsentOptInModal
        open={optInTarget != null}
        customerLabel={
          optInTarget
            ? displayCustomerName(optInTarget.fullName, optInTarget.normalizedPhone)
            : ""
        }
        channel={optInTarget?.channel ?? null}
        submitting={
          optInTarget != null &&
          updatingKey === `${optInTarget.customerId}-${optInTarget.channel}`
        }
        serverError={optInError}
        onClose={() => {
          setOptInError("");
          setOptInTarget(null);
        }}
        onSubmit={handleRecordOptIn}
      />
    </div>
  );
}
