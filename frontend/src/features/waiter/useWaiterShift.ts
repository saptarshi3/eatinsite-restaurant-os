import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/api/client";
import { get, type Shift } from "@/features/phase2/api";

export function useWaiterShift() {
  const auth = useAuth();
  const live = auth.mode === "live" && Boolean(auth.user?.userId);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [loading, setLoading] = useState(live);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!live) {
      setShifts([]);
      setLoading(false);
      setError("");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const data = await get<Shift[]>("/api/shifts");
      setShifts(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Shift status unavailable");
    } finally {
      setLoading(false);
    }
  }, [live, auth.user?.userId]);

  useEffect(() => {
    void load();
  }, [load]);

  const myShifts = auth.user?.userId
    ? shifts.filter((s) => !s.waiter_id || s.waiter_id === auth.user?.userId)
    : shifts;
  const activeShift = myShifts.find((s) => !s.ended_at) ?? null;

  return { shifts: myShifts, activeShift, loading, error, reload: load };
}
