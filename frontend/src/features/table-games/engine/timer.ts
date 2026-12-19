/** Absolute-deadline timer helpers. No interval counting, so background tabs stay accurate. */

export function remainingMs(deadline: number | null | undefined, now = Date.now()): number {
  if (!deadline) return 0;
  return Math.max(0, deadline - now);
}

export function isExpired(deadline: number | null | undefined, now = Date.now()): boolean {
  if (!deadline) return false;
  return now >= deadline;
}

/** Whole seconds left, rounded up so a 60s timer starts at "60". */
export function remainingSeconds(deadline: number | null | undefined, now = Date.now()): number {
  if (!deadline) return 0;
  return Math.ceil(remainingMs(deadline, now) / 1000);
}

export function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function timerToken(kind: string, roundIndex: number, extra = 0): string {
  return `${kind}:${roundIndex}:${extra}`;
}

/** Deterministic speed bonus: max points at the earliest possible answer, 0 when the window closes. */
export function speedBonus(submittedAt: number, windowStart: number, windowMs: number, max: number): number {
  if (windowMs <= 0) return 0;
  const elapsed = Math.max(0, submittedAt - windowStart);
  const ratio = 1 - Math.min(1, elapsed / windowMs);
  return Math.max(0, Math.round(max * ratio));
}
