/** The eight list colours from the frontend brief. CSS gives each a light and a dark shade. */
export const LIST_COLORS = ["green", "blue", "purple", "pink", "red", "orange", "teal", "slate"] as const;
export type ListColor = (typeof LIST_COLORS)[number];

export const COLOR_NAMES: Record<ListColor, string> = {
  green: "Green",
  blue: "Blue",
  purple: "Purple",
  pink: "Pink",
  red: "Red",
  orange: "Orange",
  teal: "Teal",
  slate: "Slate",
};

/** A short set of emoji that fit everyday lists. */
export const LIST_EMOJI = [
  "📋", "✅", "🏠", "🛒", "🎓", "📚", "💼", "💻",
  "✈️", "🧳", "🏋️", "🍳", "🎁", "🎉", "💡", "🌱",
  "🩺", "💊", "💰", "🧾", "🚗", "🐾", "🎵", "⭐",
];

export function colorClass(color: string | null | undefined): string {
  return `list-c-${LIST_COLORS.includes(color as ListColor) ? color : "green"}`;
}

/** Tells the sidebar and lists page that a list's name, icon or colour changed. */
export function announceListChange() {
  window.dispatchEvent(new CustomEvent("tickoff:lists-changed"));
}
