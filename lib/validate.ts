const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const LIMITS = {
  email: 254,
  passwordMin: 8,
  passwordMax: 128,
  listName: 100,
  itemText: 500,
};

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

export function cleanText(value: unknown): string {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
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
