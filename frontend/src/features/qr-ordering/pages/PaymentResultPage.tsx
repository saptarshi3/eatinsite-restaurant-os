import { Link, useOutletContext, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Loader2,
  ReceiptText,
  ShieldCheck,
} from "lucide-react";
import type { QrSession } from "../types";
import { METHOD_LABEL } from "../types";
import { qrPath } from "../lib/session";
import { money } from "../lib/pricing";
import { useStore } from "@/store/useStore";
import { useQrStore } from "../state/qrStore";
import { DemoNote, EmptyState, buttonClass } from "../components/ui";

export default function PaymentResultPage() {
  const session = useOutletContext<QrSession>();
  const { paymentId = "" } = useParams();
  const payment = useQrStore((s) => s.payments[paymentId]);
  const bill = useStore((s) => (payment ? s.bills.find((b) => b.id === payment.billId) : undefined));

  if (!payment) {
    return (
      <div className="mx-auto max-w-[860px] px-4 py-16 sm:px-6">
        <EmptyState
          icon={<ReceiptText className="h-6 w-6" />}
          title="We can't find that payment"
          body="The sandbox record may have been cleared with the browser's demo data. If you have an open bill, you can try again."
          action={
            <Link to={qrPath(session, "bill")} className={buttonClass("primary")}>
              Back to the bill
            </Link>
          }
        />
      </div>
    );
  }

  const when = new Date(payment.updatedAt).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  if (payment.status === "pending" || payment.status === "verifying") {
    return (
      <div className="mx-auto max-w-[760px] px-4 py-16 sm:px-6">
        <div className="border border-qt-line bg-qt-surface p-8 text-center">
          <Loader2 className="mx-auto h-7 w-7 animate-spin text-qt-accent" />
          <h1 className="qt-display mt-4 text-[38px] leading-none text-qt-ink">Still verifying</h1>
          <p className="mt-3 text-[12px] leading-relaxed text-qt-muted">
            The sandbox provider has not returned a final response yet.
          </p>
          <Link to={qrPath(session, "pay")} className={buttonClass("outline", { className: "mt-6" })}>
            Resume payment
          </Link>
        </div>
      </div>
    );
  }

  const succeeded = payment.status === "succeeded";
  const billPaid = bill?.status === "PAID";

  return (
    <div className="mx-auto max-w-[860px] px-4 pb-16 pt-10 sm:px-6 lg:pt-14">
      <div className="qt-rise flex flex-col items-center text-center">
        <div
          className={`flex h-16 w-16 items-center justify-center rounded-full border ${
            succeeded
              ? "border-qt-success/40 bg-qt-success/[0.08] text-qt-success"
              : "border-qt-danger/40 bg-qt-danger/[0.07] text-qt-danger"
          }`}
        >
          {succeeded ? <Check className="h-7 w-7" aria-hidden /> : <AlertTriangle className="h-7 w-7" aria-hidden />}
        </div>
        <div className="mt-4 text-[9px] font-bold uppercase tracking-[0.2em] text-qt-muted">
          {succeeded ? "Verified by the sandbox provider" : "Payment not completed"}
        </div>
        <h1 className="qt-display mt-3 text-[46px] leading-[0.94] text-qt-ink sm:text-[58px]">
          {succeeded ? (
            <>
              Payment <span className="qt-italic text-qt-accent">verified.</span>
            </>
          ) : (
            <>
              Nothing was <span className="qt-italic text-qt-accent">charged.</span>
            </>
          )}
        </h1>
        <p className="mt-4 max-w-md text-[12.5px] leading-relaxed text-qt-muted">
          {succeeded
            ? "The sandbox provider returned a verified response and the restaurant bill has been marked paid. This is a demonstration — no money moved."
            : payment.failureReason ?? "The sandbox provider declined the payment. No money moved and the bill is still open."}
        </p>
      </div>

      <div className="mx-auto mt-8 max-w-xl border border-qt-line bg-qt-surface">
        <div className="flex items-center justify-between border-b border-qt-line px-5 py-3">
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-qt-muted">
            {succeeded ? "Payment" : "Attempt"}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[8.5px] font-bold uppercase tracking-[0.12em] ${
              succeeded ? "bg-qt-success/10 text-qt-success" : "bg-qt-danger/10 text-qt-danger"
            }`}
          >
            {succeeded ? "Succeeded" : "Declined"}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-x-5 gap-y-4 px-5 py-5">
          <Field label="Amount" value={money(payment.amount)} strong />
          <Field label="Method" value={METHOD_LABEL[payment.method]} />
          <Field label="Bill" value={payment.billId} />
          <Field label="Table" value={session.tableToken} />
          <Field label="Reference" value={payment.reference} />
          <Field label="Timestamp" value={when} />
        </div>
        <div className="border-t border-qt-line px-5 py-3">
          <div className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-qt-accent" aria-hidden />
            <p className="text-[9.5px] leading-relaxed text-qt-muted">
              {succeeded
                ? "The bill is marked paid only after the simulated provider response is verified. The reference is generated locally, not by a bank or PSP."
                : "The bill remains open. You can retry the sandbox or choose card or cash with the floor team."}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
        {succeeded ? (
          <>
            <Link to={qrPath(session, "bill")} className={buttonClass("primary", { className: "w-full px-7 sm:w-auto" })}>
              View receipt
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link to={qrPath(session)} className={buttonClass("outline", { className: "w-full sm:w-auto" })}>
              Back to the table
            </Link>
          </>
        ) : (
          <>
            <Link to={qrPath(session, "pay")} className={buttonClass("primary", { className: "w-full px-7 sm:w-auto" })}>
              Try again
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link to={qrPath(session, "bill")} className={buttonClass("outline", { className: "w-full sm:w-auto" })}>
              Back to the bill
            </Link>
          </>
        )}
      </div>

      {succeeded && !billPaid && (
        <p className="mt-4 text-center text-[10px] text-qt-danger">
          The local bill does not show as paid. This indicates inconsistent demo data; please reset the demo.
        </p>
      )}

      <DemoNote compact className="mx-auto mt-5 max-w-lg">
        Sandbox result only. No payment processor, bank or UPI app was contacted, and no credentials were
        collected at any point.
      </DemoNote>
    </div>
  );
}

function Field({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div>
      <div className="text-[8px] font-bold uppercase tracking-[0.16em] text-qt-muted">{label}</div>
      <div className={`qt-money mt-1 break-words text-[12px] ${strong ? "font-semibold text-qt-ink" : "text-qt-ink"}`}>
        {value}
      </div>
    </div>
  );
}
