import { useAuth } from "@/api/client";
import { Link, useNavigate } from "react-router-dom";


import {


  IndianRupee, ReceiptText, Grid3X3, TrendingUp, Plus, UserPlus, ArrowRight,


  CircleCheck, BadgeIndianRupee, Sparkles, ChefHat, ArrowUpRight, ArrowDownRight,


} from "lucide-react";


import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";


import { PageHeader, StatCard, HUE_BG } from "@/components/common/ui";


import { useProductStore as useStore, currentStaffId, isLive, tableDisplay } from "@/store/useProductStore";


import { rupee, timeOfDayGreeting, timeAgo, STATUS_DOT, STATUS_LABEL, ORDER_LABEL } from "@/utils/format";


import type { ActivityKind } from "@/types";





const ACT_ICON: Record<ActivityKind, React.ReactNode> = {


  NEW_ORDER: <Plus className="h-4 w-4 text-blue-600" />,


  BILL_REQUEST: <BadgeIndianRupee className="h-4 w-4 text-violet-600" />,


  WAITER_CALL: <span className="text-sm font-extrabold text-amber-600">!</span>,


  PAYMENT: <CircleCheck className="h-4 w-4 text-mint-500" />,


  CLEANED: <Sparkles className="h-4 w-4 text-mint-500" />,


  STAFF: <UserPlus className="h-4 w-4 text-brand-700" />,


};





const ACT_BG: Record<ActivityKind, string> = {


  NEW_ORDER: "bg-blue-50",


  BILL_REQUEST: "bg-violet-50",


  WAITER_CALL: "bg-amber-50",


  PAYMENT: "bg-mint-50",


  CLEANED: "bg-mint-50",


  STAFF: "bg-brand-50",


};





