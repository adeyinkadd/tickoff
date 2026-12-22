/** Short vibrations on phones. Users can switch them off in the menu.
 * Pulses stay at 25 ms or longer, because many phone motors barely move for shorter ones. */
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

export function isIos(): boolean {
  return typeof navigator !== "undefined" && /iPhone|iPad|iPod/.test(navigator.userAgent);
}

let iosSwitch: HTMLLabelElement | null = null;

/**
 * iPhone browsers have no vibration API. Safari 18 gives a light tap when a
 * switch-style checkbox flips during a user gesture, so a hidden one is used.
 */
function iosTap(): void {
  if (!iosSwitch) {
    const label = document.createElement("label");
    label.setAttribute("aria-hidden", "true");
    label.style.cssText = "position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.setAttribute("switch", "");
    input.tabIndex = -1;
    label.appendChild(input);
    document.body.appendChild(label);
    iosSwitch = label;
  }
  iosSwitch.click();
}

export function buzz(pattern: number | number[] = 12): void {
  if (!vibrationOn()) return;
  try {
    if (canVibrate()) navigator.vibrate(pattern);
    else if (isIos()) iosTap();
  } catch {
    // Some browsers refuse vibration without a recent tap; nothing to do.
  }
}
