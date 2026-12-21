import { FormEvent, useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import { SectionCard } from "@/components/common/ui";
import { crmApi } from "../api";
import { displayCustomerName, formatPaise, parsePositiveIntStrict } from "../format";
import type { CrmCustomerSummaryDto, ExpiryMode, LoyaltyPolicyDto } from "../types";
import { ErrorAlert, LoadingPanel } from "./CrmUi";

export function LoyaltyTab() {
  const [policy, setPolicy] = useState<LoyaltyPolicyDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState("");

  // Editable form fields
  const [enabled, setEnabled] = useState(false);
  const [earnSpendPaise, setEarnSpendPaise] = useState("");
  const [earnPoints, setEarnPoints] = useState("");
  const [redeemPoints, setRedeemPoints] = useState("");
  const [redeemValuePaise, setRedeemValuePaise] = useState("");
  const [expiryMode, setExpiryMode] = useState<ExpiryMode>("UNCONFIGURED");
  const [expiryDays, setExpiryDays] = useState("");

  // Quick customer lookup for point adjustments
  const [lookupQuery, setLookupQuery] = useState("");
  const [lookupResults, setLookupResults] = useState<CrmCustomerSummaryDto[] | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState("");

  const applyPolicy = (p: LoyaltyPolicyDto) => {
    setPolicy(p);
    setEnabled(p.enabled);
    setEarnSpendPaise(p.earnSpendPaise != null ? String(p.earnSpendPaise) : "");
    setEarnPoints(p.earnPoints != null ? String(p.earnPoints) : "");
    setRedeemPoints(p.redeemPoints != null ? String(p.redeemPoints) : "");
    setRedeemValuePaise(p.redeemValuePaise != null ? String(p.redeemValuePaise) : "");
    setExpiryMode(p.expiryMode);
    setExpiryDays(p.expiryDays != null ? String(p.expiryDays) : "");
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const p = await crmApi.getLoyaltyPolicy();
      applyPolicy(p);
    } catch (e) {
      setError((e as Error).message || "Failed to load loyalty policy");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSaveSuccess("");

    const parsedEarnSpend = parsePositiveIntStrict(earnSpendPaise);
    if (!parsedEarnSpend.ok) {
      setError(`Earn spend threshold (paise): ${parsedEarnSpend.error}`);
      return;
    }
    const parsedEarnPoints = parsePositiveIntStrict(earnPoints);
    if (!parsedEarnPoints.ok) {
      setError(`Points earned per threshold: ${parsedEarnPoints.error}`);
      return;
    }
    const parsedRedeemPoints = parsePositiveIntStrict(redeemPoints);
    if (!parsedRedeemPoints.ok) {
      setError(`Points required to redeem: ${parsedRedeemPoints.error}`);
      return;
    }
    const parsedRedeemValue = parsePositiveIntStrict(redeemValuePaise);
    if (!parsedRedeemValue.ok) {
      setError(`Redemption value (paise): ${parsedRedeemValue.error}`);
      return;
    }
    const parsedExpiryDays =
      expiryMode === "DAYS" ? parsePositiveIntStrict(expiryDays) : ({ ok: true, value: null } as const);
    if (!parsedExpiryDays.ok) {
      setError(`Expiry days: ${parsedExpiryDays.error}`);
      return;
    }
    if (expiryMode === "DAYS" && parsedExpiryDays.value == null) {
      setError("Expiry days is required when expiry mode is set to Expire after N days.");
      return;
    }

    setSaving(true);
    try {
      const payload: LoyaltyPolicyDto = {
        enabled,
        earnSpendPaise: parsedEarnSpend.value,
        earnPoints: parsedEarnPoints.value,
        redeemPoints: parsedRedeemPoints.value,
        redeemValuePaise: parsedRedeemValue.value,
        expiryMode,
        expiryDays: expiryMode === "DAYS" ? parsedExpiryDays.value : null,
      };
      const updated = await crmApi.updateLoyaltyPolicy(payload);
      applyPolicy(updated);
      setSaveSuccess("Loyalty policy updated.");
    } catch (err) {
      setError((err as Error).message || "Could not update loyalty policy");
    } finally {
      setSaving(false);
    }
  };

  const handleLookup = async (e: FormEvent) => {
    e.preventDefault();
    if (!lookupQuery.trim()) return;
    setLookupLoading(true);
    setLookupError("");
    try {
      const res = await crmApi.customers({ q: lookupQuery.trim(), limit: 10, offset: 0 });
      setLookupResults(res.items);
    } catch (err) {
      setLookupError((err as Error).message || "Customer lookup failed");
    } finally {
      setLookupLoading(false);
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <SectionCard
        title="Loyalty program policy"
        subtitle="Backed directly by /api/admin/loyalty/policy. All ratios use exact integer paise and points."
        className="lg:col-span-2"
      >
        {error && <ErrorAlert message={error} onRetry={() => void load()} className="mb-4" />}
        {saveSuccess && (
          <div
            role="status"
            className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800"
          >
            {saveSuccess}
          </div>
        )}
        {loading && !policy ? (
          <LoadingPanel label="Loading loyalty policy…" />
        ) : (
          <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
            <label className="flex items-center gap-3 rounded-lg border border-line bg-cream-50 px-3.5 py-2.5 text-sm font-medium text-ink-900">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="h-4 w-4 rounded border-line text-brand-600"
              />
              Enable loyalty program for this restaurant
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-xs font-medium text-ink-700">
                Earn spend threshold (paise)
                <input
                  type="number"
                  min={1}
                  className="input tabular-nums"
                  placeholder="e.g. 10000 for ₹100"
                  value={earnSpendPaise}
                  onChange={(e) => setEarnSpendPaise(e.target.value)}
                />
                <span className="text-[11px] font-normal text-ink-500">
                  Preview:{" "}
                  {(() => {
                    const p = parsePositiveIntStrict(earnSpendPaise);
                    return p.ok ? formatPaise(p.value) : "Invalid";
                  })()}
                </span>
              </label>

              <label className="flex flex-col gap-1 text-xs font-medium text-ink-700">
                Points earned per threshold
                <input
                  type="number"
                  min={1}
                  className="input tabular-nums"
                  placeholder="e.g. 1"
                  value={earnPoints}
                  onChange={(e) => setEarnPoints(e.target.value)}
                />
              </label>

              <label className="flex flex-col gap-1 text-xs font-medium text-ink-700">
                Points required to redeem
                <input
                  type="number"
                  min={1}
                  className="input tabular-nums"
                  placeholder="e.g. 100"
                  value={redeemPoints}
                  onChange={(e) => setRedeemPoints(e.target.value)}
                />
              </label>

              <label className="flex flex-col gap-1 text-xs font-medium text-ink-700">
                Redemption value (paise)
                <input
                  type="number"
                  min={1}
                  className="input tabular-nums"
                  placeholder="e.g. 5000 for ₹50"
                  value={redeemValuePaise}
                  onChange={(e) => setRedeemValuePaise(e.target.value)}
                />
                <span className="text-[11px] font-normal text-ink-500">
                  Preview:{" "}
                  {(() => {
                    const p = parsePositiveIntStrict(redeemValuePaise);
                    return p.ok ? formatPaise(p.value) : "Invalid";
                  })()}
                </span>
              </label>

              <label className="flex flex-col gap-1 text-xs font-medium text-ink-700">
                Points expiry mode
                <select
                  className="input"
                  value={expiryMode}
                  onChange={(e) => setExpiryMode(e.target.value as ExpiryMode)}
                >
                  <option value="UNCONFIGURED">Unconfigured</option>
                  <option value="NEVER">Never expire</option>
                  <option value="DAYS">Expire after N days</option>
                </select>
              </label>

              {expiryMode === "DAYS" && (
                <label className="flex flex-col gap-1 text-xs font-medium text-ink-700">
                  Expiry days
                  <input
                    type="number"
                    min={1}
                    className="input tabular-nums"
                    placeholder="e.g. 365"
                    value={expiryDays}
                    onChange={(e) => setExpiryDays(e.target.value)}
                  />
                </label>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-line pt-4">
              <button
                type="button"
                className="btn-outline"
                disabled={saving}
                onClick={() => policy && applyPolicy(policy)}
              >
                Reset
              </button>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? "Saving…" : "Save policy"}
              </button>
            </div>
          </form>
        )}
      </SectionCard>

      <SectionCard
        title="Quick point adjustment"
        subtitle="Look up a customer to open their 360° profile and adjust points or inspect loyalty transactions."
      >
        <form onSubmit={(e) => void handleLookup(e)} className="flex gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
              strokeWidth={1.75}
            />
            <input
              className="input pl-9 text-xs"
              placeholder="Phone or name…"
              value={lookupQuery}
              onChange={(e) => setLookupQuery(e.target.value)}
              aria-label="Lookup customer"
            />
          </div>
          <button type="submit" className="btn-outline px-3 text-xs" disabled={lookupLoading}>
            {lookupLoading ? "…" : "Find"}
          </button>
        </form>

        {lookupError && <ErrorAlert message={lookupError} className="mt-3" />}

        {lookupResults && (
          <div className="mt-3 divide-y divide-line rounded-lg border border-line">
            {lookupResults.length === 0 ? (
              <p className="p-3 text-xs text-ink-500">No matching customers found.</p>
            ) : (
              lookupResults.map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-2 p-3 text-xs">
                  <div className="min-w-0">
                    <div className="truncate font-medium text-ink-900">
                      {displayCustomerName(c.fullName, c.normalizedPhone)}
                    </div>
                    <div className="text-ink-500 tabular-nums">
                      {c.normalizedPhone} · {c.pointsBalance} pts
                    </div>
                  </div>
                  <Link
                    to={`/owner/customers/${encodeURIComponent(c.id)}`}
                    className="btn-outline h-7 shrink-0 px-2.5 text-[11px]"
                  >
                    Manage
                  </Link>
                </div>
              ))
            )}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
