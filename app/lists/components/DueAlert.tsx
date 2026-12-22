"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BellRing, X } from "lucide-react";
import { api, plural } from "@/lib/api";
import { isOverdue, nowClock, timeLabel, todayIso } from "@/lib/dates";
import { playReminder } from "@/lib/sound";

type Due = {
  id: string;
  text: string;
  done: boolean;
  due_date: string | null;
  due_time: string | null;
};
type Soon = { id: string; text: string; time: string };

const REMINDED = "tickoff-reminded";

function minutesUntil(time: string): number {
  const [h, m] = time.split(":").map(Number);
  const [nh, nm] = nowClock().split(":").map(Number);
  return h * 60 + m - (nh * 60 + nm);
}

function tomorrowIso(): string {
  const d = new Date(`${todayIso()}T12:00:00`);
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

function summary(overdue: number, today: number, tomorrow: number): string {
  const parts = (
    [
      [overdue, "overdue"],
      [today, "due today"],
      [tomorrow, "due tomorrow"],
    ] as const
  ).filter(([n]) => n > 0);
  if (parts.length === 0) return "";
  const words = parts.map(([n, label], k) => (k === 0 ? `${plural(n, "task")} ${label}` : `${n} ${label}`));
  return words.length === 1 ? words[0] : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}

/** Once a day, tells you what is overdue, due today or due tomorrow, and can show a device alert if you allow it.
 * While Tickoff is open, it also reminds you 15 minutes before a task that has a time. */
export default function DueAlert() {
  const pathname = usePathname();
  const [message, setMessage] = useState("");
  const [firstTask, setFirstTask] = useState("");
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("unsupported");
  const [soon, setSoon] = useState<Soon | null>(null);

  useEffect(() => {
    let stopped = false;
    const check = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const { items } = await api<{ items: Due[] }>("/api/views/planned");
        if (stopped) return;
        const day = todayIso();
        const done: string[] = JSON.parse(localStorage.getItem(REMINDED) ?? "[]");
        const next = items.find((i) => {
          if (i.done || i.due_date !== day || !i.due_time) return false;
          const left = minutesUntil(i.due_time);
          return left >= 0 && left <= 15 && !done.includes(`${i.id}@${day}T${i.due_time}`);
        });
        if (!next || !next.due_time) return;
        localStorage.setItem(REMINDED, JSON.stringify([...done.slice(-50), `${next.id}@${day}T${next.due_time}`]));
        setSoon({ id: next.id, text: next.text, time: next.due_time });
        playReminder();
        if ("Notification" in window && Notification.permission === "granted") {
          new Notification("Tickoff", {
            body: `${next.text}, due at ${timeLabel(next.due_time)}`,
            icon: "/apple-icon.png",
            tag: `tickoff-soon-${next.id}`,
          });
        }
      } catch {
        // Offline or signed out; the next check tries again.
      }
    };
    void check();
    const timer = setInterval(check, 30_000);
    document.addEventListener("visibilitychange", check);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

  useEffect(() => {
    const day = todayIso();
    if (sessionStorage.getItem("tickoff-due-dismissed") === day) return;
    let cancelled = false;
    api<{ items: Due[] }>("/api/views/planned")
      .then(({ items }) => {
        if (cancelled) return;
        const open = items.filter((i) => !i.done && i.due_date);
        const overdue = open.filter((i) => isOverdue(i.due_date, false, i.due_time));
        const today = open.filter((i) => i.due_date === day && !isOverdue(i.due_date, false, i.due_time));
        const tomorrow = open.filter((i) => i.due_date === tomorrowIso());
        const text = summary(overdue.length, today.length, tomorrow.length);
        if (!text) return;
        const lead = [...overdue, ...today, ...tomorrow][0];
        setMessage(text);
        setFirstTask(lead?.text ?? "");
        const supported = typeof window !== "undefined" && "Notification" in window;
        setPermission(supported ? Notification.permission : "unsupported");
        if (
          supported &&
          Notification.permission === "granted" &&
          localStorage.getItem("tickoff-due-notified") !== day
        ) {
          localStorage.setItem("tickoff-due-notified", day);
          new Notification("Tickoff", {
            body: `${text}. First up: ${lead?.text}`,
            icon: "/apple-icon.png",
            tag: "tickoff-due",
          });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const soonBanner = soon && (
    <div className="due-alert due-soon" role="alert">
      <span className="due-alert-icon" aria-hidden="true">
        <BellRing size={17} />
      </span>
      <p>
        <strong>{soon.text}</strong>
        <span className="muted"> is due at {timeLabel(soon.time)}.</span>
      </p>
      <div className="due-alert-actions">
        <button type="button" className="icon-button" onClick={() => setSoon(null)} aria-label="Dismiss reminder">
          <X size={16} />
        </button>
      </div>
    </div>
  );

  if (!message || pathname === "/lists/views/planned") return soonBanner || null;

  const close = () => {
    sessionStorage.setItem("tickoff-due-dismissed", todayIso());
    setMessage("");
  };

  return (
    <>
      {soonBanner}
      <div className="due-alert" role="status">
        <span className="due-alert-icon" aria-hidden="true">
          <BellRing size={17} />
        </span>
        <p>
          <strong>{message}.</strong>
          {firstTask && <span className="muted"> First up: {firstTask}</span>}
        </p>
        <div className="due-alert-actions">
          {permission === "default" && (
            <button
              type="button"
              className="due-alert-link"
              onClick={async () => {
                try {
                  const result = await Notification.requestPermission();
                  setPermission(result);
                  if (result === "granted") {
                    localStorage.setItem("tickoff-due-notified", todayIso());
                    new Notification("Tickoff", {
                      body: `Alerts are on. ${message}.`,
                      icon: "/apple-icon.png",
                      tag: "tickoff-due",
                    });
                  }
                } catch {
                  // Ignore if browser blocks or rejects permission prompt
                }
              }}
            >
              Turn on alerts
            </button>
          )}
          <Link href="/lists/views/planned" className="due-alert-link" onClick={close}>
            See them
          </Link>
          <button type="button" className="icon-button" onClick={close} aria-label="Hide for today">
            <X size={16} />
          </button>
        </div>
      </div>
    </>
  );
}
