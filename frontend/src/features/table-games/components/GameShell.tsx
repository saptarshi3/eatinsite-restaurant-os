import { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, X, BellRing } from "lucide-react";
import { MobileShell } from "@/layouts/MobileShell";
import { useStore } from "@/store/useStore";
import type { GameDefinition } from "../types";

export function GameShell({
  tableCode,
  definition,
  step,
  onExit,
  children,
  footer,
  compactHeader,
}: {
  tableCode: string;
  definition: GameDefinition;
  step?: string;
  onExit: () => void;
  children: ReactNode;
  footer?: ReactNode;
  compactHeader?: boolean;
}) {
  return (
    <MobileShell tone="cream" footer={footer}>
      <div className="flex items-center justify-between gap-3 pt-4">
        <Link
          to={`/guest/t/${tableCode}/orders`}
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-bold text-ink-700 transition hover:bg-cream-50"
        >
          <ChevronLeft className="h-3.5 w-3.5" /> My order
        </Link>
        <button
          type="button"
          onClick={onExit}
          aria-label="Leave game"
          className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-white text-ink-500 transition hover:bg-cream-50 hover:text-ink-900"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-4 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="eyebrow">{step ?? "Table games"}</div>
          <h1 className={`mt-1 font-extrabold leading-tight tracking-[-0.02em] ${compactHeader ? "text-[21px]" : "text-[25px]"}`}>
            {definition.shortTitle}
          </h1>
        </div>
        <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[10px] font-extrabold tracking-[0.1em] ring-1 ring-line">
          TABLE {tableCode.replace("T", "0")}
        </span>
      </div>

      <div className="mt-4">{children}</div>
    </MobileShell>
  );
}

/** Unobtrusive "food is ready" banner — never covers the game or forces a redirect. */
export function OrderReadyNotice({ tableCode }: { tableCode: string }) {
  const orders = useStore((s) => s.orders);
  const latest = orders
    .filter((o) => o.tableId === tableCode)
    .sort((a, b) => b.receivedAt - a.receivedAt)[0];

  if (!latest) return null;
  if (latest.status !== "READY" && latest.status !== "SERVED") return null;

  return (
    <div className="mt-4 flex items-start gap-3 rounded-2xl border border-mint-100 bg-mint-50 p-3.5">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-mint-700">
        <BellRing className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <div className="text-xs font-extrabold text-mint-700">
          {latest.status === "READY" ? "Your food is ready" : "Your food has been served"}
        </div>
        <div className="text-[11px] font-medium text-mint-700/80">
          Order #{latest.id} for table {tableCode.replace("T", "0")}. Keep playing — it will wait for you.
        </div>
      </div>
    </div>
  );
}
