import { Building2, RotateCcw, Volume2, QrCode, KeyRound } from "lucide-react";
import { PageHeader, SectionCard, Toggle, IconTile } from "@/components/common/ui";
import { useProductStore as useStore, currentStaffId, isLive, tableDisplay } from "@/store/useProductStore";
import { RESTAURANT } from "@/data/seed";

export default function Settings() {
  const s = useStore();
  return (
    <div className="mx-auto max-w-[960px]">
      <PageHeader
        eyebrow="Configuration"
        title="Settings"
        subtitle="Demo preferences and restaurant profile."
      />

      <SectionCard title="Restaurant profile" subtitle="Shown across the workspace and guest menu" className="mt-6">
        <div className="grid gap-3 sm:grid-cols-2">
          <Info icon={<Building2 className="h-4 w-4" />} label="Name" value={RESTAURANT.name} />
          <Info icon={<Building2 className="h-4 w-4" />} label="City / branch" value={`${RESTAURANT.city} · ${RESTAURANT.branch}`} />
          <Info icon={<KeyRound className="h-4 w-4" />} label="Waiter invite code" value={RESTAURANT.inviteCode} />
          <Info icon={<QrCode className="h-4 w-4" />} label="Guest QR pattern" value="/guest/t/:tableCode" />
        </div>
      </SectionCard>

      <SectionCard title="Demo controls" subtitle="Frontend-only simulation settings" className="mt-5">
        <div className="flex items-center justify-between gap-4 rounded-2xl bg-cream-50 px-4 py-3.5">
          <div className="flex items-start gap-3">
            <IconTile tone="orange"><Volume2 className="h-4 w-4" /></IconTile>
            <div>
              <div className="text-sm font-bold">Kitchen sound notifications</div>
              <div className="text-xs text-ink-500">Beep when a new order arrives on the kitchen screen</div>
            </div>
          </div>
          <Toggle checked={s.soundOn} onChange={() => s.toggleSound()} />
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-coral-100 bg-coral-50/40 px-4 py-3.5">
          <div className="flex items-start gap-3">
            <IconTile tone="red"><RotateCcw className="h-4 w-4" /></IconTile>
            <div>
              <div className="text-sm font-bold">Reset demo data</div>
              <div className="text-xs text-ink-500">Restores seeded tables, orders, menu, staff and payments</div>
            </div>
          </div>
          <button className="btn-outline text-coral-600" onClick={() => s.resetDemo()}>
            Reset demo
          </button>
        </div>
      </SectionCard>

      <SectionCard title="About this build" className="mt-5">
        <ul className="space-y-2 text-sm leading-relaxed text-ink-700">
          <li>Frontend-only demo — orders, payments and OTP are simulated locally.</li>
          <li>All state is shared via Zustand and persisted to localStorage.</li>
          <li>Store actions map 1:1 to future API calls for the Spring Boot backend.</li>
        </ul>
      </SectionCard>
    </div>
  );
}

function Info({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-cream-50 p-4">
      <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink-400">
        {icon} {label}
      </div>
      <div className="mt-1.5 text-sm font-bold">{value}</div>
    </div>
  );
}
