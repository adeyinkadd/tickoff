/* Tickoff's illustration set: soft shapes in Tickoff green with warm accents.
   Every colour comes from a CSS variable, so each scene follows the light or dark theme. */

type ArtProps = { className?: string };

function Frame({ children, className, label }: { children: React.ReactNode; className?: string; label?: string }) {
  return (
    <svg
      className={`art${className ? ` ${className}` : ""}`}
      viewBox="0 0 240 180"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

/** Soft backdrop shared by every scene. */
function Blob({ d = "M44 104c-6-38 26-74 70-78 46-4 86 20 90 58 4 40-30 68-80 70-46 2-74-14-80-50z" }: { d?: string }) {
  return <path d={d} className="i-blob" />;
}

function Ground({ cx = 120, rx = 78 }: { cx?: number; rx?: number }) {
  return <ellipse cx={cx} cy="158" rx={rx} ry="6" className="i-ground" />;
}

function Sparkle({ x, y, s = 1, tone = "i-gold" }: { x: number; y: number; s?: number; tone?: string }) {
  return (
    <path
      d={`M${x} ${y - 7 * s}q${1.4 * s} ${5.6 * s} ${7 * s} ${7 * s}q${-5.6 * s} ${1.4 * s} ${-7 * s} ${7 * s}q${-1.4 * s} ${-5.6 * s} ${-7 * s} ${-7 * s}q${5.6 * s} ${-1.4 * s} ${7 * s} ${-7 * s}z`}
      className={`${tone} i-twinkle`}
    />
  );
}

/** A potted sprout beside a fresh checklist: an empty list, or no lists yet. */
export function EmptyListArt({ className }: ArtProps) {
  return (
    <Frame className={className}>
      <Blob />
      <Ground />
      {/* checklist card */}
      <g transform="rotate(-4 140 92)">
        <rect x="104" y="40" width="82" height="104" rx="12" className="i-paper" />
        <rect x="104" y="40" width="82" height="104" rx="12" className="i-edge" />
        <rect x="128" y="33" width="34" height="14" rx="5" className="i-accent" />
        <circle cx="122" cy="70" r="7" className="i-ring" />
        <rect x="135" y="67" width="38" height="6" rx="3" className="i-bar" />
        <circle cx="122" cy="94" r="7" className="i-ring" />
        <rect x="135" y="91" width="30" height="6" rx="3" className="i-bar" />
        <circle cx="122" cy="118" r="7" className="i-accent" />
        <path d="M118.5 118l2.5 2.5 4.5-5" className="i-check" />
        <rect x="135" y="115" width="24" height="6" rx="3" className="i-bar-accent" />
      </g>
      {/* sprout in a pot */}
      <path d="M58 118h44l-5 38h-34z" className="i-pot" />
      <rect x="55" y="112" width="50" height="10" rx="4" className="i-pot-rim" />
      <path d="M80 112c0-18-2-30-4-40" className="i-stem" />
      <path d="M77 84c-14 0-24-8-26-20 14-1 25 6 26 20z" className="i-leaf" />
      <path d="M78 96c2-16 14-24 28-22-1 14-13 22-28 22z" className="i-leaf-2" />
      <path d="M76 70c-2-10 2-18 10-22 3 9-1 18-10 22z" className="i-leaf" />
      <Sparkle x={196} y={42} s={0.9} />
      <circle cx="44" cy="58" r="4" className="i-dot-blue" />
    </Frame>
  );
}

/** A big tick with confetti: everything is done. */
export function AllDoneArt({ className }: ArtProps) {
  return (
    <Frame className={className}>
      <Blob d="M40 96c0-40 36-70 80-70s82 28 82 66-34 64-82 64-80-22-80-60z" />
      <Ground rx={60} />
      <circle cx="120" cy="88" r="46" className="i-accent-soft" />
      <circle cx="120" cy="88" r="34" className="i-accent" />
      <path d="M103 89l12 12 23-25" className="i-check i-check-lg" />
      <rect x="54" y="44" width="10" height="5" rx="2" transform="rotate(-30 59 46)" className="i-gold" />
      <rect x="176" y="50" width="10" height="5" rx="2" transform="rotate(25 181 52)" className="i-coral" />
      <rect x="60" y="120" width="9" height="5" rx="2" transform="rotate(40 64 122)" className="i-blue" />
      <rect x="178" y="118" width="9" height="5" rx="2" transform="rotate(-35 182 120)" className="i-gold" />
      <circle cx="78" cy="30" r="3.5" className="i-coral" />
      <circle cx="168" cy="28" r="3" className="i-blue" />
      <circle cx="44" cy="88" r="3" className="i-accent" />
      <circle cx="198" cy="90" r="3.5" className="i-accent" />
      <Sparkle x={160} y={36} s={0.8} />
      <Sparkle x={84} y={142} s={0.6} tone="i-blue" />
    </Frame>
  );
}

/** A gold star resting on a task card: nothing is starred yet. */
export function StarArt({ className }: ArtProps) {
  return (
    <Frame className={className}>
      <Blob d="M46 92c4-36 34-64 78-66 46-2 78 26 78 62s-30 66-80 66c-48 0-80-26-76-62z" />
      <Ground rx={66} />
      <rect x="62" y="104" width="116" height="34" rx="10" className="i-paper" />
      <rect x="62" y="104" width="116" height="34" rx="10" className="i-edge" />
      <circle cx="80" cy="121" r="6.5" className="i-ring" />
      <rect x="94" y="118" width="46" height="6" rx="3" className="i-bar" />
      <path
        d="M120 30l13.5 27.4 30.2 4.4-21.9 21.3 5.2 30.1L120 99l-27 14.2 5.2-30.1-21.9-21.3 30.2-4.4z"
        className="i-star"
      />
      <path d="M120 44l8 16.5" className="i-shine" />
      <Sparkle x={180} y={46} />
      <Sparkle x={60} y={58} s={0.7} />
      <circle cx="190" cy="84" r="3" className="i-coral" />
    </Frame>
  );
}

/** A calendar page with one day ringed: nothing is planned. */
export function CalendarArt({ className }: ArtProps) {
  return (
    <Frame className={className}>
      <Blob />
      <Ground />
      <rect x="66" y="40" width="108" height="104" rx="14" className="i-paper" />
      <rect x="66" y="40" width="108" height="104" rx="14" className="i-edge" />
      <path d="M66 54a14 14 0 0 1 14-14h80a14 14 0 0 1 14 14v12H66z" className="i-accent" />
      <rect x="88" y="32" width="6" height="18" rx="3" className="i-ink-fill" />
      <rect x="146" y="32" width="6" height="18" rx="3" className="i-ink-fill" />
      {[0, 1, 2, 3].map((col) =>
        [0, 1, 2].map((row) => (
          <rect key={`${col}-${row}`} x={82 + col * 22} y={80 + row * 18} width="10" height="8" rx="2.5" className="i-bar" />
        )),
      )}
      <circle cx="131" cy="102" r="11" className="i-ring-accent" />
      <circle cx="186" cy="122" r="20" className="i-gold-soft" />
      <circle cx="186" cy="122" r="14" className="i-paper" />
      <path d="M186 113v9l6 4" className="i-hand" />
      <Sparkle x={58} y={54} s={0.8} />
    </Frame>
  );
}

/** A magnifier over task cards: no search results. */
export function SearchArt({ className }: ArtProps) {
  return (
    <Frame className={className}>
      <Blob />
      <Ground />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x="52" y={46 + i * 30} width="104" height="22" rx="8" className="i-paper" />
          <rect x="52" y={46 + i * 30} width="104" height="22" rx="8" className="i-edge" />
          <circle cx="66" cy={57 + i * 30} r="5" className="i-ring" />
          <rect x="78" y={54 + i * 30} width={[52, 40, 60][i]} height="6" rx="3" className="i-bar" />
        </g>
      ))}
      <circle cx="160" cy="88" r="28" className="i-glass" />
      <circle cx="160" cy="88" r="28" className="i-lens" />
      <path d="M180 108l22 22" className="i-handle" />
      <path d="M146 78a16 16 0 0 1 12-8" className="i-shine" />
      <Sparkle x={196} y={50} s={0.8} />
    </Frame>
  );
}

