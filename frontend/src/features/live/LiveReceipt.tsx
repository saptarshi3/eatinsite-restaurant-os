import "./recipely.css";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Download, Printer, ReceiptText } from "lucide-react";
import { guestApi, type Schema } from "@/api/client";
import { RecipelyMobileFrame } from "./RecipelyUI";

const money = (value?: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(
    (value ?? 0) / 100
  );

export default function LiveReceipt() {
  const { token = "" } = useParams();
  const [receipt, setReceipt] = useState<Schema<"BillingReceipt"> | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    guestApi
      .receipt(token)
      .then(setReceipt)
      .catch((e) => setError(e.message));
  }, [token]);

  const totals = receipt?.totals;

  return (
    <div className="customer-live print:bg-white">
      <RecipelyMobileFrame className="px-6 py-6 print:max-w-none print:shadow-none">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#70B9BE] text-white print:hidden">
            <ReceiptText className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#97A2B0]">
              Digital Receipt
            </p>
            <p className="text-[16px] font-extrabold text-[#0A2533]">
              {receipt?.restaurantName ?? "Restaurant Receipt"}
            </p>
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="mt-6 rounded-[16px] bg-[#FDECEC] p-4 text-[14px] font-medium text-[#C4454D]"
          >
            {error}
          </p>
        )}

        {!receipt && !error && (
          <div className="recipely-card mt-6 p-6 text-center text-[14px] text-[#748189]">
            Loading receipt…
          </div>
        )}

        {receipt && (
          <div className="recipely-card mt-6 p-5 print:border print:border-slate-300 print:shadow-none">
            <h1 className="text-[20px] font-extrabold text-[#0A2533]">
              {receipt.restaurantName}
            </h1>
            {receipt.address && (
              <p className="mt-1 text-[13px] text-[#748189]">{receipt.address}</p>
            )}
            {receipt.gstin && (
              <p className="mt-1 text-[12px] font-semibold text-[#97A2B0]">
                GSTIN {receipt.gstin}
              </p>
            )}

            <div className="mt-4 rounded-[14px] bg-[#F4F8F8] p-3.5 print:bg-slate-50">
              <p className="text-[14px] font-extrabold text-[#0A2533]">
                {receipt.invoiceNo}
              </p>
              {receipt.paidAt && (
                <p className="mt-0.5 text-[12px] text-[#748189]">
                  Paid {new Date(receipt.paidAt).toLocaleString("en-IN")}
                </p>
              )}
            </div>

            <div className="mt-4 space-y-2 border-b border-[#F1F5F5] pb-4">
              {(receipt.lines ?? []).map((line, i) => (
                <div
                  className="flex items-start justify-between gap-3 text-[14px] text-[#0A2533]"
                  key={i}
                >
                  <div>
                    <p className="font-medium">
                      {line.qty} × {line.name}
                    </p>
                    <p className="text-[11px] text-[#748189]">
                      Unit {money(line.unitPricePaise)} · GST{" "}
                      {((line.taxRateBp ?? 0) / 100).toFixed(2)}%
                    </p>
                  </div>
                  <span className="shrink-0 font-bold tabular-nums">
                    {money((line.netPaise ?? 0) + (line.taxPaise ?? 0))}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-1.5 text-[13px]">
              <p className="flex justify-between text-[#748189]">
                <span>Subtotal</span>
                <strong className="tabular-nums text-[#0A2533]">
                  {money(totals?.subtotalPaise)}
                </strong>
              </p>
              {(totals?.taxes ?? []).map((tax) => (
                <p
                  className="flex justify-between text-[12px] text-[#748189]"
                  key={tax.rateBp}
                >
                  <span>
                    GST {((tax.rateBp ?? 0) / 100).toFixed(2)}% (CGST{" "}
                    {money(tax.cgstPaise)} + SGST {money(tax.sgstPaise)})
                  </span>
                  <span className="tabular-nums text-[#0A2533]">
                    {money(tax.taxPaise)}
                  </span>
                </p>
              ))}
              <p className="flex justify-between text-[#748189]">
                <span>Total GST</span>
                <strong className="tabular-nums text-[#0A2533]">
                  {money(totals?.taxPaise)}
                </strong>
              </p>
              {(totals?.serviceChargePaise ?? 0) > 0 && (
                <p className="flex justify-between text-[#748189]">
                  <span>Service charge</span>
                  <strong className="tabular-nums text-[#0A2533]">
                    {money(totals?.serviceChargePaise)}
                  </strong>
                </p>
              )}
              {(totals?.discountPaise ?? 0) > 0 && (
                <p className="flex justify-between text-[#748189]">
                  <span>Discount</span>
                  <strong className="tabular-nums text-[#0A2533]">
                    −{money(totals?.discountPaise)}
                  </strong>
                </p>
              )}
              {(totals?.advanceAdjustmentPaise ?? 0) > 0 && (
                <p className="flex justify-between text-[#748189]">
                  <span>Advance / loyalty adjustment</span>
                  <strong className="tabular-nums text-[#0A2533]">
                    −{money(totals?.advanceAdjustmentPaise)}
                  </strong>
                </p>
              )}
              {(totals?.roundOffPaise ?? 0) !== 0 && (
                <p className="flex justify-between text-[#748189]">
                  <span>Round off</span>
                  <strong className="tabular-nums text-[#0A2533]">
                    {money(totals?.roundOffPaise)}
                  </strong>
                </p>
              )}
              <p className="mt-2 flex justify-between border-t border-[#F1F5F5] pt-2 text-[18px] font-extrabold text-[#0A2533]">
                <span>Total Paid</span>
                <span className="tabular-nums">{money(totals?.totalPaise)}</span>
              </p>
            </div>

            <p className="mt-4 text-[11px] leading-relaxed text-[#748189]">
              Refunds and post-settlement adjustments are recorded separately;
              this archived receipt preserves the issued invoice totals.
            </p>

            <a
              className="mt-6 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[16px] bg-[#042628] text-[15px] font-bold text-white print:hidden"
              href={"/api/public/receipts/" + encodeURIComponent(token) + "/pdf"}
            >
              <Download className="h-4 w-4" />
              Download PDF Receipt
            </a>
            <button
              type="button"
              className="mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[16px] bg-[#F1F5F5] text-[14px] font-bold text-[#0A2533] print:hidden"
              onClick={() => window.print()}
            >
              <Printer className="h-4 w-4" />
              Print Receipt
            </button>
          </div>
        )}
      </RecipelyMobileFrame>
    </div>
  );
}