export default function OwnerDashboard() {


  const nav = useNavigate();


  const s = useStore();
 const identity = useAuth(state => state.user);


  const sales = s.weeklySales;


  const last = sales[6].value;


  const prev = sales[5].value;


  const deltaPct = prev ? Math.round(((last - prev) / prev) * 100) : 0;


  const deltaDown = deltaPct < 0;


  const weekTotal = sales.reduce((a, b) => a + b.value, 0);


  const tables = s.tables.slice(0, 12);


  const inUse = s.tablesInUse();


  const freeTables = s.tables.filter((t) => t.status === "FREE").length;


  const activeOrders = s.orders.filter((o) => !["SERVED", "CANCELLED"].includes(o.status));


  const busiest = [...s.weeklySales].sort((a, b) => b.value - a.value)[0];





  return (


    <div className="mx-auto max-w-[1240px]">


      <PageHeader


        eyebrow="Today at a glance"


        title={`${timeOfDayGreeting()}, ${isLive() ? identity?.name ?? "Owner" : "Arnav"}`}


        subtitle={`Here's how ${isLive() ? identity?.restaurantName ?? "your restaurant" : "The Garden Table"} is running right now.`}


        action={


          <>


            <Link to="/owner/floor" className="btn-outline">


              <Grid3X3 className="h-4 w-4" /> Live floor


            </Link>


            <button className="btn-dark" onClick={() => nav("/owner/orders")}>


              <ReceiptText className="h-4 w-4" /> View orders


            </button>


          </>


        }


      />





      {/* KPI cards */}


      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">


        <StatCard


          icon={<IndianRupee className="h-[18px] w-[18px]" />}


          label="Today's sales"


          value={rupee(s.todaySales())}


          sub={


            <span


              className={`inline-flex items-center gap-1 text-xs font-bold ${


                deltaDown ? "text-coral-600" : "text-mint-700"


              }`}


            >


              {deltaDown ? <ArrowDownRight className="h-3.5 w-3.5" /> : <ArrowUpRight className="h-3.5 w-3.5" />}


              {isLive() ? (prev ? `${Math.abs(deltaPct)}% vs. yesterday` : "No previous-day comparison") : `${Math.abs(deltaPct)}% vs. last week`}


            </span>


          }


        />


        <StatCard


          icon={<ReceiptText className="h-[18px] w-[18px]" />}


          label="Orders today"


          value={s.ordersToday()}


          sub={`${activeOrders.length} orders being prepared`}


          tone="blue"


        />


        <StatCard


          icon={<Grid3X3 className="h-[18px] w-[18px]" />}


          label="Tables in use"


          value={`${inUse} / ${s.tables.length}`}


          sub={`${freeTables} tables ready to seat`}


          tone="green"


        />


        <StatCard


          icon={<TrendingUp className="h-[18px] w-[18px]" />}


          label="Average bill"


          value={rupee(s.avgBill())}


          sub="Across today's orders"


          tone="purple"


        />


      </div>





      {/* Revenue + chart */}


      <div className="mt-5 grid gap-5 lg:grid-cols-3">


        <div className="gradient-warm relative overflow-hidden rounded-3xl p-6 text-white shadow-[0_24px_48px_-28px_rgba(244,101,122,0.8)]">


          <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/15 blur-2xl" aria-hidden />


          <div className="relative">


            <div className="flex items-center justify-between">


              <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-white/75">This week</span>


              <span className="rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide">


                {isLive() ? "Recorded cash/card payments" : `${deltaPct > 0 ? "+" : ""}${deltaPct}% vs. last week`}


              </span>


            </div>


            <div className="num mt-3 text-[34px] leading-none">{rupee(weekTotal)}</div>


            <div className="mt-1 text-xs font-semibold text-white/80">


              Best day {busiest.day} · {rupee(busiest.value)}


            </div>





            <div className="mt-4 h-[92px]">


              <ResponsiveContainer width="100%" height="100%">


                <BarChart data={sales} margin={{ top: 4, right: 0, bottom: 0, left: 0 }} barCategoryGap="28%">


                  <XAxis dataKey="day" hide />


                  <Tooltip


                    cursor={{ fill: "rgba(255,255,255,0.12)" }}


                    contentStyle={{ borderRadius: 12, border: "none", fontSize: 12, fontWeight: 700, color: "#241C17" }}


                    formatter={(v: number | string) => [rupee(Number(v)), "Sales"]}


                  />


                  <Bar dataKey="value" radius={[6, 6, 6, 6]} isAnimationActive={false}>


                    {sales.map((point, i) => (


                      <Cell key={point.day} fill={i === sales.length - 1 ? "#FFFFFF" : "rgba(255,255,255,0.42)"} />


                    ))}


                  </Bar>


                </BarChart>


              </ResponsiveContainer>


            </div>





            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/25 pt-4 text-xs">


              <div>


                <div className="text-white/70">Collected today</div>


                <div className="mt-0.5 text-base font-extrabold">{rupee(s.collectedToday())}</div>


              </div>


              <div>


                <div className="text-white/70">Open requests</div>


                <div className="mt-0.5 text-base font-extrabold">{s.openRequests().length}</div>


              </div>


            </div>


          </div>


        </div>





        <div className="card p-5 md:p-6 lg:col-span-2">


          <div className="flex flex-wrap items-start justify-between gap-3">


            <div>


              <h2 className="section-title">Revenue overview</h2>


              <p className="mt-0.5 text-sm text-ink-500">Your sales across the last 7 days</p>


            </div>


            <span className="rounded-full border border-line bg-cream-50 px-3 py-1.5 text-[11px] font-bold text-ink-500">


              Last 7 days


            </span>


          </div>


          <div className="mt-4 flex items-end gap-3">


            <div className="num text-[32px] leading-none">{rupee(weekTotal)}</div>


            <span


              className={`mb-0.5 inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-extrabold ${


                deltaDown ? "bg-coral-50 text-coral-600" : "bg-mint-50 text-mint-700"


              }`}


            >


              {deltaDown ? <ArrowDownRight className="h-3 w-3" /> : <ArrowUpRight className="h-3 w-3" />}


              {isLive() ? (prev ? `${Math.abs(deltaPct)}% vs. yesterday` : "No previous-day comparison") : `${Math.abs(deltaPct)}% vs. last week`}


            </span>


          </div>


          <div className="mt-4 h-[210px]">


            <ResponsiveContainer width="100%" height="100%">


              <BarChart data={sales} margin={{ top: 8, right: 4, bottom: 0, left: -20 }} barCategoryGap="34%">


                <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: "#A79C94", fontSize: 11, fontWeight: 600 }} />


                <YAxis tickLine={false} axisLine={false} tick={{ fill: "#CBC2BA", fontSize: 10 }} tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`} />


                <Tooltip


                  cursor={{ fill: "rgba(249,115,22,0.06)" }}


                  contentStyle={{ borderRadius: 14, border: "1px solid #EFE6DC", fontSize: 12, fontWeight: 700 }}


                  formatter={(v: number | string) => [rupee(Number(v)), "Sales"]}


                />


                <Bar dataKey="value" radius={[8, 8, 8, 8]} isAnimationActive={false}>


                  {sales.map((point, i) => (


                    <Cell key={point.day} fill={i === sales.length - 1 ? "url(#barGradient)" : "#FFE1CC"} />


                  ))}


                </Bar>


                <defs>


                  <linearGradient id="barGradient" x1="0" y1="0" x2="1" y2="1">


                    <stop offset="0%" stopColor="#FF9463" />


                    <stop offset="100%" stopColor="#F4657A" />


                  </linearGradient>


                </defs>


              </BarChart>


            </ResponsiveContainer>


          </div>


        </div>


      </div>





      {/* Floor + activity */}


      <div className="mt-5 grid gap-5 lg:grid-cols-3">


        <div className="card p-5 md:p-6 lg:col-span-2">


          <div className="flex flex-wrap items-start justify-between gap-3">


            <div>


              <h2 className="section-title">Floor at a glance</h2>


              <p className="mt-0.5 text-sm text-ink-500">First 12 tables · tap to open the floor map</p>


            </div>


            <div className="flex items-center gap-3">


              <span className="chip-green">{inUse} in use</span>


              <Link to="/owner/floor" className="text-sm font-bold text-brand-700 hover:underline">


                All {s.tables.length} tables


              </Link>


            </div>


          </div>





          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">


            {tables.map((t) => (


              <Link


                key={t.id}


                to="/owner/floor"


                className="group flex items-center justify-between rounded-2xl border border-line/80 bg-cream-50 px-3.5 py-3 transition hover:border-brand-200 hover:bg-white hover:shadow-card"


              >


                <div>


                  <div className="text-sm font-extrabold">{t.label ?? t.id}</div>


                  <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-ink-500">


                    <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[t.status]}`} />


                    {STATUS_LABEL[t.status]}


                  </div>


                </div>


                <span className="text-[11px] font-bold text-ink-400 transition group-hover:text-brand-700">


                  {t.guests ? `${t.guests}p` : `${t.seats}s`}


                </span>


              </Link>


            ))}


          </div>





          <div className="mt-4 flex items-center justify-between rounded-2xl bg-cream-100 px-4 py-3 text-xs text-ink-500">


            <span>Tip: keep statuses current so the kitchen and waiters always know the next step.</span>


            <Link to="/owner/floor" className="hidden shrink-0 font-bold text-brand-700 hover:underline sm:block">


              Open floor map →


            </Link>


          </div>


        </div>





        <div className="card p-5 md:p-6">


          <div className="flex items-start justify-between">


            <div>


              <h2 className="section-title">Live activity</h2>


              <p className="mt-0.5 text-sm text-ink-500">What just happened</p>


            </div>


            <span className="flex h-2 w-2 rounded-full bg-mint-500" title="Live" />


          </div>


          <div className="mt-3 divide-y divide-line/70">


            {s.activity.slice(0, 5).map((a) => (


              <div key={a.id} className="flex items-start gap-3 py-3">


                <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${ACT_BG[a.kind]}`}>


                  {ACT_ICON[a.kind]}


                </span>


                <div className="min-w-0 flex-1">


                  <div className="text-[13px] font-bold leading-snug">{a.title}</div>


                  <div className="truncate text-xs text-ink-500">{a.detail}</div>


                </div>


                <div className="whitespace-nowrap pt-0.5 text-[10px] font-semibold text-ink-400">{timeAgo(a.at)}</div>


              </div>


            ))}


          </div>


        </div>


      </div>





      {/* Kitchen queue + quick actions */}


      <div className="mt-5 grid gap-5 lg:grid-cols-3">


        <div className="card p-5 md:p-6 lg:col-span-2">


          <div className="flex flex-wrap items-start justify-between gap-3">


            <div>


              <h2 className="section-title">Orders in progress</h2>


              <p className="mt-0.5 text-sm text-ink-500">Current restaurant orders</p>


            </div>


            <Link to="/owner/orders" className="btn-outline btn-sm">


              All orders <ArrowRight className="h-3.5 w-3.5" />


            </Link>


          </div>


          <div className="mt-4 divide-y divide-line/70">


            {activeOrders.slice(0, 4).map((o) => (


              <Link


                key={o.id}


                to={`/waiter/tables/${o.tableId}`}


                className="flex flex-wrap items-center gap-3 py-3 transition hover:bg-cream-50/70"


              >


                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cream-100 text-[11px] font-extrabold">


                  {isLive() ? tableDisplay(o.tableId) : o.tableId}


                </span>


                <div className="min-w-0 flex-1">


                  <div className="text-[13px] font-bold">#{o.id} · {o.items.length} items</div>


                  <div className="truncate text-xs text-ink-500">


                    {o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}


                  </div>


                </div>


                <span className="chip-neutral">{ORDER_LABEL[o.status]}</span>


              </Link>


            ))}


            {activeOrders.length === 0 && (


              <div className="py-6 text-center text-sm text-ink-500">No orders in progress right now.</div>


            )}


          </div>


        </div>





        <div className="card p-5 md:p-6">


          <h2 className="section-title">Quick actions</h2>


          <p className="mt-0.5 text-sm text-ink-500">Common tasks, one tap away</p>


          <div className="mt-4 grid grid-cols-2 gap-2.5">


            <QuickAction icon={<Plus className="h-4 w-4" />} title="Add dish" onClick={() => nav("/owner/menu")} />


            <QuickAction icon={<UserPlus className="h-4 w-4" />} title="Invite staff" onClick={() => nav("/owner/team")} />


            <QuickAction icon={<ReceiptText className="h-4 w-4" />} title="Create bill" onClick={() => nav("/owner/billing")} />


            {!isLive() && <QuickAction icon={<ChefHat className="h-4 w-4" />} title="Kitchen" onClick={() => nav("/kitchen/orders")} />}


          </div>


          <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-brand-50 p-3.5 text-xs text-brand-900">


            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />


            <span>Mark dishes sold out to remove them from the live guest menu instantly.</span>


          </div>


        </div>


      </div>


    </div>


  );


}





function QuickAction({ icon, title, onClick }: { icon: React.ReactNode; title: string; onClick: () => void }) {


  return (


    <button


      onClick={onClick}


      className="flex flex-col gap-2 rounded-2xl border border-line/80 bg-cream-50 p-3.5 text-left transition hover:border-brand-200 hover:bg-white hover:shadow-card"


    >


      <span className={`flex h-8 w-8 items-center justify-center rounded-xl ${HUE_BG.orange} text-brand-700`}>{icon}</span>


      <span className="text-xs font-bold text-ink-900">{title}</span>


    </button>


  );


}


