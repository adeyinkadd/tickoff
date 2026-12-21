/** Small sounds made in the browser with Web Audio, so there are no files to load. Users can switch them off in the menu. */
const KEY = "tickoff-sound";
let ctx: AudioContext | null = null;

export function soundOn(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(KEY) !== "off";
}

export function setSound(on: boolean): void {
  window.localStorage.setItem(KEY, on ? "on" : "off");
}

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx ??= new Ctor();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** One soft bell-like note: a sine with a quieter octave on top, quick attack, gentle fade. */
function note(ac: AudioContext, freq: number, start: number, length: number, volume: number) {
  const gain = ac.createGain();
  gain.connect(ac.destination);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  for (const [mult, level] of [[1, 1], [2, 0.25]] as const) {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq * mult, start);
    g.gain.value = level;
    osc.connect(g).connect(gain);
    osc.start(start);
    osc.stop(start + length + 0.02);
  }
}

function play(notes: [freq: number, at: number, length: number][], volume: number) {
  if (!soundOn()) return;
  try {
    const ac = audio();
    if (!ac) return;
    const now = ac.currentTime + 0.01;
    for (const [freq, at, length] of notes) note(ac, freq, now + at, length, volume);
  } catch {
    // Some browsers block sound until the page has had a tap; nothing to do.
  }
}

/** Ticking a task: a bright two-note rise. */
export function playTick(): void {
  play([[1046.5, 0, 0.18], [1568, 0.075, 0.32]], 0.16);
}

/** Clearing a list: a short rising tune that lands on a held chord. */
export function playAllDone(): void {
  play(
    [
      [784, 0, 0.2],
      [988, 0.1, 0.2],
      [1175, 0.2, 0.22],
      [1568, 0.32, 0.7],
      [1175, 0.32, 0.7],
    ],
    0.14,
  );
}

/** Starring a task: a quick high twinkle, like a sparkle landing on it. */
export function playStar(): void {
  play([[1318.5, 0, 0.12], [1760, 0.045, 0.14], [2637, 0.09, 0.4]], 0.11);
}

/** Taking a star off: one soft, lower note. */
export function playUnstar(): void {
  play([[880, 0, 0.16]], 0.08);
}

/** A reminder that a task is due soon: two gentle notes, high then lower, like a doorbell. */
export function playReminder(): void {
  play([[1318.5, 0, 0.3], [1046.5, 0.18, 0.5]], 0.13);
}