/** A paper plane that took a wrong turn: the page doesn't exist. */
export function NotFoundArt({ className }: ArtProps) {
  return (
    <Frame className={className}>
      <Blob />
      <Ground />
      <path d="M36 128c26-4 34-32 62-36 30-4 40 22 66 10" className="i-trail" />
      <path d="M156 92l46-44-76 22 22 10z" className="i-paper" />
      <path d="M156 92l46-44-76 22 22 10z" className="i-edge" />
      <path d="M148 80l54-32-30 50z" className="i-accent" />
      <path d="M148 80v20l12-10" className="i-accent-dark" />
      <circle cx="70" cy="54" r="18" className="i-gold-soft" />
      <path d="M64 49c0-4 3-7 6.5-7s6.5 3 6.5 7c0 5-6.5 5-6.5 10M70.5 66v0.5" className="i-hand" />
      <Sparkle x={196} y={120} s={0.7} tone="i-blue" />
    </Frame>
  );
}

/** A laptop and a phone showing the same list, with a plant: the sign-in screens. */
export function WelcomeArt({ className }: ArtProps) {
  return (
    <Frame className={className} label="The same Tickoff list on a laptop and a phone">
      <Blob d="M30 100c-2-42 38-76 92-78 56-2 92 28 92 66s-36 70-94 70c-56 0-88-20-90-58z" />
      <Ground rx={92} />
      {/* laptop */}
      <rect x="44" y="44" width="116" height="78" rx="9" className="i-ink-fill" />
      <rect x="50" y="50" width="104" height="66" rx="5" className="i-paper" />
      <path d="M32 126h140l-8 10H40z" className="i-ink-fill" />
      <circle cx="64" cy="66" r="5.5" className="i-accent" />
      <path d="M61.3 66l1.9 1.9 3.4-3.8" className="i-check i-check-sm" />
      <rect x="74" y="63" width="44" height="6" rx="3" className="i-bar-accent" />
      <circle cx="64" cy="84" r="5.5" className="i-ring" />
      <rect x="74" y="81" width="36" height="6" rx="3" className="i-bar" />
      <circle cx="64" cy="102" r="5.5" className="i-ring" />
      <rect x="74" y="99" width="50" height="6" rx="3" className="i-bar" />
      {/* phone */}
      <rect x="164" y="58" width="40" height="78" rx="9" className="i-ink-fill" />
      <rect x="168" y="64" width="32" height="66" rx="5" className="i-paper" />
      <circle cx="175" cy="78" r="3.5" className="i-accent" />
      <rect x="182" y="76" width="13" height="4" rx="2" className="i-bar-accent" />
      <circle cx="175" cy="92" r="3.5" className="i-ring" />
      <rect x="182" y="90" width="11" height="4" rx="2" className="i-bar" />
      <circle cx="175" cy="106" r="3.5" className="i-ring" />
      <rect x="182" y="104" width="14" height="4" rx="2" className="i-bar" />
      {/* plant */}
      <path d="M18 136h22l-3 18H21z" className="i-pot" />
      <path d="M29 136c0-12-1-20-3-26" className="i-stem" />
      <path d="M27 118c-10 0-16-6-17-14 10 0 16 5 17 14z" className="i-leaf" />
      <path d="M28 126c1-10 9-16 18-14-1 9-8 14-18 14z" className="i-leaf-2" />
      <Sparkle x={196} y={36} s={0.9} />
    </Frame>
  );
}
