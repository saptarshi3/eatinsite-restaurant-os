import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader, SectionCard } from "@/components/common/ui";
import { useProductStore as useStore } from "@/store/useProductStore";
import { rupee } from "@/utils/format";

const PRIMARY_BLUE = "#1D4ED8";
const MUTED_SLATE = "#CBD5E1";
const GRID_COLOR = "#E2E5EB";
const AXIS_COLOR = "#656B7A";

export default function Reports() {
  const s = useStore();

  const methodData = ["UPI", "Cash", "Card"].map((m) => {
    const matches = s.payments.filter((p) => p.status === "PAID" && p.method === m);
    return {
      method: m,
      count: matches.length,
      value: matches.reduce((a, p) => a + p.amount, 0),
    };
  });
  const totalMethodPaid = methodData.reduce((a, m) => a + m.value, 0);
  const topMethodValue = Math.max(...methodData.map((m) => m.value), 0);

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
    <div className="mx-auto max-w-[1440px]">
      <PageHeader
        title="Reports"
        subtitle="Sales, payment split, and top dishes calculated from recorded orders."
      />

      {/* KPI summary strip */}
      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Revenue this week" value={rupee(weekTotal)} />
        <Kpi label="Orders recorded" value={s.orders.length} />
        <Kpi label="Average bill" value={rupee(s.avgBill())} />
        <Kpi label="Collected today" value={rupee(s.collectedToday())} />
      </div>

      {/* Primary analytics row */}
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <SectionCard
          title="Sales this week"
          subtitle={`Total ${rupee(weekTotal)}`}
          action={
            <div className="flex shrink-0 items-center gap-3 text-xs text-ink-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm bg-brand-600" />
                Latest
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm bg-[#CBD5E1]" />
                Prior days
              </span>
            </div>
          }
        >
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={s.weeklySales}
                margin={{ top: 8, right: 4, bottom: 0, left: -16 }}
                barCategoryGap="34%"
              >
                <CartesianGrid vertical={false} stroke={GRID_COLOR} strokeDasharray="3 3" />
                <XAxis
                  dataKey="day"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: AXIS_COLOR, fontSize: 12, fontWeight: 500 }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: AXIS_COLOR, fontSize: 11 }}
                  tickFormatter={(v) => {
                    const n = Number(v);
                    if (n >= 1000) return `₹${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k`;
                    return `₹${n}`;
                  }}
                />
                <Tooltip
                  cursor={{ fill: "rgba(29,78,216,0.05)" }}
                  contentStyle={{
                    borderRadius: 8,
                    border: "1px solid #E2E5EB",
                    backgroundColor: "#FFFFFF",
                    fontSize: 12,
                    fontWeight: 500,
                    boxShadow: "none",
                  }}
                  formatter={(v: number | string) => [rupee(Number(v)), "Sales"]}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]} isAnimationActive={false}>
                  {s.weeklySales.map((point, i) => (
                    <Cell
                      key={point.day}
                      fill={i === s.weeklySales.length - 1 ? PRIMARY_BLUE : MUTED_SLATE}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard
          title="Payments by method"
          subtitle={`Total paid ${rupee(totalMethodPaid)}`}
        >
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={methodData}
                margin={{ top: 8, right: 4, bottom: 0, left: -16 }}
                barCategoryGap="42%"
              >
                <CartesianGrid vertical={false} stroke={GRID_COLOR} strokeDasharray="3 3" />
                <XAxis
                  dataKey="method"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: AXIS_COLOR, fontSize: 12, fontWeight: 500 }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: AXIS_COLOR, fontSize: 11 }}
                  tickFormatter={(v) => {
                    const n = Number(v);
                    if (n >= 1000) return `₹${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k`;
                    return `₹${n}`;
                  }}
                />
                <Tooltip
                  cursor={{ fill: "rgba(29,78,216,0.05)" }}
                  contentStyle={{
                    borderRadius: 8,
                    border: "1px solid #E2E5EB",
                    backgroundColor: "#FFFFFF",
                    fontSize: 12,
                    fontWeight: 500,
                    boxShadow: "none",
                  }}
                  formatter={(v: number | string) => [rupee(Number(v)), "Collected"]}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]} isAnimationActive={false}>
                  {methodData.map((m) => (
                    <Cell
                      key={m.method}
                      fill={m.value === topMethodValue && m.value > 0 ? PRIMARY_BLUE : MUTED_SLATE}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 overflow-x-auto border-t border-line pt-3">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="text-left text-xs font-medium text-ink-500">
                  <th className="pb-2 font-medium">Method</th>
                  <th className="pb-2 text-right font-medium">Payments</th>
                  <th className="pb-2 text-right font-medium">Share</th>
                  <th className="pb-2 text-right font-medium">Collected</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {methodData.map((m) => {
                  const share =
                    totalMethodPaid > 0 ? Math.round((m.value / totalMethodPaid) * 100) : 0;
                  return (
                    <tr key={m.method}>
                      <td className="py-2 font-medium text-ink-900">{m.method}</td>
                      <td className="py-2 text-right tabular-nums text-ink-600">{m.count}</td>
                      <td className="py-2 text-right tabular-nums text-ink-600">{share}%</td>
                      <td className="py-2 text-right font-medium tabular-nums text-ink-900">
                        {rupee(m.value)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </SectionCard>
      </div>

      {/* Top dishes breakdown table */}
      <SectionCard
        title="Most popular dishes"
        subtitle="Ranked by revenue across recorded orders"
        className="mt-5"
        padded={false}
      >
        {topDishes.length === 0 ? (
          <p className="p-5 text-sm text-ink-500">No orders recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-line bg-cream-50 text-left text-xs font-medium text-ink-500">
                  <th className="w-12 py-2.5 pl-5 pr-2 font-medium">#</th>
                  <th className="px-3 py-2.5 font-medium">Dish</th>
                  <th className="px-3 py-2.5 text-right font-medium">Qty sold</th>
                  <th className="w-48 px-3 py-2.5 font-medium">Relative share</th>
                  <th className="py-2.5 pl-3 pr-5 text-right font-medium">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {topDishes.map((d, idx) => {
                  const pct = Math.max(4, Math.round((d.revenue / maxDishRevenue) * 100));
                  return (
                    <tr key={d.name} className="transition-colors hover:bg-cream-50">
                      <td className="py-3 pl-5 pr-2 text-xs tabular-nums text-ink-500">
                        {idx + 1}
                      </td>
                      <td className="px-3 py-3 font-medium text-ink-900">{d.name}</td>
                      <td className="px-3 py-3 text-right tabular-nums text-ink-600">{d.qty}</td>
                      <td className="px-3 py-3">
                        <div className="h-1.5 overflow-hidden rounded-full bg-cream-100">
                          <div
                            className="h-full rounded-full bg-brand-600"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </td>
                      <td className="whitespace-nowrap py-3 pl-3 pr-5 text-right font-medium tabular-nums text-ink-900">
                        {rupee(d.revenue)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <p className="mt-4 text-xs text-ink-500">
        Figures are calculated live from recorded orders and payments. Weekly trend comparisons use
        the seeded seven-day sales series in demo mode.
      </p>
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="card p-4">
      <div className="text-xs font-medium text-ink-500">{label}</div>
      <div className="mt-1.5 text-[22px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-ink-900">
        {value}
      </div>
    </div>
  );
}
