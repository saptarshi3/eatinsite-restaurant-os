import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader, SectionCard } from "@/components/common/ui";
import { useProductStore as useStore, currentStaffId, isLive, tableDisplay } from "@/store/useProductStore";
import { rupee } from "@/utils/format";

export default function Reports() {
  const s = useStore();
  const methodData = ["UPI", "Cash", "Card"].map((m) => ({
    method: m,
    value: s.payments.filter((p) => p.status === "PAID" && p.method === m).reduce((a, p) => a + p.amount, 0),
  }));
  const topDishes = Object.values(
    s.orders
      .flatMap((o) => o.items)
      .reduce<Record<string, { name: string; qty: number; revenue: number }>>((acc, i) => {
        acc[i.menuItemId] ??= { name: i.name, qty: 0, revenue: 0 };
        acc[i.menuItemId].qty += i.qty;
        acc[i.menuItemId].revenue += i.qty * i.unitPrice;
        return acc;
      }, {})
  )
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 6);

  const weekTotal = s.weeklySales.reduce((a, b) => a + b.value, 0);
  const maxDishRevenue = topDishes[0]?.revenue ?? 1;

  return (
    <div className="mx-auto max-w-[1240px]">
      <PageHeader
        eyebrow="Insights"
        title="Reports"
        subtitle="A simple read-out of sales, payments and popular dishes."
      />

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Revenue this week" value={rupee(weekTotal)} />
        <Kpi label="Orders recorded" value={s.orders.length} />
        <Kpi label="Average bill" value={rupee(s.avgBill())} />
        <Kpi label="Collected today" value={rupee(s.collectedToday())} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <SectionCard title="Sales this week" subtitle={`Total ${rupee(weekTotal)}`}>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={s.weeklySales} margin={{ top: 8, right: 4, bottom: 0, left: -18 }} barCategoryGap="34%">
                <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: "#A79C94", fontSize: 11, fontWeight: 600 }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: "#CBC2BA", fontSize: 10 }} tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`} />
                <Tooltip
                  cursor={{ fill: "rgba(249,115,22,0.06)" }}
                  contentStyle={{ borderRadius: 14, border: "1px solid #EFE6DC", fontSize: 12, fontWeight: 700 }}
                  formatter={(v: number | string) => rupee(Number(v))}
                />
                <Bar dataKey="value" radius={[8, 8, 8, 8]} isAnimationActive={false}>
                  {s.weeklySales.map((point, i) => (
                    <Cell key={point.day} fill={i === s.weeklySales.length - 1 ? "#F4657A" : "#FFD2B5"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title="Payments by method" subtitle="Collected in this demo period">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={methodData} margin={{ top: 8, right: 4, bottom: 0, left: -18 }} barCategoryGap="40%">
                <XAxis dataKey="method" tickLine={false} axisLine={false} tick={{ fill: "#554A42", fontSize: 12, fontWeight: 700 }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: "#CBC2BA", fontSize: 10 }} tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`} />
                <Tooltip
                  cursor={{ fill: "rgba(36,28,23,0.04)" }}
                  contentStyle={{ borderRadius: 14, border: "1px solid #EFE6DC", fontSize: 12, fontWeight: 700 }}
                  formatter={(v: number | string) => [rupee(Number(v)), "Collected"]}
                />
                <Bar dataKey="value" fill="#241C17" radius={[8, 8, 8, 8]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
      </div>

      <SectionCard title="Most popular dishes" subtitle="By revenue across all orders in the demo period" className="mt-5">
        {topDishes.length === 0 ? (
          <p className="text-sm text-ink-500">No orders recorded yet.</p>
        ) : (
          <div className="divide-y divide-line/60">
            {topDishes.map((d, idx) => (
              <div key={d.name} className="py-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-cream-100 text-[11px] font-extrabold text-ink-500">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold">{d.name}</div>
                      <div className="text-[11px] text-ink-500">{d.qty} sold</div>
                    </div>
                  </div>
                  <div className="shrink-0 text-sm font-extrabold">{rupee(d.revenue)}</div>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-cream-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-brand-400 to-coral-500"
                    style={{ width: `${Math.max(6, Math.round((d.revenue / maxDishRevenue) * 100))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <p className="mt-4 text-xs text-ink-400">
        Figures are calculated live from the demo order and payment records. Comparisons use the seeded
        seven-day sales series.
      </p>
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="card p-5">
      <div className="text-[11px] font-semibold text-ink-500">{label}</div>
      <div className="num mt-1 text-2xl">{value}</div>
    </div>
  );
}
