const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const POSITION_KEY = /^[A-Za-z0-9]{1,64}$/;

export const LIMITS = {
  email: 254,
  passwordMin: 8,
  passwordMax: 128,
  listName: 100,
  itemText: 500,
  itemNote: 2000,
  subtaskText: 300,
};

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

export function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !ISO_DATE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
}

/** A time of day as HH:MM on the 24-hour clock. */
export function isClockTime(value: unknown): value is string {
  return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function isPositionKey(value: unknown): value is string {
  return typeof value === "string" && POSITION_KEY.test(value);
}

export function cleanText(value: unknown): string {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}

export function cleanNote(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function normaliseEmail(value: unknown): string {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export function credentialError(email: string, password: string, mode: "login" | "signup"): string | null {
  if (!email && !password) return "Enter your email and password.";
  if (!email) return "Enter your email.";
  if (!password) return "Enter your password.";
  if (mode === "signup") {
    if (email.length > LIMITS.email || !EMAIL.test(email)) return "Enter a valid email address.";
    if (password.length < LIMITS.passwordMin) return `Use a password of at least ${LIMITS.passwordMin} characters.`;
    if (password.length > LIMITS.passwordMax) return `Use a password of at most ${LIMITS.passwordMax} characters.`;
  }
  return null;
}

export function nameError(name: string): string | null {
  if (!name) return "Give the list a name.";
  if (name.length > LIMITS.listName) return `Keep the name under ${LIMITS.listName} characters.`;
  return null;
}

export function itemError(text: string): string | null {
  if (!text) return "Write something for the item.";
  if (text.length > LIMITS.itemText) return `Keep the item under ${LIMITS.itemText} characters.`;
  return null;
}

export function noteError(note: string | null): string | null {
  if (note && note.length > LIMITS.itemNote) {
    return `Keep the note under ${LIMITS.itemNote} characters.`;
  }
  return null;
}

export function subtaskError(text: string): string | null {
  if (!text) return "Write something for the subtask.";
  if (text.length > LIMITS.subtaskText) {
    return `Keep the subtask under ${LIMITS.subtaskText} characters.`;
  }
  return null;
}

const LIST_COLOR_NAMES = ["green", "blue", "purple", "pink", "red", "orange", "teal", "slate"] as const;
type ListColorName = (typeof LIST_COLOR_NAMES)[number];

export function isListColor(value: unknown): value is ListColorName {
  return typeof value === "string" && (LIST_COLOR_NAMES as readonly string[]).includes(value);
}

/** A list icon is one emoji (a few code points at most), or null to clear it. */
export function iconError(value: unknown): string | null {
  if (value === null) return null;
  if (typeof value !== "string" || !value.trim()) return "Pick an emoji for the icon.";
  const glyphs = [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(value.trim())];
  if (glyphs.length !== 1 || value.trim().length > 16 || !/\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(value)) {
    return "Pick a single emoji for the icon.";
  }
  return null;
}
