import { useState } from "react";
import { api, useAuth, type Schema } from "@/api/client";
import { runLive } from "@/store/useProductStore";
import { displayPaymentMethod } from "@/utils/operationalMetrics";
import { get, send, money } from "./api";
import { paise } from "./money";

interface RefundRecord {
  id: string;
  payment_id: string;
  bill_id?: string;
  method?: string;
  amount_paise: number;
  reason: string;
  status: string;
  requested_by_name?: string | null;
  created_at?: string | null;
  settled_at?: string | null;
}

const keys = new Map<string, string>();

export function RefundPanel({ billId }: { billId: string }) {
  const role = useAuth((s) => s.user?.role);
  const [payments, setPayments] = useState<Schema<"BillingPayment">[]>([]);
  const [rows, setRows] = useState<RefundRecord[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [localError, setLocalError] = useState("");

  if (!["OWNER", "MANAGER"].includes(role ?? "")) return null;

  const load = async () => {
    setLocalError("");
    const [p, r] = await Promise.all([
      api.payments(billId),
      get<RefundRecord[]>("/api/admin/refunds"),
    ]);
    setPayments(p);
    setRows(r);
    setLoaded(true);
  };

  const billRefunds = rows.filter((r) => payments.some((p) => p.id === r.payment_id));

  const remainingRefundable = (p: Schema<"BillingPayment">) => {
    const captured = p.amountPaise ?? 0;
    const reserved = rows
      .filter((r) => r.payment_id === p.id && r.status !== "FAILED")
      .reduce((sum, r) => sum + Number(r.amount_paise ?? 0), 0);
    return Math.max(0, captured - reserved);
  };

  const submitRefund = (p: Schema<"BillingPayment">) => {
    setLocalError("");
    let value: number;
    try {
      value = paise(amount);
    } catch {
      setLocalError("Enter a valid positive refund amount (up to 2 decimal places).");
      return;
    }
    const max = remainingRefundable(p);
    if (value <= 0 || value > max) {
      setLocalError(`Refund must be between ₹0.01 and ${money(max)}.`);
      return;
    }
    if (!reason.trim()) {
      setLocalError("A written refund reason is required.");
      return;
    }
    void runLive(async () => {
      const trimmedReason = reason.trim();
      const signature = `${p.id}:${value}:${trimmedReason}`;
      const key = keys.get(signature) ?? crypto.randomUUID();
      keys.set(signature, key);
      await send(
        `/api/admin/payments/${p.id}/refund`,
        { amountPaise: value, reason: trimmedReason },
        undefined,
        "POST",
        key
      );
      keys.delete(signature);
      setAmount("");
      setReason("");
      await load();
    });
  };

  return (
    <details className="card mt-4 p-4">
      <summary className="cursor-pointer font-bold">
        Refunds &amp; reversal history
      </summary>
      <p className="mt-2 text-xs text-ink-500">
        Refunds preserve the original payment and issued invoice. Counter refunds
        (Cash / Card / UPI) settle immediately; online gateway refunds track
        provider confirmation and settlement timestamp.
      </p>
      <button
        type="button"
        className="btn-outline mt-3"
        onClick={() => void runLive(load)}
      >
        {loaded ? "Refresh refundable payments" : "Load refundable payments"}
      </button>

      {localError && (
        <p role="alert" className="mt-2 text-xs font-medium text-coral-700">
          {localError}
        </p>
      )}

      {loaded && (
        <>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <input
              className="input"
              aria-label="Refund amount INR"
              inputMode="decimal"
              placeholder="Refund amount (₹)"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <input
              className="input"
              aria-label="Refund reason"
              placeholder="Written reason (required)"
              required
              maxLength={300}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>

          <div className="mt-3 space-y-2">
            {payments
              .filter(
                (p) =>
                  ["SUCCEEDED", "REFUNDED"].includes(p.status ?? "") ||
                  (p as typeof p & { capturedUnallocated?: boolean })
                    .capturedUnallocated
              )
              .map((p) => {
                const max = remainingRefundable(p);
                return (
                  <div
                    key={p.id}
                    className="rounded-xl border border-line bg-slate-50/70 p-3 text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-ink-900">
                        {displayPaymentMethod(p.method)} · Captured{" "}
                        {money(p.amountPaise ?? 0)}
                      </span>
                      <span className="text-xs text-ink-600">
                        Refundable: <strong>{money(max)}</strong>
                      </span>
                    </div>
                    {max > 0 ? (
                      <button
                        type="button"
                        className="btn-outline mt-2 w-full"
                        disabled={!reason.trim()}
                        onClick={() => submitRefund(p)}
                      >
                        Issue refund from {displayPaymentMethod(p.method)} payment
                      </button>
                    ) : (
                      <p className="mt-1 text-xs text-ink-500">
                        Fully refunded — no remaining refundable balance.
                      </p>
                    )}
                  </div>
                );
              })}
          </div>

          {billRefunds.length > 0 && (
            <div className="mt-4 border-t border-line pt-3">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-ink-500">
                Refund history
              </h4>
              <div className="mt-2 space-y-2">
                {billRefunds.map((r) => (
                  <div
                    key={String(r.id)}
                    className="rounded-lg border border-line bg-white p-2.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-ink-900">
                        {r.status} · {money(Number(r.amount_paise ?? 0))}
                        {r.method ? ` · ${displayPaymentMethod(r.method)}` : ""}
                      </span>
                      <span className="text-ink-500">
                        {r.settled_at
                          ? `Settled ${new Date(r.settled_at).toLocaleString("en-IN")}`
                          : r.status === "FAILED"
                          ? "Not settled (failed)"
                          : "Settlement pending"}
                      </span>
                    </div>
                    <p className="mt-1 text-ink-700">{r.reason}</p>
                    <p className="mt-0.5 text-[11px] text-ink-400">
                      {r.requested_by_name ? `By ${r.requested_by_name} · ` : ""}
                      {r.created_at
                        ? `Created ${new Date(r.created_at).toLocaleString("en-IN")}`
                        : ""}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </details>
  );
}
