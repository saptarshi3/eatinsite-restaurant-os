import { useAuth } from "@/api/client";
import { LiveInviteTools, PrivateDocumentButton } from "@/features/live/LiveTools";
import { useState } from "react";
import { UserPlus, FileText, Ban, Play, Wallet, Clock4, ShieldCheck } from "lucide-react";
import { PageHeader, Modal, EmptyState } from "@/components/common/ui";
import { useProductStore as useStore, currentStaffId, isLive, tableDisplay } from "@/store/useProductStore";
import { rupee, timeAgo } from "@/utils/format";

export default function Team() {
  const s = useStore();
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const pending = s.pendingApplications();
  const active = s.activeStaff();
  const collected = s.collectedToday();
  const paidCount = s.payments.filter((p) => p.status === "PAID").length;
  const recentPayments = [...s.payments].sort((a, b) => b.at - a.at).slice(0, 6);

  return (
    <div className="mx-auto max-w-[1240px]">
      <PageHeader
        eyebrow="People & payroll"
        title="Team & payments"
        subtitle="Approve your staff and keep track of every payment."
        action={
          <button className="btn-primary" onClick={() => setInviteOpen(true)}>
            <UserPlus className="h-4 w-4" /> Invite staff
          </button>
        }
      />

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Summary icon={<Clock4 className="h-4 w-4" />} tone="bg-amber-50 text-amber-600" value={pending.length} label="Waiting for approval" />
        <Summary icon={<ShieldCheck className="h-4 w-4" />} tone="bg-mint-50 text-mint-700" value={active.length} label="Active team members" />
        <Summary icon={<Wallet className="h-4 w-4" />} tone="bg-violet-50 text-violet-600" value={rupee(collected)} label="Collected today" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div className="flex flex-col gap-5">
          {/* people to review */}
          <section className="card p-5 md:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="section-title">People to review</h2>
                <p className="mt-0.5 text-sm text-ink-500">Check each registration before giving access.</p>
              </div>
              {pending.length > 0 && <span className="chip-amber">{pending.length} pending</span>}
            </div>

            <div className="mt-4 flex flex-col gap-3">
              {pending.map((u) => (
                <div key={u.id} className="rounded-2xl border border-line/80 bg-cream-50 p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-extrabold text-blue-700">
                      {initials(u.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold">{u.name}</div>
                      <div className="text-[11px] text-ink-500">
                        Waiter · applied {u.appliedAt ? timeAgo(u.appliedAt) : "recently"}
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="chip-green">Document received</span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600">
                          <FileText className="h-3 w-3" /> {isLive() ? <PrivateDocumentButton id={u.id} label={u.docName} /> : u.docName}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2.5">
                    <button className="btn-dark btn-sm justify-center" onClick={() => s.approveApplication(u.id)}>
                      Approve
                    </button>
                    <button
                      className="btn-outline btn-sm justify-center text-coral-600"
                      onClick={() => setRejecting(u.id)}
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
              {pending.length === 0 && (
                <EmptyState
                  icon={<UserPlus className="h-5 w-5" />}
                  title="No pending applications"
                  note="New waiter registrations from /waiter/onboarding appear here."
                />
              )}
            </div>
          </section>

          {/* active team */}
          <section className="card p-5 md:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="section-title">Active team</h2>
                <p className="mt-0.5 text-sm text-ink-500">Everyone with access right now</p>
              </div>
              <span className="chip-green">{active.length} active</span>
            </div>
            <div className="mt-3 divide-y divide-line/60">
              {active.map((u) => (
                <div key={u.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[11px] font-extrabold text-brand-800">
                      {initials(u.name)}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold">
                        {u.name}
                        <span className="ml-1.5 text-[10px] font-bold uppercase tracking-wide text-ink-400">{u.role}</span>
                      </div>
                      <div className="truncate text-[11px] text-ink-500">{u.phone} · {u.shift} shift</div>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    {u.status === "ACTIVE" && (u.role === "waiter" || isLive() && useAuth.getState().user?.role==="OWNER" && ["manager","cashier"].includes(u.role)) && (
                      <button className="btn-outline btn-sm" onClick={() => s.suspendStaff(u.id)}>
                        <Ban className="h-3.5 w-3.5" /> Suspend
                      </button>
                    )}
                    {!isLive() && u.status === "SUSPENDED" && (
                      <button className="btn-primary btn-sm" onClick={() => s.reactivateStaff(u.id)}>
                        <Play className="h-3.5 w-3.5" /> Reactivate
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* payments */}
        <section className="card h-fit p-5 md:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="section-title">Recent payments</h2>
              <p className="mt-0.5 text-sm text-ink-500">Every payment is recorded against its bill.</p>
            </div>
            <span className="chip-green">Today</span>
          </div>

          <div className="gradient-warm mt-4 rounded-2xl p-5 text-white">
            <div className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-white/75">Total collected today</div>
            <div className="num mt-1 text-[30px] leading-none">{rupee(collected)}</div>
            <div className="mt-2 text-xs font-semibold text-white/80">{paidCount} successful payments</div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[420px] text-sm">
              <thead>
                <tr className="text-left text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink-400">
                  <th className="pb-2">Table</th>
                  <th className="pb-2">Method</th>
                  <th className="pb-2">Amount</th>
                  <th className="pb-2">Status</th>
                  <th className="pb-2"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {recentPayments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 font-bold">{isLive() ? tableDisplay(p.tableId) : p.tableId}</td>
                    <td className="py-3 text-ink-700">{p.method}</td>
                    <td className="py-3 font-semibold">{rupee(p.amount)}</td>
                    <td className="py-3">
                      <span className={p.status === "PAID" ? "chip-green" : "chip-amber"}>
                        {p.status === "PAID" ? "Paid" : "Pending"}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      {p.status === "PENDING" && (
                        <button className="btn-outline btn-sm" onClick={() => s.recordCounterPayment(p.billId)}>
                          Record cash
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button className="btn-outline mt-4 w-full" onClick={() => setInviteOpen(true)}>
            Record a cash or counter payment
          </button>
        </section>
      </div>

      {/* reject modal */}
      <Modal open={!!rejecting} onClose={() => setRejecting(null)} title="Reject application">
        <label className="field-label">Reason</label>
        <textarea
          className="input mt-2"
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="e.g. Documents could not be verified"
        />
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button className="btn-outline" onClick={() => setRejecting(null)}>Cancel</button>
          <button
            className="btn-danger"
            onClick={() => {
              if (rejecting) s.rejectApplication(rejecting, reason || "Application rejected by owner");
              setRejecting(null);
              setReason("");
            }}
          >
            Reject
          </button>
        </div>
      </Modal>

      {/* invite modal */}
      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title="Invite a team member">
        {isLive() ? <LiveInviteTools /> : <>
        <p className="text-sm text-ink-500">
          Share the waiter registration link with your new team member. Their application will appear
          above for approval.
        </p>
        <div className="mt-4 rounded-2xl bg-cream-50 p-4 text-sm">
          <div className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-ink-400">Registration link</div>
          <code className="mt-1 block font-bold text-brand-700">/waiter/onboarding</code>
          <div className="mt-3 text-[10px] font-extrabold uppercase tracking-[0.14em] text-ink-400">Invite code</div>
          <code className="mt-1 block font-bold text-brand-700">GARDEN-TBL</code>
        </div>
        <button className="btn-primary mt-5 w-full" onClick={() => setInviteOpen(false)}>Done</button>
        </>}
      </Modal>
    </div>
  );
}

function Summary({
  icon,
  tone,
  value,
  label,
}: {
  icon: React.ReactNode;
  tone: string;
  value: number | string;
  label: string;
}) {
  return (
    <div className="card flex items-center gap-3.5 p-5">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${tone}`}>{icon}</span>
      <div>
        <div className="num text-2xl leading-none">{value}</div>
        <div className="mt-1 text-[11px] font-semibold text-ink-500">{label}</div>
      </div>
    </div>
  );
}

function initials(name: string) {
  return name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
}
