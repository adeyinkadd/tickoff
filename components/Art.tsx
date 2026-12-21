/* Tickoff's own illustrations. Colours come from CSS variables, so each one
   follows the light or dark theme. */

type ArtProps = { className?: string };

function Frame({ children, className, label }: { children: React.ReactNode; className?: string; label?: string }) {
  return (
    <svg
      className={`art${className ? ` ${className}` : ""}`}
      viewBox="0 0 200 140"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

/** A clipboard with a fresh first line, for an empty list. */
export function EmptyListArt({ className }: ArtProps) {
  return (
    <Frame className={className}>
      <ellipse cx="100" cy="126" rx="62" ry="7" className="a-shadow" />
      <rect x="58" y="22" width="84" height="100" rx="12" className="a-paper a-edge" strokeWidth="2.5" />
      <rect x="82" y="14" width="36" height="16" rx="6" className="a-fill a-stroke" strokeWidth="2.5" />
      <circle cx="78" cy="56" r="7" className="a-edge" strokeWidth="2.5" />
      <path d="M93 56h34" className="a-line" strokeWidth="4" />
      <circle cx="78" cy="78" r="7" className="a-edge" strokeWidth="2.5" />
      <path d="M93 78h26" className="a-line" strokeWidth="4" />
      <circle cx="78" cy="100" r="7" className="a-fill a-stroke" strokeWidth="2.5" />
      <path d="M75 100l2.5 2.5 4.5-5" className="a-stroke" strokeWidth="2.5" />
      <path d="M93 100h20" className="a-accent-line" strokeWidth="4" />
      <path d="M150 34l4 -10M156 44l10 -4M146 26l-2 -10" className="a-stroke" strokeWidth="2.5" />
    </Frame>
  );
}

/** A big tick with a little burst, for "nothing left to do". */
export function AllDoneArt({ className }: ArtProps) {
  return (
    <Frame className={className}>
      <ellipse cx="100" cy="126" rx="54" ry="7" className="a-shadow" />
      <circle cx="100" cy="66" r="44" className="a-fill" />
      <circle cx="100" cy="66" r="44" className="a-stroke" strokeWidth="2.5" strokeDasharray="4 7" />
      <path d="M80 66l14 14 26 -28" className="a-stroke" strokeWidth="7" />
      <path d="M40 40l-8 -6M36 70h-10M44 98l-8 6M160 40l8 -6M164 70h10M156 98l8 6" className="a-ink-soft" strokeWidth="3" />
      <circle cx="150" cy="22" r="4" className="a-fill a-stroke" strokeWidth="2" />
      <circle cx="54" cy="18" r="3" className="a-stroke" strokeWidth="2" />
    </Frame>
  );
}

/** A magnifying glass over task cards, for search with no results. */
export function SearchArt({ className }: ArtProps) {
  return (
    <Frame className={className}>
      <ellipse cx="100" cy="126" rx="62" ry="7" className="a-shadow" />
      <rect x="40" y="30" width="96" height="22" rx="8" className="a-paper a-edge" strokeWidth="2.5" />
      <rect x="40" y="60" width="96" height="22" rx="8" className="a-paper a-edge" strokeWidth="2.5" />
      <rect x="40" y="90" width="96" height="22" rx="8" className="a-paper a-edge" strokeWidth="2.5" />
      <path d="M52 41h44M52 71h36M52 101h48" className="a-line" strokeWidth="4" />
      <circle cx="132" cy="70" r="24" className="a-glass a-stroke" strokeWidth="4" />
      <path d="M149 87l18 18" className="a-stroke" strokeWidth="7" />
      <path d="M126 64c0-4 3-7 7-7s7 3 7 7c0 5-7 5-7 10M133 81v0.5" className="a-ink" strokeWidth="3" />
    </Frame>
  );
}

/** A paper plane that took a wrong turn, for pages that don't exist. */
export function NotFoundArt({ className }: ArtProps) {
  return (
    <Frame className={className}>
      <ellipse cx="100" cy="126" rx="58" ry="7" className="a-shadow" />
      <path d="M24 104c24-6 34-30 58-34s36 16 58 4" className="a-line" strokeWidth="3" strokeDasharray="2 8" />
      <path d="M140 74l38 -40 -60 18 18 8z" className="a-paper a-edge" strokeWidth="2.5" />
      <path d="M136 60l42 -26 -24 40z" className="a-fill a-stroke" strokeWidth="2.5" />
      <path d="M136 60v18l10 -8" className="a-stroke" strokeWidth="2.5" />
      <circle cx="56" cy="40" r="14" className="a-fill" />
      <path d="M50 36c0-4 3-6 6-6s6 2 6 6c0 4-6 4-6 9M56 50v0.5" className="a-stroke" strokeWidth="3" />
    </Frame>
  );
}

/** Two devices sharing one list, for the log in and sign up pages. */
export function WelcomeArt({ className }: ArtProps) {
  return (
    <Frame className={className} label="A laptop and a phone showing the same Tickoff list">
      <ellipse cx="100" cy="128" rx="74" ry="6" className="a-shadow" />
      <rect x="30" y="26" width="108" height="72" rx="8" className="a-paper a-edge" strokeWidth="2.5" />
      <path d="M20 106h128l-8 -8H28z" className="a-fill a-stroke" strokeWidth="2.5" />
      <circle cx="48" cy="46" r="5" className="a-fill a-stroke" strokeWidth="2" />
      <path d="M46 46l1.5 1.5 3 -3" className="a-stroke" strokeWidth="2" />
      <path d="M60 46h50" className="a-accent-line" strokeWidth="4" />
      <circle cx="48" cy="62" r="5" className="a-edge" strokeWidth="2" />
      <path d="M60 62h40" className="a-line" strokeWidth="4" />
      <circle cx="48" cy="78" r="5" className="a-edge" strokeWidth="2" />
      <path d="M60 78h46" className="a-line" strokeWidth="4" />
      <rect x="140" y="44" width="40" height="74" rx="9" className="a-paper a-edge" strokeWidth="2.5" />
      <circle cx="151" cy="62" r="4" className="a-fill a-stroke" strokeWidth="2" />
      <path d="M159 62h13" className="a-accent-line" strokeWidth="3.5" />
      <circle cx="151" cy="76" r="4" className="a-edge" strokeWidth="2" />
      <path d="M159 76h10" className="a-line" strokeWidth="3.5" />
      <circle cx="151" cy="90" r="4" className="a-edge" strokeWidth="2" />
      <path d="M159 90h12" className="a-line" strokeWidth="3.5" />
      <path d="M154 110h12" className="a-line" strokeWidth="3" />
    </Frame>
  );
}
