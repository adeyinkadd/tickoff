/** Today's date in the browser's own time zone, as YYYY-MM-DD. */
export function todayIso(): string {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

export function isOverdue(due: string | null, done: boolean): boolean {
  return Boolean(due) && !done && (due as string) < todayIso();
}

export function dueLabel(due: string): string {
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
