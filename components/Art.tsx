/* Tickoff's illustration set. One style for every scene: the same backdrop and ground,
   flat fills with no dark outlines, 2 px soft edges on paper, 12 px corners, one green
   hero shape, one warm accent and one gold sparkle. Colours come from CSS variables,
   so each scene follows the light or dark theme. */

type ArtProps = { className?: string };

const BLOB =
  "M42 98c-4-38 30-68 78-70 50-2 80 26 80 62s-32 64-80 64c-46 0-74-20-78-56z";

function Frame({
  children,
  className,
  label,
}: {
  children: React.ReactNode;
  className?: string;
  label?: string;
}) {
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
      <path d={BLOB} className="i-blob" />
      <ellipse cx="120" cy="158" rx="76" ry="6" className="i-ground" />
      {children}
      <Sparkle x={190} y={42} />
      <circle cx="52" cy="54" r="3.5" className="i-warm" />
    </svg>
  );
}

function Sparkle({ x, y }: { x: number; y: number }) {
  return (
    <path
      d={`M${x} ${y - 7}q1.4 5.6 7 7q-5.6 1.4 -7 7q-1.4 -5.6 -7 -7q5.6 -1.4 7 -7z`}
      className="i-gold i-twinkle"
    />
  );
}

/** A white card with a soft edge, the base shape of every scene. */
function Card({
  x,
  y,
  w,
  h,
  r = 12,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  r?: number;
}) {
  return (
    <rect x={x} y={y} width={w} height={h} rx={r} className="i-paper i-edge" />
  );
}

/** One task line: a ring or a ticked green dot, then a bar. */
function Line({
  x,
  y,
  w,
  done = false,
  size = 7,
}: {
  x: number;
  y: number;
  w: number;
  done?: boolean;
  size?: number;
}) {
  return (
    <>
      {done ? (
        <>
          <circle cx={x} cy={y} r={size} className="i-accent" />
          <path
            d={`M${x - size / 2} ${y}l${size * 0.36} ${size * 0.36} ${size * 0.64}-${size * 0.72}`}
            className="i-check"
          />
        </>
      ) : (
        <circle
          cx={x}
          cy={y}
          r={size - size * 0.16}
          className="i-ring"
          style={{ strokeWidth: Math.max(1.2, size * 0.32) }}
        />
      )}
      <rect
        x={x + size + (size < 5 ? 3 : 6)}
        y={y - size * 0.4}
        width={w}
        height={size * 0.8}
        rx={size * 0.4}
        className={done ? "i-bar-accent" : "i-bar"}
      />
    </>
  );
}

/** A sprout in a pot beside a fresh checklist: an empty list, or no lists yet. */
export function EmptyListArt({ className }: ArtProps) {
  return (
    <Frame className={className}>
      <Card x={110} y={44} w={78} h={104} />
      <rect x={133} y={37} width={32} height={13} rx={5} className="i-accent" />
      <Line x={126} y={72} w={38} />
      <Line x={126} y={96} w={30} />
      <Line x={126} y={120} w={24} done />
      <path d="M58 120h40l-5 34H63z" className="i-warm" />
      <rect
        x={55}
        y={113}
        width={46}
        height={10}
        rx={4}
        className="i-warm-deep"
      />
      <path d="M78 113c0-16-1-28-3-38" className="i-stem" />
      <path d="M76 88c-13 0-22-7-24-18 13-1 23 5 24 18z" className="i-accent" />
      <path
        d="M77 99c2-14 13-21 26-19-1 12-12 19-26 19z"
        className="i-accent-light"
      />
    </Frame>
  );
}

/** A big tick with confetti: everything is done. */
export function AllDoneArt({ className }: ArtProps) {
  return (
    <Frame className={className}>
      <circle cx="120" cy="96" r="48" className="i-accent-soft" />
      <circle cx="120" cy="96" r="34" className="i-accent" />
      <path d="M104 97l11 11 22-24" className="i-check i-check-lg" />
      <rect
        x="64"
        y="64"
        width="10"
        height="5"
        rx="2.5"
        transform="rotate(-30 69 66)"
        className="i-gold"
      />
      <rect
        x="166"
        y="66"
        width="10"
        height="5"
        rx="2.5"
        transform="rotate(28 171 68)"
        className="i-warm"
      />
      <rect
        x="68"
        y="128"
        width="10"
        height="5"
        rx="2.5"
        transform="rotate(38 73 130)"
        className="i-accent-light"
      />
      <rect
        x="164"
        y="126"
        width="10"
        height="5"
        rx="2.5"
        transform="rotate(-34 169 128)"
        className="i-gold"
      />
      <circle cx="88" cy="40" r="3" className="i-accent-light" />
      <circle cx="152" cy="40" r="3" className="i-warm" />
    </Frame>
  );
}

