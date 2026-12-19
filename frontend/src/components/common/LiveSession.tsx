import { useRealtime, LiveConnectionContext, StaffConnectionState } from "@/features/phase2/realtime";
import { useEffect, useRef, type ReactNode } from "react";

import { Navigate, useLocation, useParams } from "react-router-dom";

import { restore, refresh, useAuth, demoMode } from "@/api/client";

import { useLiveData, reloadLive, resetLive, useProductStore, currentStaffId } from "@/store/useProductStore";

export function LiveProvider({ children }: { children: ReactNode }) {

 const auth = useAuth(); const location = useLocation(); const oldUser = useRef<string>();

 const connection = useRealtime({enabled:/^\/(owner|waiter|kitchen|cashier)/.test(location.pathname),onChange:()=>void reloadLive()});
 useEffect(() => { void restore(); }, []);

 useEffect(() => { const id = auth.user?.userId; if (oldUser.current !== id) { resetLive(); oldUser.current = id; } if (!id || auth.mode !== "live") return; const timer = setInterval(() => { void refresh().catch(() => useAuth.setState({ user: null, token: null })); }, 12 * 60 * 1000); return () => clearInterval(timer); }, [auth.user?.userId, auth.mode]);

 useEffect(() => { if (!auth.user || auth.mode !== "live" || !/^\/(owner|waiter|kitchen|cashier)/.test(location.pathname)) return; void reloadLive(); const timer = setInterval(() => { if (!document.hidden) void reloadLive(); }, 10000); return () => clearInterval(timer); }, [auth.user?.userId, auth.mode, location.pathname]);

 return <LiveConnectionContext.Provider value={connection}>{children}</LiveConnectionContext.Provider>;

}

export function StaffGate({ children, admin = false }: { children: ReactNode; admin?: boolean }) {

 const auth = useAuth();

 if (import.meta.env.DEV && auth.mode === "demo") return <>{children}</>;

 if (auth.restoring) return <p className="p-8 text-center">Checking staff session…</p>;

 if (!auth.user) return <Navigate to="/login" replace />;

 if (admin && !["OWNER","MANAGER"].includes(auth.user.role??"")) return <Navigate to={auth.user?.role==="CASHIER"?"/cashier":"/waiter/home"} replace />;

 return <>{children}</>;

}

export function AssignedTableGate({ children }: { children: ReactNode }) {

 const { tableId = "" } = useParams(); const s = useProductStore(); const auth = useAuth(); const ready = useLiveData(v => v.ready);

 if (auth.mode === "live" && !ready) return <p className="p-8 text-center">Loading assigned table…</p>;

 if (auth.mode === "live" && auth.user?.role === "WAITER" && s.tableById(tableId)?.waiterId !== currentStaffId()) return <p className="card m-8 p-6">Detailed service is available only for your assigned tables. Open Requests to acknowledge other assigned help requests.</p>;

 return <>{children}</>;

}

export function LiveStatus() {

 const auth = useAuth(); const data = useLiveData(); const route=useLocation();

 if (auth.mode !== "live" || !auth.user || !/^\/(owner|waiter|kitchen|cashier)/.test(route.pathname)) return null;

 return <div className="mb-4 rounded-2xl border border-line bg-white p-3 text-xs" role="status"><div className="flex flex-wrap items-center justify-between gap-2"><span>{data.busy ? "Saving to restaurant…" : data.loading && !data.ready ? "Loading restaurant…" : `Live restaurant · polling fallback every 10 seconds${data.updatedAt ? ` · updated ${new Date(data.updatedAt).toLocaleTimeString()}` : ""}`}</span><button className="font-bold text-brand-700" onClick={() => void reloadLive()}>Refresh</button></div><StaffConnectionState/>{data.error && <div className="mt-2 text-coral-700" role="alert">{data.error} <button className="underline" onClick={() => useLiveData.setState({ error: "" })}>Dismiss</button></div>}</div>;

}

export function DeferredLive({ children }: { children: ReactNode }) { const mode = useAuth(s => s.mode); return mode === "live" ? <div className="card p-6">This feature belongs to a later milestone. Current live operations are available in Floor, Menu, Team, Orders and Billing.</div> : <>{children}</>; }

