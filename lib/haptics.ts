/** Short vibrations on phones that support them. Users can switch them off in the menu. */
const KEY = "tickoff-vibration";

export function vibrationOn(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(KEY) !== "off";
}

export function setVibration(on: boolean): void {
  window.localStorage.setItem(KEY, on ? "on" : "off");
}

export function canVibrate(): boolean {
  return typeof navigator !== "undefined" && typeof navigator.vibrate === "function";
}

export function buzz(pattern: number | number[] = 12): void {
  if (!vibrationOn() || !canVibrate()) return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Some browsers refuse vibration without a recent tap; nothing to do.
  }
}
