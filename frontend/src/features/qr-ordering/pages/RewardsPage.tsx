import { Link, useOutletContext } from "react-router-dom";
import { ArrowLeft, Award, Info, Sparkles, UtensilsCrossed } from "lucide-react";
import type { QrSession } from "../types";
import { qrPath } from "../lib/session";
import { RESTAURANT } from "@/data/seed";
import { Notice, buttonClass } from "../components/ui";

export default function QrRewardsPage() {
  const session = useOutletContext<QrSession>();

  return (
    <div className="mx-auto max-w-[900px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <Link
        to={qrPath(session, "menu")}
        className="inline-flex min-h-[44px] items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-qt-muted transition hover:text-qt-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        <span>Back to menu</span>
      </Link>

      <div className="mt-4 border-b border-qt-line pb-6">
        <p className="qt-eyebrow qt-eyebrow-accent">Guest Loyalty</p>
        <h1 className="qt-display mt-1 text-3xl text-qt-ink sm:text-4xl">
          The Garden Table Circle
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-qt-muted">
          Inspired by guest-first dining programs, The Garden Table Circle is
          designed to recognise returning guests at our Ballygunge dining room.
        </p>
      </div>

      <div className="mt-6">
        <Notice tone="info">
          <strong>Rewards program not yet active in this build:</strong> This
          table-ordering experience runs without guest accounts, so loyalty
          points, balances, and reward redemptions are not connected to a live
          backend.
        </Notice>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="border border-qt-line bg-qt-surface p-5">
          <Award className="h-5 w-5 text-qt-accent" aria-hidden />
          <h2 className="mt-3 font-editorial text-xl text-qt-ink">
            Visit Recognition
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-qt-muted">
            Future member profiles will link table visits without requiring an
            app download.
          </p>
        </div>

        <div className="border border-qt-line bg-qt-surface p-5">
          <Sparkles className="h-5 w-5 text-qt-accent" aria-hidden />
          <h2 className="mt-3 font-editorial text-xl text-qt-ink">
            Seasonal Tastings
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-qt-muted">
            Planned chef-table invitations and seasonal menu previews from{" "}
            {RESTAURANT.name}.
          </p>
        </div>

        <div className="border border-qt-line bg-qt-surface p-5">
          <Info className="h-5 w-5 text-qt-accent" aria-hidden />
          <h2 className="mt-3 font-editorial text-xl text-qt-ink">
            Account-Free Today
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-qt-muted">
            Today, your table QR code is your entire session — no sign-up or
            phone number required.
          </p>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link to={qrPath(session, "menu")} className={buttonClass("primary")}>
          <UtensilsCrossed className="h-4 w-4" />
          <span>Explore the Menu</span>
        </Link>
        <Link to={qrPath(session)} className={buttonClass("outline")}>
          <span>Back to Table Welcome</span>
        </Link>
      </div>
    </div>
  );
}