/** A gold star resting on a task card: nothing is starred yet. */
export function StarArt({ className }: ArtProps) {
  return (
    <Frame className={className}>
      <Card x={66} y={112} w={108} h={36} />
      <Line x={84} y={130} w={46} />
      <path
        d="M120 38l12.5 25.4 28 4.1-20.3 19.8 4.8 27.9L120 102l-25 13.2 4.8-27.9-20.3-19.8 28-4.1z"
        className="i-gold"
      />
      <path
        d="M120 38l12.5 25.4 28 4.1-20.3 19.8L120 102z"
        className="i-gold-deep"
      />
    </Frame>
  );
}

/** A calendar page with one day ringed: nothing is planned. */
export function CalendarArt({ className }: ArtProps) {
  return (
    <Frame className={className}>
      <Card x={70} y={46} w={100} h={102} />
      <path
        d="M70 58a12 12 0 0 1 12-12h76a12 12 0 0 1 12 12v12H70z"
        className="i-accent"
      />
      <rect x="90" y="38" width="6" height="16" rx="3" className="i-device" />
      <rect x="144" y="38" width="6" height="16" rx="3" className="i-device" />
      {[0, 1, 2, 3].map((col) =>
        [0, 1, 2].map((row) => (
          <rect
            key={`${col}-${row}`}
            x={84 + col * 20}
            y={84 + row * 18}
            width="12"
            height="8"
            rx="3"
            className="i-bar"
          />
        )),
      )}
      <circle cx="130" cy="106" r="11" className="i-ring-accent" />
      <circle cx="168" cy="134" r="18" className="i-paper i-edge" />
      <path d="M168 125v9l6 4" className="i-device-line" />
    </Frame>
  );
}

/** A magnifier over task cards: no search results. */
export function SearchArt({ className }: ArtProps) {
  return (
    <Frame className={className}>
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <Card x={58} y={52 + i * 30} w={92} h={22} r={8} />
          <Line x={72} y={63 + i * 30} w={[48, 36, 54][i]} size={5} />
        </g>
      ))}
      <circle cx="150" cy="92" r="26" className="i-accent-soft" />
      <circle cx="150" cy="92" r="26" className="i-device-ring" />
      <path d="M169 111l18 18" className="i-device-handle" />
    </Frame>
  );
}

/** A paper plane that took a wrong turn: the page doesn't exist. */
export function NotFoundArt({ className }: ArtProps) {
  return (
    <Frame className={className}>
      <path d="M52 136c24-4 32-30 58-34 28-4 36 20 58 10" className="i-trail" />
      <path d="M160 96l30-44-68 20 22 10z" className="i-paper i-edge" />
      <path d="M152 84l38-32-24 48z" className="i-accent" />
      <path d="M152 84v18l12-10" className="i-accent-deep" />
      <circle cx="84" cy="66" r="20" className="i-gold-soft" />
      <path
        d="M78 61c0-4 3-7 6.5-7s6.5 3 6.5 7c0 5-6.5 5-6.5 10M84.5 78v0.5"
        className="i-gold-line"
      />
    </Frame>
  );
}

/** A laptop and a phone showing the same list: the sign-in screens. */
export function WelcomeArt({ className }: ArtProps) {
  return (
    <Frame
      className={className}
      label="The same Tickoff list on a laptop and a phone"
    >
      <g transform="translate(-6 0)">
        {/* laptop */}
        <rect
          x="56"
          y="46"
          width="112"
          height="78"
          rx="12"
          className="i-shell"
        />
        <rect
          x="62"
          y="52"
          width="100"
          height="66"
          rx="8"
          className="i-paper"
        />
        <rect
          x="60"
          y="124"
          width="104"
          height="8"
          rx="4"
          className="i-shell-deep"
        />
        <rect
          x="100"
          y="124"
          width="24"
          height="3"
          rx="1.5"
          className="i-shell"
        />
        <rect
          x="70"
          y="60"
          width="34"
          height="5"
          rx="2.5"
          className="i-bar-accent"
        />
        <Line x={76} y={78} w={44} done size={5.5} />
        <Line x={76} y={93} w={36} size={5.5} />
        <Line x={76} y={108} w={48} size={5.5} />
        {/* phone */}
        <rect
          x="168"
          y="58"
          width="42"
          height="80"
          rx="11"
          className="i-shell"
        />
        <rect
          x="172"
          y="62"
          width="34"
          height="72"
          rx="8"
          className="i-paper"
        />
        <rect
          x="183"
          y="65.5"
          width="12"
          height="3.5"
          rx="1.75"
          className="i-shell"
        />
        <Line x={179} y={82} w={18} done size={4} />
        <Line x={179} y={96} w={13} size={4} />
        <Line x={179} y={110} w={17} size={4} />
        <rect
          x="183"
          y="126.6"
          width="12"
          height="1.3"
          rx="0.65"
          className="i-shell"
        />
        {/* sync badge between the two */}
        <circle cx="167" cy="48" r="11" className="i-accent" />
        <path d="M161.5 48.5l3.6 3.6 7-7.4" className="i-check" />
      </g>
    </Frame>
  );
}
