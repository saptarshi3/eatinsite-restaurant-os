import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CreditCard,
  Loader2,
  Lock,
  ShieldCheck,
  Smartphone,
  Wallet,
} from "lucide-react";
import type { QrSession, SandboxMethod } from "../types";
import { METHOD_LABEL } from "../types";
import { qrPath } from "../lib/session";
import { money, summarizeBill } from "../lib/pricing";
import { useQrData } from "../lib/useQrData";
import { useQrStore } from "../state/qrStore";
import {
  DemoNote,
  EmptyState,
  Notice,
  QButton,
  Sheet,
  buttonClass,
} from "../components/ui";

const METHODS: {
  id: SandboxMethod;
  title: string;
  body: string;
  icon: typeof Smartphone;
  tag?: string;
}[] = [
  {
    id: "UPI",
    title: "UPI",
    body: "Open the hosted payment provider in a sandbox. No UPI ID or credentials are collected.",
    icon: Smartphone,
    tag: "Demo path",
  },
  {
    id: "CARD_COUNTER",
    title: "Card at the table",
    body: "Ask the floor team to bring the card machine. No card details are entered in this build.",
    icon: CreditCard,
  },
  {
    id: "CASH_COUNTER",
    title: "Cash at the table",
    body: "Tell the floor team you'd like to pay in cash. The bill stays open until payment is recorded.",
    icon: Wallet,
  },
];

