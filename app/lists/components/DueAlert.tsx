"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BellRing, X } from "lucide-react";
import { api, plural } from "@/lib/api";
import { todayIso } from "@/lib/dates";

type Due = { id: string; text: string; done: boolean; due_date: string | null };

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

/** Once a day, tells you what is overdue, due today or due tomorrow, and can show a device alert if you allow it. */
export default function DueAlert() {
  const pathname = usePathname();
  const [message, setMessage] = useState("");
  const [firstTask, setFirstTask] = useState("");
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("unsupported");

  useEffect(() => {
    const day = todayIso();
    if (sessionStorage.getItem("tickoff-due-dismissed") === day) return;
    let cancelled = false;
    api<{ items: Due[] }>("/api/views/planned")
      .then(({ items }) => {
        if (cancelled) return;
        const open = items.filter((i) => !i.done && i.due_date);
        const overdue = open.filter((i) => (i.due_date as string) < day);
        const today = open.filter((i) => i.due_date === day);
        const tomorrow = open.filter((i) => i.due_date === tomorrowIso());
        const text = summary(overdue.length, today.length, tomorrow.length);
        if (!text) return;
        const lead = [...overdue, ...today, ...tomorrow][0];
        setMessage(text);
        setFirstTask(lead?.text ?? "");
        const supported = typeof window !== "undefined" && "Notification" in window;
        setPermission(supported ? Notification.permission : "unsupported");
        if (supported && Notification.permission === "granted" && localStorage.getItem("tickoff-due-notified") !== day) {
          localStorage.setItem("tickoff-due-notified", day);
          new Notification("Tickoff", { body: `${text}. First up: ${lead?.text}`, icon: "/apple-icon.png", tag: "tickoff-due" });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (!message || pathname === "/lists/views/planned") return null;

  const close = () => {
    sessionStorage.setItem("tickoff-due-dismissed", todayIso());
    setMessage("");
  };

  return (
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
              const result = await Notification.requestPermission();
              setPermission(result);
              if (result === "granted") {
                localStorage.setItem("tickoff-due-notified", todayIso());
                new Notification("Tickoff", { body: `Alerts are on. ${message}.`, icon: "/apple-icon.png", tag: "tickoff-due" });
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
  );
}
