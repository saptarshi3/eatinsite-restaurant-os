import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { EmptyState, SectionCard } from "@/components/common/ui";
import { crmApi } from "../api";
import {
  computeDateRange,
  displayCustomerName,
  formatBp,
  formatCompactPaise,
  formatDateTime,
  formatPaise,
  formatShortDay,
  type DatePreset,
  type DateRange,
} from "../format";
import type { CrmOverviewDto } from "../types";
import { DateRangeControls, ErrorAlert, LoadingPanel } from "./CrmUi";

export function OverviewTab() {
  const [preset, setPreset] = useState<DatePreset>("30d");
  const [range, setRange] = useState<DateRange>(() => computeDateRange("30d"));
  const [inactiveDays, setInactiveDays] = useState(30);
  const [data, setData] = useState<CrmOverviewDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await crmApi.overview({
        from: range.from,
        to: range.to,
        inactiveDays,
      });
      setData(res);
    } catch (e) {
      setError((e as Error).message || "Failed to load CRM overview");
    } finally {
      setLoading(false);
    }
  }, [range.from, range.to, inactiveDays]);

  useEffect(() => {
    void load();
  }, [load]);

  const handlePreset = (next: DatePreset) => {
    setPreset(next);
    if (next !== "custom") {
      setRange(computeDateRange(next, new Date(), data?.timezone));
    }
  };

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <DateRangeControls
          preset={preset}
          range={range}
          onPresetChange={handlePreset}
          onCustomChange={setRange}
          inactiveDays={inactiveDays}
          onInactiveDaysChange={setInactiveDays}
        />
        {data && (
          <p className="mt-3 text-xs text-ink-500">
            Showing <span className="font-medium text-ink-700">{data.from}</span> to{" "}
            <span className="font-medium text-ink-700">{data.to}</span> · Restaurant timezone:{" "}
            <span className="font-medium text-ink-700">{data.timezone}</span> · Anonymous QR
            sessions are excluded from customer identity metrics.
          </p>
        )}
      </div>

      {error && <ErrorAlert message={error} onRetry={() => void load()} />}
      {loading && !data && <LoadingPanel label="Loading customer analytics…" />}

      {data && (
        <>
          {/* Revenue Attribution Strip */}
          <div className="card grid grid-cols-1 divide-y divide-line overflow-hidden md:grid-cols-3 md:divide-x md:divide-y-0">
            <div className="p-4">
              <div className="text-xs font-medium text-ink-500">
                Total restaurant revenue (all paid bills)
              </div>
              <div className="mt-1.5 text-2xl font-semibold leading-none tracking-[-0.02em] text-ink-900 tabular-nums">
                {formatPaise(data.totalRestaurantRevenuePaise)}
              </div>
              <div className="mt-2 text-xs text-ink-500">
                Includes both identifiable and anonymous walk-in/QR bills
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs font-medium text-brand-700">
                Identifiable customer revenue (attributed)
              </div>
              <div className="mt-1.5 text-2xl font-semibold leading-none tracking-[-0.02em] text-brand-700 tabular-nums">
                {formatPaise(data.attributedCustomerRevenuePaise)}
              </div>
              <div className="mt-2 text-xs text-ink-500 tabular-nums">
                {data.attributedBillCount} verified attributed{" "}
                {data.attributedBillCount === 1 ? "bill" : "bills"}
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs font-medium text-ink-500">
                Anonymous / unlinked revenue
              </div>
              <div className="mt-1.5 text-2xl font-semibold leading-none tracking-[-0.02em] text-ink-700 tabular-nums">
                {formatPaise(data.anonymousRevenuePaise)}
              </div>
              <div className="mt-2 text-xs text-ink-500">
                Not attributed to any customer profile
              </div>
            </div>
          </div>

          {/* Customer & Loyalty KPI Strip */}
          <div className="card grid grid-cols-2 divide-x divide-y divide-line overflow-hidden lg:grid-cols-4 lg:divide-y-0">
            <div className="p-4">
              <div className="text-xs font-medium text-ink-500">Identifiable customers</div>
              <div className="mt-1.5 text-2xl font-semibold leading-none text-ink-900 tabular-nums">
                {data.totalIdentifiableCustomers}
              </div>
              <div className="mt-2 text-xs text-ink-500 tabular-nums">
                {data.newCustomers} new · {data.returningCustomers} returning
              </div>
            </div>

            <div className="p-4">
              <div className="text-xs font-medium text-ink-500">Repeat rate & retention</div>
              <div className="mt-1.5 text-2xl font-semibold leading-none text-ink-900 tabular-nums">
                {formatBp(data.repeatCustomerRateBp)}
              </div>
              <div className="mt-2 text-xs text-ink-500 tabular-nums">
                Retention: {data.retentionRateBp != null ? formatBp(data.retentionRateBp) : "N/A"}
                {data.retentionNote ? ` · ${data.retentionNote}` : ""}
              </div>
            </div>

            <div className="p-4">
              <div className="text-xs font-medium text-ink-500">Attributed AOV & visits</div>
              <div className="mt-1.5 text-2xl font-semibold leading-none text-ink-900 tabular-nums">
                {formatPaise(data.averageOrderValuePaise)}
              </div>
              <div className="mt-2 text-xs text-ink-500 tabular-nums">
                Avg visits/customer: {String(data.averageVisitsPerCustomer)}
              </div>
            </div>

            <div className="p-4">
              <div className="text-xs font-medium text-ink-500">Positive points & inactivity</div>
              <div className="mt-1.5 text-2xl font-semibold leading-none text-ink-900 tabular-nums">
                {data.customersWithPositivePointsBalance} with points
              </div>
              <div className="mt-2 text-xs text-ink-500 tabular-nums">
                +{data.loyaltyPointsIssued} / −{data.loyaltyPointsRedeemed} pts ·{" "}
                {data.inactiveCustomers} inactive
              </div>
              <div className="mt-1 text-[11px] text-ink-400">
                Excludes enrolled 0-point accounts (no active/inactive account status in schema).
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-ink-200 bg-ink-50 px-3.5 py-2.5 text-xs text-ink-600">
            <span className="font-medium text-ink-800">Legacy KPI definitions:</span> These charts retain CRM.1 paid-bill attribution through loyalty earning, redemption or nomination. Customer profiles separately show CRM.2 session attribution, distinct transaction counts and financial totals, including customers without loyalty.
          </div>

          {/* Charts Grid (7 charts) */}
          <div className="grid gap-4 lg:grid-cols-2">
            {/* 1. New Customers Over Time */}
            <SectionCard
              title="New customers over time"
              subtitle="Identifiable customer profiles created per day"
            >
              {data.newCustomersOverTime.length === 0 ? (
                <EmptyState title="No new customers in range" note="Try expanding the date filter." />
              ) : (
                <div className="h-[240px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={data.newCustomersOverTime}
                      margin={{ top: 8, right: 8, bottom: 0, left: -12 }}
                    >
                      <CartesianGrid vertical={false} stroke="#E2E5EB" strokeDasharray="3 3" />
                      <XAxis
                        dataKey="day"
                        tickFormatter={formatShortDay}
                        tick={{ fill: "#656B7A", fontSize: 11 }}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fill: "#737A89", fontSize: 11 }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip labelFormatter={(v) => formatShortDay(String(v))} />
                      <Area
                        type="monotone"
                        dataKey="count"
                        name="New customers"
                        stroke="#1D4ED8"
                        fill="#1D4ED8"
                        fillOpacity={0.1}
                        strokeWidth={2}
                        isAnimationActive={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </SectionCard>

            {/* 2. New vs Returning Customers */}
            <SectionCard
              title="New vs returning customers"
              subtitle="Daily attributed visits split by customer status"
            >
              {data.newVsReturningOverTime.length === 0 ? (
                <EmptyState title="No customer visits in range" />
              ) : (
                <div className="h-[240px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.newVsReturningOverTime}
                      margin={{ top: 8, right: 8, bottom: 0, left: -12 }}
                    >
                      <CartesianGrid vertical={false} stroke="#E2E5EB" strokeDasharray="3 3" />
                      <XAxis
                        dataKey="day"
                        tickFormatter={formatShortDay}
                        tick={{ fill: "#656B7A", fontSize: 11 }}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fill: "#737A89", fontSize: 11 }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip labelFormatter={(v) => formatShortDay(String(v))} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar
                        dataKey="newCustomers"
                        name="New"
                        stackId="a"
                        fill="#1D4ED8"
                        radius={[0, 0, 0, 0]}
                        isAnimationActive={false}
                      />
                      <Bar
                        dataKey="returningCustomers"
                        name="Returning"
                        stackId="a"
                        fill="#0F766E"
                        radius={[4, 4, 0, 0]}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </SectionCard>

            {/* 3. Attributed vs Total Restaurant Revenue Over Time */}
            <SectionCard
              title="Attributed vs total restaurant revenue"
              subtitle="Clearly compares linked customer revenue against all paid revenue"
              className="lg:col-span-2"
            >
              {data.attributedRevenueOverTime.length === 0 ? (
                <EmptyState title="No paid revenue in range" />
              ) : (
                <div className="h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.attributedRevenueOverTime}
                      margin={{ top: 8, right: 8, bottom: 0, left: -4 }}
                    >
                      <CartesianGrid vertical={false} stroke="#E2E5EB" strokeDasharray="3 3" />
                      <XAxis
                        dataKey="day"
                        tickFormatter={formatShortDay}
                        tick={{ fill: "#656B7A", fontSize: 11 }}
                        tickLine={false}
                      />
                      <YAxis
                        tickFormatter={(v) => formatCompactPaise(Number(v))}
                        tick={{ fill: "#737A89", fontSize: 11 }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip
                        labelFormatter={(v) => formatShortDay(String(v))}
                        formatter={(value, name) => [formatPaise(Number(value)), String(name)]}
                      />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar
                        dataKey="totalRevenuePaise"
                        name="Total restaurant revenue"
                        fill="#CBD5E1"
                        radius={[4, 4, 0, 0]}
                        isAnimationActive={false}
                      />
                      <Bar
                        dataKey="attributedRevenuePaise"
                        name="Attributed customer revenue"
                        fill="#1D4ED8"
                        radius={[4, 4, 0, 0]}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </SectionCard>

            {/* 4. Top Customers */}
            <SectionCard
              title="Top customers"
              subtitle="Ranked by verified attributed spend"
            >
              {data.topCustomers.length === 0 ? (
                <EmptyState title="No attributed customer spend yet" />
              ) : (
                <div className="space-y-4">
                  <div className="h-[200px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={data.topCustomers.map((c) => ({
                          ...c,
                          label: displayCustomerName(c.fullName, c.normalizedPhone),
                        }))}
                        layout="vertical"
                        margin={{ top: 4, right: 16, bottom: 0, left: 16 }}
                      >
                        <CartesianGrid horizontal={false} stroke="#E2E5EB" strokeDasharray="3 3" />
                        <XAxis
                          type="number"
                          tickFormatter={(v) => formatCompactPaise(Number(v))}
                          tick={{ fill: "#737A89", fontSize: 11 }}
                          tickLine={false}
                        />
                        <YAxis
                          type="category"
                          dataKey="label"
                          width={110}
                          tick={{ fill: "#525866", fontSize: 11 }}
                          tickLine={false}
                          axisLine={false}
                        />
                        <Tooltip
                          formatter={(value) => [formatPaise(Number(value)), "Attributed spend"]}
                        />
                        <Bar
                          dataKey="totalSpendPaise"
                          fill="#1D4ED8"
                          radius={[0, 4, 4, 0]}
                          isAnimationActive={false}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="overflow-x-auto border-t border-line pt-3">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="text-ink-500">
                          <th className="pb-2 font-medium">Customer</th>
                          <th className="pb-2 text-right font-medium">Visits</th>
                          <th className="pb-2 text-right font-medium">Spend</th>
                          <th className="pb-2 text-right font-medium">Last visit</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {data.topCustomers.map((c) => (
                          <tr key={c.customerId}>
                            <td className="py-2 pr-2">
                              <Link
                                to={`/owner/customers/${encodeURIComponent(c.customerId)}`}
                                className="font-medium text-brand-700 hover:underline"
                              >
                                {displayCustomerName(c.fullName, c.normalizedPhone)}
                              </Link>
                              {c.fullName && (
                                <div className="text-[11px] text-ink-500">{c.normalizedPhone}</div>
                              )}
                            </td>
                            <td className="py-2 text-right tabular-nums text-ink-700">{c.visits}</td>
                            <td className="py-2 text-right font-medium tabular-nums text-ink-900">
                              {formatPaise(c.totalSpendPaise)}
                            </td>
                            <td className="py-2 pl-2 text-right text-ink-500">
                              {formatDateTime(c.lastVisitAt, data.timezone)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </SectionCard>

            {/* 5. Visit Frequency Distribution */}
            <SectionCard
              title="Visit frequency distribution"
              subtitle="Customers grouped by verified paid visit count"
            >
              {data.visitFrequencyDistribution.length === 0 ? (
                <EmptyState title="No visit data yet" />
              ) : (
                <div className="h-[240px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.visitFrequencyDistribution}
                      margin={{ top: 8, right: 8, bottom: 0, left: -12 }}
                    >
                      <CartesianGrid vertical={false} stroke="#E2E5EB" strokeDasharray="3 3" />
                      <XAxis dataKey="bucket" tick={{ fill: "#656B7A", fontSize: 11 }} tickLine={false} />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fill: "#737A89", fontSize: 11 }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip />
                      <Bar
                        dataKey="count"
                        name="Customers"
                        fill="#0F766E"
                        radius={[4, 4, 0, 0]}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </SectionCard>

            {/* 6. Loyalty Activity Over Time */}
            <SectionCard
              title="Loyalty activity over time"
              subtitle="Points issued vs redeemed per day"
            >
              {data.loyaltyActivityOverTime.length === 0 ? (
                <EmptyState title="No loyalty activity in range" />
              ) : (
                <div className="h-[240px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.loyaltyActivityOverTime}
                      margin={{ top: 8, right: 8, bottom: 0, left: -12 }}
                    >
                      <CartesianGrid vertical={false} stroke="#E2E5EB" strokeDasharray="3 3" />
                      <XAxis
                        dataKey="day"
                        tickFormatter={formatShortDay}
                        tick={{ fill: "#656B7A", fontSize: 11 }}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fill: "#737A89", fontSize: 11 }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip labelFormatter={(v) => formatShortDay(String(v))} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar
                        dataKey="pointsIssued"
                        name="Issued"
                        fill="#0F766E"
                        radius={[4, 4, 0, 0]}
                        isAnimationActive={false}
                      />
                      <Bar
                        dataKey="pointsRedeemed"
                        name="Redeemed"
                        fill="#D97706"
                        radius={[4, 4, 0, 0]}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </SectionCard>

            {/* 7. Inactivity Distribution */}
            <SectionCard
              title="Inactivity distribution"
              subtitle="Customers grouped by days since last verified visit"
            >
              {data.inactivityDistribution.length === 0 ? (
                <EmptyState title="No customer inactivity data" />
              ) : (
                <div className="h-[240px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.inactivityDistribution}
                      margin={{ top: 8, right: 8, bottom: 0, left: -12 }}
                    >
                      <CartesianGrid vertical={false} stroke="#E2E5EB" strokeDasharray="3 3" />
                      <XAxis dataKey="bucket" tick={{ fill: "#656B7A", fontSize: 11 }} tickLine={false} />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fill: "#737A89", fontSize: 11 }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip />
                      <Bar
                        dataKey="count"
                        name="Customers"
                        fill="#64748B"
                        radius={[4, 4, 0, 0]}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </SectionCard>
          </div>
        </>
      )}
    </div>
  );
}
