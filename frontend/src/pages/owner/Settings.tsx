import { Building2, RotateCcw, Volume2, QrCode, KeyRound, ReceiptText } from "lucide-react";
import { PageHeader, Toggle } from "@/components/common/ui";
import { useProductStore as useStore, isLive } from "@/store/useProductStore";
import { RESTAURANT } from "@/data/seed";
import { GST_RATE } from "@/utils/format";

export default function Settings() {
  const s = useStore();
  const gstPercent = `${Math.round(GST_RATE * 1000) / 10}%`;

  return (
    <div className="mx-auto max-w-[880px]">
      <PageHeader
        title="Settings"
        subtitle="Restaurant profile, billing defaults, and workspace preferences."
      />

      {/* Restaurant profile */}
      <section className="card mt-5 overflow-hidden">
        <div className="border-b border-line px-5 py-4">
          <h2 className="section-title">Restaurant profile</h2>
          <p className="mt-0.5 text-xs text-ink-500">
            Displayed across the staff POS workspace and guest QR menu.
          </p>
        </div>
        <div className="divide-y divide-line">
          <SettingRow
            icon={<Building2 className="h-4 w-4 text-ink-400" strokeWidth={1.75} />}
            label="Restaurant name"
            description="Primary outlet name shown on menus and receipts"
          >
            <input
              readOnly
              className="input w-full bg-cream-50 sm:w-72"
              value={RESTAURANT.name}
              aria-label="Restaurant name"
            />
          </SettingRow>
          <SettingRow
            icon={<Building2 className="h-4 w-4 text-ink-400" strokeWidth={1.75} />}
            label="City & branch"
            description="Active location identifier"
          >
            <input
              readOnly
              className="input w-full bg-cream-50 sm:w-72"
              value={`${RESTAURANT.city} · ${RESTAURANT.branch}`}
              aria-label="City and branch"
            />
          </SettingRow>
          <SettingRow
            icon={<KeyRound className="h-4 w-4 text-ink-400" strokeWidth={1.75} />}
            label="Waiter invite code"
            description="Used during staff onboarding"
          >
            <input
              readOnly
              className="input w-full bg-cream-50 font-mono text-[13px] sm:w-72"
              value={RESTAURANT.inviteCode}
              aria-label="Waiter invite code"
            />
          </SettingRow>
          <SettingRow
            icon={<QrCode className="h-4 w-4 text-ink-400" strokeWidth={1.75} />}
            label="Guest QR URL pattern"
            description="Route format encoded in printed table QR codes"
          >
            <input
              readOnly
              className="input w-full bg-cream-50 font-mono text-[13px] sm:w-72"
              value="/qr/t/:tableToken"
              aria-label="Guest QR URL pattern"
            />
          </SettingRow>
        </div>
      </section>

      {/* GST & billing */}
      <section className="card mt-5 overflow-hidden">
        <div className="border-b border-line px-5 py-4">
          <h2 className="section-title">GST & billing</h2>
          <p className="mt-0.5 text-xs text-ink-500">
            Default tax and currency rules applied to guest bills.
          </p>
        </div>
        <div className="divide-y divide-line">
          <SettingRow
            icon={<ReceiptText className="h-4 w-4 text-ink-400" strokeWidth={1.75} />}
            label="Default GST rate"
            description="Applied automatically in demo bill calculations"
          >
            <div className="input w-full bg-cream-50 tabular-nums sm:w-40">{gstPercent}</div>
          </SettingRow>
          <SettingRow
            icon={<ReceiptText className="h-4 w-4 text-ink-400" strokeWidth={1.75} />}
            label="Currency"
            description="All prices and reports use Indian Rupees"
          >
            <div className="input w-full bg-cream-50 sm:w-40">INR (₹)</div>
          </SettingRow>
        </div>
      </section>

      {/* Ordering & workspace preferences */}
      <section className="card mt-5 overflow-hidden">
        <div className="border-b border-line px-5 py-4">
          <h2 className="section-title">Ordering preferences</h2>
          <p className="mt-0.5 text-xs text-ink-500">Kitchen alert settings and workspace controls.</p>
        </div>
        <div className="divide-y divide-line">
          <SettingRow
            icon={<Volume2 className="h-4 w-4 text-ink-400" strokeWidth={1.75} />}
            label="Kitchen sound notifications"
            description="Play an alert beep when a new order arrives on the kitchen screen"
          >
            <Toggle checked={s.soundOn} onChange={() => s.toggleSound()} />
          </SettingRow>
          {import.meta.env.DEV && (
            <SettingRow
              icon={<RotateCcw className="h-4 w-4 text-coral-600" strokeWidth={1.75} />}
              label="Reset sample workspace"
              description="Restores seeded tables, orders, menu, staff, and payments (development only)"
            >
              <button
                type="button"
                className="btn-outline btn-sm text-coral-600"
                onClick={() => s.resetDemo()}
              >
                Reset data
              </button>
            </SettingRow>
          )}
        </div>
      </section>

      {/* Workspace info */}
      <section className="card mt-5 overflow-hidden">
        <div className="border-b border-line px-5 py-4">
          <h2 className="section-title">Workspace details</h2>
        </div>
        <div className="divide-y divide-line text-sm">
          <MetaRow label="Connection" value={isLive() ? "Live restaurant service" : "Offline preview"} />
          <MetaRow label="Tax configuration" value="GST configured per restaurant policy" />
        </div>
      </section>
    </div>
  );
}

function SettingRow({
  icon,
  label,
  description,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <span className="mt-0.5 shrink-0">{icon}</span>
        <div className="min-w-0">
          <div className="text-sm font-medium text-ink-900">{label}</div>
          <div className="mt-0.5 text-xs text-ink-500">{description}</div>
        </div>
      </div>
      <div className="shrink-0 sm:pl-4">{children}</div>
    </div>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-xs font-medium text-ink-500">{label}</span>
      <span className="text-[13px] text-ink-800">{value}</span>
    </div>
  );
}
