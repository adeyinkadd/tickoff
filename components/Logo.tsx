// Same artwork as app/icon.svg, the browser tab icon, so the logo matches everywhere.
// mood sets how it moves: intro hops in and draws its tick, breathe is a slow loop for loading,
// cheer hops and turns once (used when a list is cleared).
export type LogoMood = "intro" | "breathe" | "cheer" | "still";

export function Logo({ mood = "intro", className = "" }: { mood?: LogoMood; className?: string }) {
  return (
    <span className={`logo logo-${mood}${className ? ` ${className}` : ""}`} aria-hidden="true">
      <svg viewBox="0 0 32 32">
        <rect width="32" height="32" rx="8" className="logo-bg" />
        <path d="M9 16.5l4.5 4.5L23 11.5" className="logo-tick" />
      </svg>
    </span>
  );
}
