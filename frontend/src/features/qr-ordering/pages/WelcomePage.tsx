import { Link, useOutletContext } from "react-router-dom";
import { ArrowRight, Clock3, Sparkles } from "lucide-react";
import type { QrSession } from "../types";
import { qrPath, formatTableLabel } from "../lib/session";
import { useStore } from "@/store/useStore";
import { getMenuSections, signatureDishes } from "../data/menu";
import { DishImage, DishTile } from "../components/DishCard";
import { money0 } from "../lib/pricing";
import { RecipelySectionHeader } from "../components/RecipelyUI";

export default function QrWelcomePage() {
  const session = useOutletContext<QrSession>();
  const menu = useStore((s) => s.menu);
  const featured = signatureDishes(menu);
  const sections = getMenuSections(menu);

  return (
    <div className="space-y-6 px-6 pb-8 pt-2">
      <div className="rounded-[20px] bg-[#F3F8F8] p-5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#70B9BE]/20 px-3 py-1 text-[11px] font-bold text-[#2F7D82]">
          <Sparkles className="h-3.5 w-3.5" />
          {formatTableLabel(session.tableToken)} Ready
        </span>
        <h1 className="mt-2.5 text-[22px] font-extrabold leading-snug tracking-[-0.025em] text-[#0A2533]">
          Your table, freshly prepared.
        </h1>
        <p className="mt-1 text-[13px] text-[#748189]">
          Explore the menu, customise your dishes, and send orders straight to the kitchen.
        </p>
        <Link
          to={qrPath(session, "menu")}
          className="mt-4 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[16px] bg-[#042628] px-5 text-[15px] font-bold text-white shadow-[0_8px_20px_rgba(4,38,40,0.18)] transition hover:bg-[#0D3D40]"
        >
          Start Ordering
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {featured.length > 0 && (
        <section>
          <RecipelySectionHeader
            title="Featured"
            actionLabel="See All"
            actionHref={qrPath(session, "menu")}
          />
          <div className="recipely-rail mt-1">
            {featured.map((d) => (
              <Link
                key={d.id}
                className="recipely-feature"
                to={qrPath(session, `menu/${d.id}`)}
              >
                <DishImage item={d} className="absolute inset-0 h-full w-full" />
                <div className="relative z-10 flex h-full flex-col justify-end p-4 text-white">
                  <p className="line-clamp-2 text-[18px] font-extrabold leading-tight">
                    {d.name}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-[13px] font-semibold text-white/90">
                    <span>{money0(d.price)}</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock3 className="h-3.5 w-3.5" />
                      {d.prepMinutes ?? 15} Min
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {sections.length > 0 && (
        <section>
          <RecipelySectionHeader
            title="Category"
            actionLabel="See All"
            actionHref={qrPath(session, "menu")}
          />
          <div className="recipely-chips-bar mt-3 gap-2.5">
            {sections.map((c, idx) => (
              <Link
                key={c.category}
                to={`${qrPath(session, "menu")}?cat=${encodeURIComponent(c.category)}`}
                className={`shrink-0 whitespace-nowrap rounded-full px-5 py-2.5 text-[14px] font-semibold transition ${
                  idx === 0
                    ? "bg-[#70B9BE] text-white shadow-[0_4px_14px_rgba(112,185,190,0.32)]"
                    : "bg-[#F1F5F5] text-[#0A2533] hover:bg-[#E6EBF2]"
                }`}
              >
                {c.category}
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <RecipelySectionHeader
          title="Popular Dishes"
          actionLabel="Search"
          actionHref={qrPath(session, "search")}
        />
        <div className="recipely-rail mt-1">
          {menu
            .filter((d) => d.available)
            .slice(0, 6)
            .map((d) => (
              <div key={d.id} className="w-[200px] shrink-0">
                <DishTile item={d} session={session} />
              </div>
            ))}
        </div>
      </section>

      {menu.length === 0 && (
        <p className="py-8 text-center text-[14px] text-[#748189]">
          The restaurant has not published its menu yet.
        </p>
      )}
    </div>
  );
}