export default function PaymentPage() {
  const session = useOutletContext<QrSession>();
  const navigate = useNavigate();
  const { pendingBill, latestPaidBill, bills, createServiceRequest } =
    useQrData(session);
  const bill = pendingBill ?? latestPaidBill ?? bills[0];
  const payments = useQrStore((s) => s.payments);
  const startPayment = useQrStore((s) => s.startPayment);
  const advancePayment = useQrStore((s) => s.advancePayment);
  const succeedPayment = useQrStore((s) => s.succeedPayment);
  const failPayment = useQrStore((s) => s.failPayment);
  const notify = useQrStore((s) => s.notify);

  const [method, setMethod] = useState<SandboxMethod>("UPI");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [declineNext, setDeclineNext] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const declineRef = useRef(false);

  const payment = activeId ? payments[activeId] : undefined;
  const summary = bill ? summarizeBill(bill) : null;

  // Resume an in-flight sandbox payment if the page was reloaded.
  useEffect(() => {
    if (activeId || !bill) return;
    const pending = Object.values(payments).find(
      (p) => p.billId === bill.id && (p.status === "pending" || p.status === "verifying")
    );
    if (pending) setActiveId(pending.id);
  }, [activeId, bill, payments]);

  // Drive the sandbox provider state machine. Real verification lives server-side.
  useEffect(() => {
    if (!activeId) return;
    const record = payments[activeId];
    if (!record) return;
    if (record.status === "pending") {
      const timer = window.setTimeout(() => advancePayment(activeId), 850);
      return () => window.clearTimeout(timer);
    }
    if (record.status === "verifying") {
      const timer = window.setTimeout(() => {
        if (declineRef.current) {
          failPayment(activeId, "Declined by the sandbox provider. No money moved.");
        } else {
          succeedPayment(activeId);
        }
      }, 1500);
      return () => window.clearTimeout(timer);
    }
    if (record.status === "succeeded" || record.status === "failed") {
      navigate(qrPath(session, `pay/result/${activeId}`), { replace: true });
    }
  }, [activeId, payments, advancePayment, failPayment, succeedPayment, navigate, session]);

  if (!bill) {
    return (
      <div className="mx-auto max-w-[900px] px-4 py-14 sm:px-6">
        <EmptyState
          icon={<ShieldCheck className="h-6 w-6" />}
          title="No bill to settle"
          body="A bill needs to be open before payment. Add a dish, then ask for the bill from the menu or tracking screen."
          action={
            <Link to={qrPath(session, "bill")} className={buttonClass("primary")}>
              Go to the bill
            </Link>
          }
        />
      </div>
    );
  }

  if (bill.status === "PAID") {
    return (
      <div className="mx-auto max-w-[900px] px-4 py-14 sm:px-6">
        <EmptyState
          icon={<Check className="h-6 w-6" />}
          title="This bill is already settled"
          body="There is nothing left to pay. You can view the receipt for the payment reference."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Link to={qrPath(session, "bill")} className={buttonClass("primary")}>
                View receipt
              </Link>
              <Link to={qrPath(session)} className={buttonClass("outline")}>
                Back to the table
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  const beginSandbox = () => {
    if (!bill) return;
    declineRef.current = declineNext;
    const record = startPayment({
      billId: bill.id,
      tableId: session.tableToken,
      amount: summary!.total,
      method: method === "UPI" ? "UPI" : method,
    });
    setActiveId(record.id);
    setSheetOpen(false);
    setDeclineNext(false);
  };

  const notifyCounter = (nextMethod: SandboxMethod) => {
    if (session.demo) {
      notify("Demo mode — counter payment request simulated locally.", "default");
      navigate(qrPath(session, "bill"));
      return;
    }
    createServiceRequest(
      "BILL",
      nextMethod === "CASH_COUNTER"
        ? "Guest would like to pay the bill in cash"
        : "Guest would like to pay the bill by card at the table"
    );
    notify(
      nextMethod === "CASH_COUNTER"
        ? "The floor team has been asked to collect cash."
        : "The floor team has been asked to bring the card machine.",
      "success"
    );
  };

  const processing = payment && (payment.status === "pending" || payment.status === "verifying");

  return (
    <div className="mx-auto max-w-[1080px] px-4 pb-16 pt-6 sm:px-6 lg:px-8 lg:pt-9">
      <Link
        to={qrPath(session, "bill")}
        className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.14em] text-qt-muted transition hover:text-qt-accent"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to the bill
      </Link>

      <div className="mt-5">
        <div className="flex flex-wrap items-center gap-3">
          <span className="qt-eyebrow qt-eyebrow-accent">Payment</span>
          <span className="inline-flex items-center gap-1.5 border border-qt-accent/40 bg-qt-accent/[0.08] px-2 py-1 text-[8.5px] font-bold uppercase tracking-[0.14em] text-qt-ink">
            <Lock className="h-2.5 w-2.5" />
            Sandbox
          </span>
        </div>
        <h1 className="qt-display mt-3 text-[44px] leading-[0.95] text-qt-ink sm:text-[56px]">
          Settle the <span className="qt-italic text-qt-accent">bill.</span>
        </h1>
        <p className="mt-3 max-w-lg text-[12.5px] leading-relaxed text-qt-muted">
          This build uses a clearly labelled payment sandbox. No card or UPI credentials are collected,
          and no money moves. A production build would hand off to the restaurant's verified provider.
        </p>
      </div>

      <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="grid gap-4">
          {processing ? (
            <div className="border border-qt-line bg-qt-surface p-6 sm:p-8" aria-live="polite">
              <div className="flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-qt-accent/40 bg-qt-accent/[0.08] text-qt-accent">
                  <Loader2 className="h-5 w-5 animate-spin" />
                </span>
                <div>
                  <div className="text-[9px] font-bold uppercase tracking-[0.16em] text-qt-muted">
                    Hosted provider · sandbox
                  </div>
                  <div className="qt-display mt-1 text-[30px] leading-none text-qt-ink">
                    {payment!.status === "pending" ? "Contacting the provider…" : "Verifying payment…"}
                  </div>
                  <p className="mt-2 max-w-md text-[11.5px] leading-relaxed text-qt-muted">
                    {payment!.status === "pending"
                      ? "The sandbox is simulating a hosted payment session. Do not close this page."
                      : "The provider has responded. Waiting for the restaurant to confirm the amount before the bill is marked paid."}
                  </p>
                  <div className="mt-4 flex items-center gap-3">
                    <span className="qt-money text-[12px] text-qt-ink">{money(payment!.amount)}</span>
                    <span className="h-3 w-px bg-qt-line" aria-hidden />
                    <span className="text-[10px] uppercase tracking-[0.1em] text-qt-muted">
                      {METHOD_LABEL[payment!.method]}
                    </span>
                  </div>
                </div>
              </div>
              <div className="mt-6 grid grid-cols-3 gap-1.5" aria-hidden>
                {[0, 1, 2].map((step) => (
                  <span
                    key={step}
                    className={`h-[3px] ${
                      payment!.status === "verifying" || step === 0 ? "bg-qt-accent" : "bg-qt-line"
                    }`}
                  />
                ))}
              </div>
            </div>
          ) : (
            <>
              <div className="grid gap-2.5">
                {METHODS.map((option) => {
                  const Icon = option.icon;
                  const selected = method === option.id;
                  return (
                    <label
                      key={option.id}
                      className={`flex cursor-pointer items-start gap-3.5 border p-4 transition ${
                        selected
                          ? "border-qt-primary bg-qt-primary/[0.035]"
                          : "border-qt-line bg-qt-surface hover:border-qt-accent/50"
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                          selected ? "border-qt-primary" : "border-qt-line"
                        }`}
                        aria-hidden
                      >
                        {selected && <span className="h-2 w-2 rounded-full bg-qt-primary" />}
                      </span>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center border border-qt-line text-qt-accent">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="text-[13px] font-semibold text-qt-ink">{option.title}</span>
                          {option.tag && (
                            <span className="border border-qt-accent/40 bg-qt-accent/[0.08] px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-[0.12em] text-qt-ink">
                              {option.tag}
                            </span>
                          )}
                        </span>
                        <span className="mt-1 block text-[10.5px] leading-relaxed text-qt-muted">
                          {option.body}
                        </span>
                      </span>
                      <input
                        type="radio"
                        name="payment-method"
                        checked={selected}
                        onChange={() => setMethod(option.id)}
                        className="sr-only"
                      />
                    </label>
                  );
                })}
              </div>

              {method === "UPI" ? (
                <div className="border border-qt-line bg-qt-surface p-4 sm:p-5">
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-qt-success" aria-hidden />
                    <p className="text-[10.5px] leading-relaxed text-qt-muted">
                      The sandbox provider simulates approval, verification and a signed response. Only a
                      verified response marks the bill paid. You can deliberately test a decline for the
                      error state.
                    </p>
                  </div>
                  <QButton block className="mt-4" onClick={() => setSheetOpen(true)}>
                    Continue to sandbox checkout
                    <ArrowRight className="h-3.5 w-3.5" />
                  </QButton>
                </div>
              ) : (
                <div className="border border-qt-line bg-qt-surface p-4 sm:p-5">
                  <Notice tone="info" className="mb-4">
                    Card and cash are settled by the floor team, so this path leaves the bill open until
                    payment is recorded. Use the UPI sandbox to see the verified success state.
                  </Notice>
                  <QButton block variant="outline" onClick={() => notifyCounter(method)}>
                    Notify the floor team
                  </QButton>
                </div>
              )}

              <div className="flex items-start gap-2.5 border border-qt-line bg-qt-soft px-4 py-3">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-qt-accent" aria-hidden />
                <p className="text-[10px] leading-relaxed text-qt-muted">
                  No card number, CVV, UPI ID or PIN is requested anywhere in this build. The production
                  hand-off would happen on the provider's hosted page, never inside the restaurant app.
                </p>
              </div>
            </>
          )}
        </div>

        <aside className="lg:sticky lg:top-[92px]">
          <div className="border border-qt-line bg-qt-surface p-5">
            <div className="qt-eyebrow">Amount due</div>
            <div className="qt-money mt-1 text-[32px] font-semibold leading-none text-qt-ink">
              {money(summary!.total)}
            </div>
            <div className="mt-1 text-[9.5px] text-qt-muted">
              {bill.id} · {session.tableToken}
            </div>
            <div className="mt-4 space-y-1.5 border-t border-qt-line pt-3 text-[11px]">
              <div className="flex justify-between text-qt-muted">
                <span>Subtotal</span>
                <span className="qt-money">{money(summary!.subtotal)}</span>
              </div>
              <div className="flex justify-between text-qt-muted">
                <span>GST · {(summary!.gstRate * 100).toFixed(0)}%</span>
                <span className="qt-money">{money(summary!.gst)}</span>
              </div>
              <div className="flex justify-between border-t border-qt-line pt-2 text-[13px] font-semibold text-qt-ink">
                <span>Total</span>
                <span className="qt-money">{money(summary!.total)}</span>
              </div>
            </div>
            <div className="mt-4 text-[9px] leading-relaxed text-qt-muted">
              Demo bill, not a tax invoice. A verified production payment would carry the provider's
              reference and settlement timestamp.
            </div>
          </div>

          {payment?.status === "failed" && (
            <div className="mt-3 flex items-start gap-2 border border-qt-danger/40 bg-qt-danger/[0.06] px-3.5 py-3">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-qt-danger" aria-hidden />
              <div className="text-[10px] leading-relaxed text-qt-muted">
                <span className="font-semibold text-qt-ink">Payment declined.</span>{" "}
                {payment.failureReason}
              </div>
            </div>
          )}

          <DemoNote compact className="mt-3">
            Sandbox mode. No money moves and no credentials are collected. The bill is only marked paid
            after the simulated provider response is verified.
          </DemoNote>
        </aside>
      </div>

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Sandbox checkout"
        description={`${METHOD_LABEL.UPI} · ${money(summary!.total)} · ${session.tableToken}`}
        footer={
          <div className="flex items-center gap-3">
            <QButton variant="ghost" size="sm" onClick={() => setSheetOpen(false)}>
              Cancel
            </QButton>
            <QButton block onClick={beginSandbox}>
              Authorise demo payment
              <ArrowRight className="h-3.5 w-3.5" />
            </QButton>
          </div>
        }
      >
        <div className="grid gap-4">
          <div className="flex items-center justify-between border border-qt-line bg-qt-soft px-4 py-3">
            <div>
              <div className="text-[8.5px] font-bold uppercase tracking-[0.16em] text-qt-muted">Paying</div>
              <div className="mt-1 text-[13px] font-semibold text-qt-ink">The Garden Table</div>
              <div className="mt-0.5 text-[9.5px] text-qt-muted">{session.tableToken} · {bill.id}</div>
            </div>
            <div className="qt-money text-[20px] font-semibold text-qt-ink">{money(summary!.total)}</div>
          </div>

          <div className="flex items-start gap-2.5 border border-qt-accent/40 bg-qt-accent/[0.07] px-3.5 py-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-qt-accent" aria-hidden />
            <p className="text-[10.5px] leading-relaxed text-qt-muted">
              <span className="font-semibold text-qt-ink">This is a demonstration.</span> No payment page,
              UPI app, card field or credential is real. Authorising here only advances the local sandbox
              state.
            </p>
          </div>

          <label className="flex min-h-[52px] cursor-pointer items-center justify-between gap-3 border border-qt-line px-3 py-2.5">
            <span>
              <span className="block text-[12px] font-semibold text-qt-ink">Simulate a declined payment</span>
              <span className="mt-0.5 block text-[10px] text-qt-muted">Demo control, to preview the failure state.</span>
            </span>
            <span
              className={`flex h-5 w-5 items-center justify-center border ${
                declineNext ? "border-qt-primary bg-qt-primary text-qt-primary-fg" : "border-qt-line"
              }`}
              aria-hidden
            >
              {declineNext && <Check className="h-3.5 w-3.5" />}
            </span>
            <input
              type="checkbox"
              checked={declineNext}
              onChange={(event) => setDeclineNext(event.target.checked)}
              className="sr-only"
            />
          </label>

          <p className="text-[9px] leading-relaxed text-qt-muted">
            The provider reference is generated locally in the format SBX-YYMMDD-####. In production this
            would come from the payment provider after server-side verification.
          </p>
        </div>
      </Sheet>
    </div>
  );
}
