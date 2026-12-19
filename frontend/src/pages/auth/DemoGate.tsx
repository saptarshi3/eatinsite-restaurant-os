import { useEffect, useState } from "react";
import { demoMode, useAuth } from "@/api/client";
import { Link, Navigate } from "react-router-dom";
import { UtensilsCrossed, CookingPot, ConciergeBell, QrCode, ArrowUpRight, Sparkles, Clock3 } from "lucide-react";
import { BrandLogo } from "@/components/common/ui";
import { RESTAURANT } from "@/data/seed";

export default function DemoGate() {
  const restoring = useAuth(s => s.restoring);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { if (restoring || !import.meta.env.DEV) return; let active = true; demoMode().then(() => { if(active)setReady(true); }).catch(() => { if(active)setError("Sign out could not be confirmed. Return to sign in and retry when connected."); }); return () => { active = false; }; }, [restoring]);
  if (!import.meta.env.DEV) return <Navigate to="/login" replace />;
  if (!ready) return <p className="p-8" role="status">{error || "Checking staff session…"}</p>;
  return (
    <div className="min-h-screen bg-surface">
      <div className="mx-auto grid min-h-screen max-w-[1240px] gap-6 p-5 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:p-8">
        {/* brand panel */}
        <div className="gradient-ink relative flex min-h-[300px] flex-col justify-between overflow-hidden rounded-4xl p-7 text-white md:p-10">
          <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-brand-500/25 blur-3xl" aria-hidden />
          <div className="absolute -bottom-24 -left-10 h-64 w-64 rounded-full bg-coral-500/20 blur-3xl" aria-hidden />

          <div className="relative">
            <div className="flex items-center gap-3">
              <div className="gradient-warm flex h-10 w-10 items-center justify-center rounded-2xl">
                <UtensilsCrossed className="h-[18px] w-[18px]" />
              </div>
              <div className="leading-tight">
                <div className="text-[17px] font-extrabold tracking-[-0.02em]">TableFlow</div>
                <div className="text-[9px] font-extrabold uppercase tracking-[0.2em] text-white/50">Restaurant OS</div>
              </div>
            </div>

            <div className="mt-10 lg:mt-16">
              <div className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-white/45">A connected restaurant workspace</div>
              <h1 className="mt-3 max-w-md font-display text-[40px] font-semibold leading-[1.02] tracking-[-0.02em] md:text-[52px]">
                Every table, order and payment in one place.
              </h1>
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/60">
                One shared workspace for owners, kitchen and waiters — with a QR menu your guests can use
                without downloading anything.
              </p>
            </div>
          </div>

          <div className="relative mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] font-semibold text-white/55">
            <span className="inline-flex items-center gap-1.5"><Sparkles className="h-3 w-3 text-brand-400" /> Live floor state</span>
            <span className="inline-flex items-center gap-1.5"><Clock3 className="h-3 w-3 text-brand-400" /> Kitchen queue</span>
            <span className="inline-flex items-center gap-1.5"><QrCode className="h-3 w-3 text-brand-400" /> QR ordering</span>
          </div>
        </div>

        {/* role chooser */}
        <div className="pb-6 lg:px-2">
          <div className="eyebrow">Demo access</div>
          <h2 className="mt-1 text-2xl font-extrabold tracking-[-0.02em]">Choose an experience</h2>
          <p className="mt-1.5 text-sm text-ink-500">
            Explore the connected {RESTAURANT.name} workspace — no login required.
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <RoleCard
              to="/owner/dashboard"
              icon={<UtensilsCrossed className="h-5 w-5" />}
              title="Owner / Manager"
              desc="Dashboard, floor map, menu, team and payments."
              accent="bg-brand-50 text-brand-700"
              featured
            />
            <RoleCard
              to="/kitchen/orders"
              icon={<CookingPot className="h-5 w-5" />}
              title="Kitchen"
              desc="Order queue — accept, prepare, mark ready."
              accent="bg-amber-50 text-amber-600"
            />
            <RoleCard
              to="/waiter/home"
              icon={<ConciergeBell className="h-5 w-5" />}
              title="Waiter"
              desc="Shift home, tables, requests and cleaning."
              accent="bg-blue-50 text-blue-600"
            />
            <RoleCard
              to="/qr/the-garden-table/T08"
              icon={<QrCode className="h-5 w-5" />}
              title="Guest — Table 08"
              desc="Browse the QR menu, order, track and pay."
              accent="bg-mint-50 text-mint-700"
            />
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-4 py-3.5">
            <p className="text-xs text-ink-500">
              Staff joining the team?{" "}
              <Link to="/waiter/onboarding" className="font-bold text-brand-700">Register as a waiter →</Link>
            </p>
            <Link to="/login" className="text-xs font-bold text-ink-500 hover:text-ink-900">Sign in</Link>
          </div>

          <p className="mt-4 text-[10px] leading-relaxed text-ink-400">
            Demo build — orders, payments and OTP are simulated locally and shared across roles in this browser.
          </p>
        </div>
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
  featured,
}: {
  to: string;
  icon: React.ReactNode;
  title: string;
  desc: string;
  accent: string;
  featured?: boolean;
}) {
  return (
    <Link
      to={to}
      className={`group relative flex flex-col gap-3 rounded-3xl border p-4 transition hover:-translate-y-0.5 hover:shadow-card ${
        featured ? "border-brand-200 bg-white" : "border-line bg-white"
      }`}
    >
      <div className="flex items-start justify-between">
        <span className={`flex h-10 w-10 items-center justify-center rounded-2xl ${accent}`}>{icon}</span>
        <ArrowUpRight className="h-4 w-4 text-ink-300 transition group-hover:text-brand-700" />
      </div>
      <div>
        <div className="text-sm font-extrabold">{title}</div>
        <p className="mt-0.5 text-[11px] leading-relaxed text-ink-500">{desc}</p>
      </div>
    </Link>
  );
}
