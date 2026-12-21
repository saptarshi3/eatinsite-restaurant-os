import { useCallback, useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { EmptyState } from "@/components/common/ui";
import { crmApi } from "../api";
import { formatPaise } from "../format";
import type { CrmSegmentsResponseDto } from "../types";
import { ErrorAlert, LoadingPanel, SegmentBadge } from "./CrmUi";

export function SegmentsTab({
  onSelectSegment,
}: {
  onSelectSegment: (segmentKey: string) => void;
}) {
  const [inactiveDays, setInactiveDays] = useState(30);
  const [vipSpendRupees, setVipSpendRupees] = useState("5000");
  const [frequentVisits, setFrequentVisits] = useState(3);
  const [data, setData] = useState<CrmSegmentsResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const vipValidation = (() => {
    const trimmed = vipSpendRupees.trim();
    if (!trimmed || !/^\d+$/.test(trimmed)) {
      return { ok: false as const, error: "Enter a positive whole-rupee amount for VIP spend." };
    }
    const rupees = Number(trimmed);
    const paise = rupees * 100;
    if (!Number.isSafeInteger(rupees) || rupees < 1 || !Number.isSafeInteger(paise)) {
      return { ok: false as const, error: "VIP spend amount is out of supported range." };
    }
    return { ok: true as const, value: paise };
  })();

  const load = useCallback(async () => {
    if (!vipValidation.ok) {
      setError(vipValidation.error);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await crmApi.segments({
        inactiveDays,
        vipSpendPaise: vipValidation.value,
        frequentVisits,
      });
      setData(res);
    } catch (e) {
      setError((e as Error).message || "Failed to load customer segments");
    } finally {
      setLoading(false);
    }
  }, [inactiveDays, vipValidation.ok, vipValidation.ok ? vipValidation.value : 0, frequentVisits]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-end justify-between gap-3 p-4">
        <div>
          <h2 className="text-sm font-semibold text-ink-900">Server-computed segments</h2>
          <p className="text-xs text-ink-500">
            Click any segment card to filter the Directory to those exact customers.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-[11px] font-medium text-ink-500">
            Inactive after (days)
            <input
              type="number"
              min={1}
              max={3650}
              className="input h-9 w-24 py-1 text-xs tabular-nums"
              value={inactiveDays}
              onChange={(e) => {
                const v = Number.parseInt(e.target.value, 10);
                if (Number.isFinite(v) && v >= 1) setInactiveDays(Math.min(3650, v));
              }}
            />
          </label>
          <label className="flex flex-col gap-1 text-[11px] font-medium text-ink-500">
            VIP spend (INR)
            <input
              type="number"
              min={1}
              className="input h-9 w-28 py-1 text-xs tabular-nums"
              value={vipSpendRupees}
              onChange={(e) => setVipSpendRupees(e.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 text-[11px] font-medium text-ink-500">
            Repeat / frequent visits
            <input
              type="number"
              min={1}
              max={1000}
              className="input h-9 w-24 py-1 text-xs tabular-nums"
              value={frequentVisits}
              onChange={(e) => {
                const v = Number.parseInt(e.target.value, 10);
                if (Number.isFinite(v) && v >= 1) setFrequentVisits(Math.min(1000, v));
              }}
            />
          </label>
        </div>
      </div>

      {error && <ErrorAlert message={error} onRetry={() => void load()} />}
      {loading && !data && <LoadingPanel label="Computing segments…" />}

      {data && data.segments.length === 0 && (
        <EmptyState title="No segments returned" note="Check server configuration and retry." />
      )}

      {data && data.segments.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {data.segments.map((seg) => (
            <button
              key={seg.key}
              type="button"
              onClick={() => onSelectSegment(seg.key)}
              className="card group flex flex-col justify-between p-4 text-left transition-colors hover:border-brand-300 hover:bg-brand-50/30"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <SegmentBadge code={seg.key} />
                  <ArrowRight
                    className="h-4 w-4 text-ink-300 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600"
                    strokeWidth={1.75}
                  />
                </div>
                <div className="mt-3 text-2xl font-semibold leading-none tracking-[-0.02em] text-ink-900 tabular-nums">
                  {seg.customerCount}
                </div>
                <div className="mt-1 text-xs font-medium text-ink-700">{seg.label}</div>
                <p className="mt-1 text-xs text-ink-500">{seg.description}</p>
              </div>
              <div className="mt-4 border-t border-line pt-2.5 text-xs text-ink-600 tabular-nums">
                Attributed spend:{" "}
                <span className="font-semibold text-ink-900">
                  {formatPaise(seg.totalSpendPaise)}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
