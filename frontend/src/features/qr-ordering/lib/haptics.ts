/**
 * Triggers a subtle tactile vibration on supported mobile devices.
 * Respects reduced-motion preferences and fails silently on unsupported browsers.
 */
export function triggerHaptic(pattern: number | number[] = 8): void {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
  try {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (prefersReduced) return;
    if (typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore haptic permission/runtime errors
  }
}
