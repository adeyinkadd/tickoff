export type Theme = "system" | "light" | "dark";
const KEY = "tickoff-theme";

export function readTheme(): Theme {
  if (typeof window === "undefined") return "system";
  const value = window.localStorage.getItem(KEY);
  return value === "light" || value === "dark" ? value : "system";
}

export function applyTheme(theme: Theme): void {
  window.localStorage.setItem(KEY, theme);
  const root = document.documentElement;
  if (theme === "system") delete root.dataset.theme;
  else root.dataset.theme = theme;
}

/** Runs before the page paints so a saved theme never flashes the wrong colours. */
export const THEME_BOOT = `try{var t=localStorage.getItem("${KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;
