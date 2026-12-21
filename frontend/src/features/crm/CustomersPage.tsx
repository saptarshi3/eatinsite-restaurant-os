import { useState } from "react";
import { BarChart3, Award, ShieldCheck, Tags, Users } from "lucide-react";
import { PageHeader } from "@/components/common/ui";
import { OverviewTab } from "./components/OverviewTab";
import { DirectoryTab } from "./components/DirectoryTab";
import { SegmentsTab } from "./components/SegmentsTab";
import { LoyaltyTab } from "./components/LoyaltyTab";
import { ConsentsTab } from "./components/ConsentsTab";

type CrmTab = "overview" | "directory" | "segments" | "loyalty" | "consents";

const TABS: Array<{ key: CrmTab; label: string; icon: typeof Users }> = [
  { key: "overview", label: "Overview", icon: BarChart3 },
  { key: "directory", label: "Directory", icon: Users },
  { key: "segments", label: "Segments", icon: Tags },
  { key: "loyalty", label: "Loyalty", icon: Award },
  { key: "consents", label: "Marketing consent", icon: ShieldCheck },
];

export default function CustomersPage() {
  const [tab, setTab] = useState<CrmTab>("overview");
  const [directorySegment, setDirectorySegment] = useState<string>("ALL");

  const handleSelectSegment = (segmentKey: string) => {
    setDirectorySegment(segmentKey);
    setTab("directory");
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-4">
      <PageHeader
        title="Customers & CRM"
        subtitle="Identifiable customer analytics, directory, segments, loyalty program, and marketing consent."
      />

      <div
        className="flex flex-wrap gap-1.5 border-b border-line pb-3"
        role="tablist"
        aria-label="CRM sections"
      >
        {TABS.map((t) => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-[13px] font-medium transition-colors ${
                active
                  ? "bg-brand-600 text-white"
                  : "border border-line bg-white text-ink-600 hover:border-ink-300 hover:bg-cream-50 hover:text-ink-900"
              }`}
            >
              <t.icon className="h-4 w-4" strokeWidth={1.75} />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === "overview" && <OverviewTab />}
      {tab === "directory" && (
        <DirectoryTab
          initialSegment={directorySegment}
          onSegmentChange={setDirectorySegment}
        />
      )}
      {tab === "segments" && <SegmentsTab onSelectSegment={handleSelectSegment} />}
      {tab === "loyalty" && <LoyaltyTab />}
      {tab === "consents" && <ConsentsTab />}
    </div>
  );
}
