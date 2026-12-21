/** Today's date in the browser's own time zone, as YYYY-MM-DD. */
export function todayIso(): string {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

/** The time now in the browser's own time zone, as HH:MM. */
export function nowClock(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

/** Past its day, or past its time today when it has one. */
export function isOverdue(due: string | null, done: boolean, time?: string | null): boolean {
  if (!due || done) return false;
  const today = todayIso();
  return due < today || (due === today && Boolean(time) && (time as string) <= nowClock());
}

/** A HH:MM time in the reader's own clock style, like 2 PM, 2:30 PM or 14:30. */
export function timeLabel(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const d = new Date(2000, 0, 1, h, m);
  return d.toLocaleTimeString(undefined, { hour: "numeric", ...(m ? { minute: "2-digit" } : {}) });
}

export function dueLabel(due: string, time?: string | null): string {
  const day = dayLabel(due);
  return time ? `${day}, ${timeLabel(time)}` : day;
}

function dayLabel(due: string): string {
  const today = todayIso();
  const day = (offset: number) => {
    const d = new Date(`${today}T12:00:00`);
    d.setDate(d.getDate() + offset);
    return d.toISOString().slice(0, 10);
  };
  if (due === today) return "Today";
  if (due === day(1)) return "Tomorrow";
  if (due === day(-1)) return "Yesterday";
  const date = new Date(`${due}T12:00:00`);
  const sameYear = due.slice(0, 4) === today.slice(0, 4);
  return date.toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}
