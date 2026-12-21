/**
 * Development-only role selector entry point allowing exploration of Owner, Kitchen, Waiter, and
 * Guest QR experiences in local demo mode. Confirms any live staff session is cleared before entry.
 */
import { useEffect, useState, type ReactNode } from "react";
import { demoMode, useAuth } from "@/api/client";
import { Link, useNavigate } from "react-router-dom";
import {
  UtensilsCrossed,
  CookingPot,
  ConciergeBell,
  QrCode,
  ArrowUpRight,
  Grid3X3,
  Clock3,
} from "lucide-react";
import { RESTAURANT } from "@/data/seed";

export default function DemoGate() {
  const navigate = useNavigate();
  const restoring = useAuth(s => s.restoring);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState("");

  async function enterDemoTable() {
    if (demoLoading) return;
    setDemoLoading(true);
    setDemoError("");
    try {
      const res = await fetch("/api/public/t/dev-demo-target", { headers: { Accept: "application/json" } });
      if (!res.ok) {
        throw new Error(res.status === 404 ? "Demo table endpoint unavailable (ensure backend runs with dev profile)." : `Could not open demo table (HTTP ${res.status}).`);
      }
      const data = (await res.json()) as { qrToken?: string };
      if (!data?.qrToken) throw new Error("Server did not return a valid table token.");
      navigate(`/qr/t/${encodeURIComponent(data.qrToken)}`);
    } catch (err) {
      setDemoError(err instanceof Error ? err.message : "Could not connect to the backend demo table.");
    } finally {
      setDemoLoading(false);
    }
  }
  useEffect(() => {
    if (restoring) return;
    let active = true;
    demoMode().then(() => { if (active) setReady(true); }).catch(() => { if (active) setError("Sign out could not be confirmed. Return to sign in and retry when connected."); });
    return () => { active = false; };
  }, [restoring]);
  if (!ready) return <div className="p-8 text-center" role="status">{error || "Checking staff session…"} {error && <Link to="/login">Return to sign in</Link>}</div>;

  return (
    <div className="min-h-screen bg-surface">
      <div className="mx-auto grid min-h-screen max-w-[1160px] gap-6 p-4 sm:p-6 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:p-8">
        {/* Left dark slate overview panel */}
        <div className="flex flex-col justify-between rounded-xl border border-ink-800 bg-ink-950 p-7 text-white md:p-9">
          <div>
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center rounded-lg bg-white px-2.5 py-1">
                <img
                  src="/images/eatinsite-logo.webp"
                  alt="eatinsite"
                  className="h-6 w-auto object-contain"
                />
              </div>
              <div className="text-[11px] text-white/60">Restaurant POS</div>
            </div>

            <div className="mt-10 lg:mt-14">
              <h1 className="max-w-md text-[28px] font-semibold leading-[1.15] tracking-[-0.025em] md:text-[34px]">
                Every table, KOT, and bill in one workspace.
              </h1>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/65">
                Shared real-time floor state for owners, kitchen staff, and waiters — paired with instant QR ordering at every table.
              </p>
            </div>
          </div>

          <div className="mt-10 divide-y divide-white/10 rounded-lg border border-white/10 bg-white/[0.03]">
            <FeatureRow
              icon={<Grid3X3 className="h-4 w-4" strokeWidth={1.75} />}
              title="Live floor & billing"
              detail="Track ready, seated, and bill-due tables with GST calculation."
            />
            <FeatureRow
              icon={<Clock3 className="h-4 w-4" strokeWidth={1.75} />}
              title="Kitchen display queue"
              detail="Accept tickets, track prep time, and mark orders ready to serve."
            />
            <FeatureRow
              icon={<QrCode className="h-4 w-4" strokeWidth={1.75} />}
              title="Guest QR menu"
              detail="Browse, order, track status, and settle from any table phone."
            />
          </div>
        </div>

        {/* Right role selector */}
        <div className="flex flex-col justify-center lg:px-2">
          <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-ink-900">Choose a workspace</h2>
          <p className="mt-1 text-sm text-ink-500">
            Explore the connected {RESTAURANT.name} demo — no sign-in required.
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <RoleCard
              to="/owner/dashboard"
              icon={<UtensilsCrossed className="h-[18px] w-[18px]" strokeWidth={1.75} />}
              title="Owner / Manager"
              desc="Overview, floor map, menu, team, and billing."
              accent="bg-brand-50 text-brand-700"
            />
            <RoleCard
              to="/kitchen/orders"
              icon={<CookingPot className="h-[18px] w-[18px]" strokeWidth={1.75} />}
              title="Kitchen Display"
              desc="Live ticket queue — accept, prepare, and mark ready."
              accent="bg-amber-50 text-amber-700"
            />
            <RoleCard
              to="/waiter/home"
              icon={<ConciergeBell className="h-[18px] w-[18px]" strokeWidth={1.75} />}
              title="Waiter"
              desc="Assigned tables, guest requests, and table turnover."
              accent="bg-indigo-50 text-indigo-700"
            />
            <button
              type="button"
              onClick={() => void enterDemoTable()}
              disabled={demoLoading}
              className="group flex flex-col gap-3 rounded-xl border border-line bg-white p-4 text-left transition-colors hover:border-brand-600 disabled:cursor-wait disabled:opacity-70"
            >
              <div className="flex items-start justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                  <QrCode className="h-[18px] w-[18px]" strokeWidth={1.75} />
                </span>
                <ArrowUpRight className="h-4 w-4 text-ink-400 transition-colors group-hover:text-brand-600" strokeWidth={1.75} />
              </div>
              <div>
                <div className="text-sm font-semibold text-ink-900">
                  {demoLoading ? "Opening Demo Table…" : "Enter Demo Table"}
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-500">
                  Opens a real backend table session, live menu, ordering, and billing.
                </p>
                {demoError && <p role="alert" className="mt-1.5 text-xs font-medium text-coral-700">{demoError}</p>}
              </div>
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3">
            <p className="text-xs text-ink-500">
              Joining the floor team?{" "}
              <Link to="/waiter/onboarding" className="font-medium text-brand-700 hover:underline">
                Register as a waiter
              </Link>
            </p>
            <Link to="/login" className="text-xs font-medium text-ink-700 hover:text-ink-900 hover:underline">
              Sign in
            </Link>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-ink-500">
            Local demo environment — orders, payments, and OTP codes are simulated in this browser and synced across roles.
          </p>
        </div>
      </div>
    </div>
  );
}

function FeatureRow({ icon, title, detail }: { icon: ReactNode; title: string; detail: string }) {
  return (
    <div className="flex items-start gap-3 px-4 py-3">
      <span className="mt-0.5 shrink-0 text-brand-400">{icon}</span>
      <div className="min-w-0">
        <div className="text-[13px] font-medium text-white">{title}</div>
        <div className="text-xs text-white/60">{detail}</div>
      </div>
    </div>
  );
}

function RoleCard({
  to,
  icon,
  title,
  desc,
  accent,
}: {
  to: string;
  icon: ReactNode;
  title: string;
  desc: string;
  accent: string;
}) {
  return (
    <Link
      to={to}
      className="group flex flex-col gap-3 rounded-xl border border-line bg-white p-4 transition-colors hover:border-brand-600"
    >
      <div className="flex items-start justify-between">
        <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${accent}`}>{icon}</span>
        <ArrowUpRight className="h-4 w-4 text-ink-400 transition-colors group-hover:text-brand-600" strokeWidth={1.75} />
      </div>
      <div>
        <div className="text-sm font-semibold text-ink-900">{title}</div>
        <p className="mt-0.5 text-xs leading-relaxed text-ink-500">{desc}</p>
      </div>
    </Link>
  );
}
