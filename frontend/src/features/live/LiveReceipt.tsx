import "../qr-ordering/recipely.css";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Download, Printer, ReceiptText } from "lucide-react";
import { guestApi, type Schema } from "@/api/client";
import { RecipelyMobileFrame } from "../qr-ordering/components/RecipelyUI";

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

  return (
    <div className="customer-live">
      <RecipelyMobileFrame className="px-6 py-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#70B9BE] text-white">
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
          <div className="recipely-card mt-6 p-5">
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

            <div className="mt-4 rounded-[14px] bg-[#F4F8F8] p-3.5">
              <p className="text-[14px] font-extrabold text-[#0A2533]">
                {receipt.invoiceNo}
              </p>
              {receipt.paidAt && (
                <p className="mt-0.5 text-[12px] text-[#748189]">
                  Paid {new Date(receipt.paidAt).toLocaleString()}
                </p>
              )}
            </div>

            <div className="mt-4 space-y-2 border-b border-[#F1F5F5] pb-4">
              {(receipt.lines ?? []).map((line, i) => (
                <p
                  className="flex justify-between text-[14px] text-[#0A2533]"
                  key={i}
                >
                  <span>
                    {line.qty} × {line.name}
                  </span>
                  <span className="font-bold">
                    {money((line.netPaise ?? 0) + (line.taxPaise ?? 0))}
                  </span>
                </p>
              ))}
            </div>

            <div className="mt-4 space-y-2 text-[14px]">
              <p className="flex justify-between text-[#748189]">
                <span>GST</span>
                <strong className="text-[#0A2533]">
                  {money(receipt.totals?.taxPaise)}
                </strong>
              </p>
              <p className="flex justify-between text-[18px] font-extrabold text-[#0A2533]">
                <span>Total Paid</span>
                <span>{money(receipt.totals?.totalPaise)}</span>
              </p>
            </div>

            <a
              className="mt-6 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[16px] bg-[#042628] text-[15px] font-bold text-white"
              href={"/api/public/receipts/" + encodeURIComponent(token) + "/pdf"}
            >
              <Download className="h-4 w-4" />
              Download PDF Receipt
            </a>
            <button
              type="button"
              className="mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[16px] bg-[#F1F5F5] text-[14px] font-bold text-[#0A2533]"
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
