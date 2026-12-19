import { useEffect } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Armchair,
  CalendarDays,
  Clock3,
  Moon,
  Phone,
  QrCode,
  Sun,
} from "lucide-react";
import { RESTAURANT } from "@/data/seed";
import { formatTableLabel, SESSION_ISSUE_COPY } from "../lib/session";
import type { SessionIssue } from "../types";
import { useQrStore } from "../state/qrStore";
import { QIconButton, buttonClass } from "../components/ui";

const ICONS = {
  qr: QrCode,
  clock: Clock3,
  table: Armchair,
  calendar: CalendarDays,
  alert: AlertTriangle,
};

export default function SessionStatePage({
  issue,
  restaurantSlug,
  tableToken,
  preview,
}: {
  issue: SessionIssue;
  restaurantSlug: string;
  tableToken: string;
  preview: boolean;
}) {
  const theme = useQrStore((s) => s.theme);
  const toggleTheme = useQrStore((s) => s.toggleTheme);
  const copy = SESSION_ISSUE_COPY[issue];
  const Icon = ICONS[copy.icon];
  const base = `/qr/${restaurantSlug || RESTAURANT.slug}/${tableToken || "T08"}`;

  useEffect(() => {
    const root = document.documentElement;
    const previous = root.style.backgroundColor;
    root.style.backgroundColor = theme === "dark" ? "#1E1116" : "#FAF5F1";
    return () => {
      root.style.backgroundColor = previous;
    };
  }, [theme]);

  return (
    <div className="qt-app min-h-[100dvh]" data-theme={theme}>
      <header className="border-b border-qt-line">
        <div className="mx-auto flex h-[62px] max-w-[1100px] items-center justify-between px-4 sm:h-[72px] sm:px-8">
          <Link to="/demo" className="flex items-center gap-3" aria-label="Back to the Restaurant OS demo">
            <span className="flex h-9 w-9 items-center justify-center border border-qt-primary/30 bg-qt-primary text-qt-primary-fg">
              <span className="qt-display text-[15px] leading-none">GT</span>
            </span>
            <span className="leading-none">
              <span className="qt-display block text-[17px] text-qt-ink">The Garden Table</span>
              <span className="mt-1 block text-[8.5px] font-semibold uppercase tracking-[0.18em] text-qt-muted">
                Ballygunge · Kolkata
              </span>
            </span>
          </Link>
          <QIconButton
            label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            onClick={toggleTheme}
          >
            {theme === "dark" ? <Sun className="h-[17px] w-[17px]" /> : <Moon className="h-[17px] w-[17px]" />}
          </QIconButton>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1100px] gap-0 px-4 py-10 sm:px-8 sm:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-14">
        <div className="qt-rise order-2 lg:order-1">
          <div className="flex items-center gap-3 text-qt-accent">
            <span className="h-px w-8 bg-qt-accent" aria-hidden />
            <span className="qt-eyebrow qt-eyebrow-accent">Table service</span>
          </div>
          <h1 className="qt-display mt-4 text-[42px] leading-[0.98] text-qt-ink sm:text-[58px]">
            {copy.title}
          </h1>
          <p className="mt-5 max-w-md text-[13.5px] leading-relaxed text-qt-muted">{copy.body}</p>

          {tableToken && (
            <div className="mt-6 inline-flex items-center gap-3 border border-qt-line bg-qt-surface px-4 py-3">
              <Icon className="h-4 w-4 text-qt-accent" aria-hidden />
              <div>
                <div className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-qt-muted">
                  Scanned
                </div>
                <div className="mt-0.5 text-[12.5px] font-semibold text-qt-ink">
                  {formatTableLabel(tableToken)}
                </div>
              </div>
            </div>
          )}

          <div className="mt-8 flex flex-wrap gap-3">
            {issue === "closed" ? (
              <Link to={`${base}?preview=1`} className={buttonClass("primary")}>
                Preview the menu
              </Link>
            ) : (
              <Link to="/qr/the-garden-table/T08" className={buttonClass("primary")}>
                Open demo table 08
              </Link>
            )}
            <a href={`tel:${RESTAURANT.phone.replace(/\s/g, "")}`} className={buttonClass("outline")}>
              <Phone className="h-3.5 w-3.5" />
              Call the restaurant
            </a>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-[10.5px] text-qt-muted">
            <span>{RESTAURANT.address}</span>
            <span className="hidden h-3 w-px bg-qt-line sm:block" aria-hidden />
            <span>
              Kitchen {RESTAURANT.kitchenOpens} – {RESTAURANT.kitchenCloses}
            </span>
          </div>

          <Link
            to="/demo"
            className="mt-8 inline-block text-[10px] font-bold uppercase tracking-[0.14em] text-qt-muted underline underline-offset-4 hover:text-qt-accent"
          >
            Return to Restaurant OS
          </Link>
        </div>

        <div className="order-1 mb-8 lg:order-2 lg:mb-0">
          <div className="relative overflow-hidden border border-qt-line bg-qt-surface2">
            <img
              src="/images/room/dining-room.webp"
              alt="The dining room at The Garden Table"
              className="qt-photo aspect-[4/3] w-full object-cover sm:aspect-[5/4] lg:aspect-[4/5]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1E1116]/55 via-transparent to-transparent" aria-hidden />
            <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3 text-white">
              <div>
                <div className="text-[8.5px] font-bold uppercase tracking-[0.2em] text-white/60">The room</div>
                <div className="qt-display mt-1 text-[22px] leading-none">A table in Ballygunge</div>
              </div>
              <span className="qt-italic shrink-0 text-[12px] text-white/70">est. 2019</span>
            </div>
          </div>
          {preview && (
            <p className="mt-3 text-[10px] leading-relaxed text-qt-muted">
              Preview mode is on, so the menu is visible outside service hours. Orders are paused while the kitchen is
              closed.
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
