"use client";

import { useCallback, useState } from "react";
import { CalendarDays, Inbox, Search, Star } from "lucide-react";
import { CalendarArt, EmptyListArt, SearchArt, StarArt } from "@/components/Art";
import TaskBoard from "./TaskBoard";
import type { BoardItem } from "./types";

type Kind = "all" | "important" | "planned" | "search";

const COPY: Record<
  Kind,
  { title: string; color: string; Icon: React.ElementType; emptyTitle: string; emptyText: string; art: React.ReactNode }
> = {
  all: {
    title: "All tasks",
    color: "blue",
    Icon: Inbox,
    emptyTitle: "Nothing here yet",
    emptyText: "Open a list and add your first task.",
    art: <EmptyListArt className="art-lg" />,
  },
  important: {
    title: "Important",
    color: "star",
    Icon: Star,
    emptyTitle: "Nothing starred",
    emptyText: "Star a task to see it here.",
    art: <StarArt className="art-lg" />,
  },
  planned: {
    title: "Planned",
    color: "teal",
    Icon: CalendarDays,
    emptyTitle: "Nothing planned",
    emptyText: "Give a task a due date and it shows up here, soonest first.",
    art: <CalendarArt className="art-lg" />,
  },
  search: {
    title: "Search",
    color: "slate",
    Icon: Search,
    emptyTitle: "No tasks match",
    emptyText: "Try fewer words, or search for something in a note.",
    art: <SearchArt className="art-lg" />,
  },
};

export default function ViewBoard({ kind, items, query }: { kind: Kind; items: BoardItem[]; query?: string }) {
  const copy = COPY[kind];
  const [counts, setCounts] = useState({ open: items.filter((i) => !i.done).length, done: items.filter((i) => i.done).length });
  const onCounts = useCallback((open: number, done: number) => setCounts({ open, done }), []);
  const { Icon } = copy;

  const summary =
    kind === "search"
      ? `${items.length} ${items.length === 1 ? "task" : "tasks"} found`
      : counts.open === 0
        ? "Nothing open"
        : `${counts.open} open`;

  return (
    <div className={`task-page list-page view-page list-c-${copy.color}`}>
      <header className="list-head">
        <div className="list-title">
          <span className="list-badge lg" aria-hidden="true">
            <Icon size={22} fill={kind === "important" ? "currentColor" : "none"} />
          </span>
          <div className="list-title-text">
            <h1>{kind === "search" ? <>&ldquo;{query}&rdquo;</> : copy.title}</h1>
            <p className="list-sub">
              <span>{summary}</span>
              {kind === "planned" && counts.open > 0 && <span>soonest first</span>}
            </p>
          </div>
        </div>
      </header>
      <TaskBoard
        mode={kind === "search" ? { kind: "search" } : { kind: "view", view: kind }}
        initialItems={items}
        highlight={kind === "search" ? query : undefined}
        onCountsChange={onCounts}
        empty={
          <div className="task-empty">
            {copy.art}
            <h2>{copy.emptyTitle}</h2>
            <p className="muted">{copy.emptyText}</p>
          </div>
        }
      />
    </div>
  );
}
