/**
 * Progressive, best-effort tactile feedback for touch interactions.
 * Android browsers may expose Vibration API. iOS Safari does not expose
 * a supported web Taptic Engine API, so it safely falls back to native
 * pressed-state styling without blocking or delaying the interaction.
 */
export type HapticKind = "tap" | "success" | "warning";
const patterns: Record<HapticKind, number | number[]> = {
  tap: 8,
  success: [12, 28, 18],
  warning: [18, 36, 18],
};
export function triggerHaptic(kind: HapticKind = "tap") {
  if (typeof window === "undefined" || typeof navigator === "undefined") return;
  try {
    if (window.matchMedia?.("(pointer: coarse)").matches !== true) return;
    if (window.localStorage.getItem("site-haptics") === "off") return;
    if (typeof navigator.vibrate === "function") navigator.vibrate(patterns[kind]);
  } catch { /* Optional enhancement: unsupported devices safely no-op. */ }
}
export function setHapticsEnabled(enabled: boolean) {
  try {
    if (typeof window !== "undefined") window.localStorage.setItem("site-haptics", enabled ? "on" : "off");
  } catch { /* Ignore unavailable storage. */ }
}
export function installGlobalHaptics() {
  if (typeof document === "undefined" || typeof navigator === "undefined") return;
  const onPointerUp = (event: PointerEvent) => {
    if (event.pointerType !== "touch" || event.button !== 0) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    const control = target.closest<HTMLElement>('button, a[href], [role="button"], [role="tab"], [role="switch"], [data-haptic="on"]');
    if (!control || control.hasAttribute("disabled") || control.getAttribute("aria-disabled") === "true") return;
    if (control.closest('[data-haptic="off"], [aria-hidden="true"]')) return;
    if (control instanceof HTMLAnchorElement && control.getAttribute("href")?.startsWith("#")) return;
    triggerHaptic("tap");
  };
  const onChange = (event: Event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement) || !target.matches("input, select, textarea, [role='checkbox'], [role='radio'], [role='switch']")) return;
    if (!target.closest('[data-haptic="off"]')) triggerHaptic("tap");
  };
  document.addEventListener("pointerup", onPointerUp, { passive: true });
  document.addEventListener("change", onChange, { passive: true });
  return () => {
    document.removeEventListener("pointerup", onPointerUp);
    document.removeEventListener("change", onChange);
  };
}
