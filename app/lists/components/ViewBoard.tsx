"use client";

import { AllDoneArt, EmptyListArt, SearchArt } from "@/components/Art";
import TaskBoard from "./TaskBoard";
import type { BoardItem } from "./types";

type Kind = "all" | "important" | "planned" | "search";

const COPY: Record<Kind, { eyebrow: string; title: string; emptyTitle: string; emptyText: string; icon: React.ReactNode }> = {
  all: {
    eyebrow: "EVERY LIST",
    title: "All tasks",
    emptyTitle: "No tasks anywhere yet",
    emptyText: "Open a list and add your first task.",
    icon: <EmptyListArt className="art-lg" />,
  },
  important: {
    eyebrow: "STARRED",
    title: "Important",
    emptyTitle: "Nothing starred",
    emptyText: "Tap the star on a task to keep it here.",
    icon: <AllDoneArt className="art-lg" />,
  },
  planned: {
    eyebrow: "BY DATE",
    title: "Planned",
    emptyTitle: "Nothing planned",
    emptyText: "Give a task a due date and it shows up here, soonest first.",
    icon: <AllDoneArt className="art-lg" />,
  },
  search: {
    eyebrow: "SEARCH",
    title: "Results",
    emptyTitle: "No tasks match",
    emptyText: "Try fewer words, or search for something in a note.",
    icon: <SearchArt className="art-lg" />,
  },
};

export default function ViewBoard({ kind, items, query }: { kind: Kind; items: BoardItem[]; query?: string }) {
  const copy = COPY[kind];
  const open = items.filter((i) => !i.done).length;
  return (
    <div className="task-page">
      <div className="task-heading">
        <div>
          <span className="eyebrow">{copy.eyebrow}</span>
          <h1>{kind === "search" ? `Results for "${query}"` : copy.title}</h1>
          <p className="muted">
            {kind === "search"
              ? `${items.length} ${items.length === 1 ? "task" : "tasks"} found`
              : open === 0
                ? "Nothing open here."
                : `${open} open ${open === 1 ? "task" : "tasks"}`}
          </p>
        </div>
      </div>
      <TaskBoard
        mode={kind === "search" ? { kind: "search" } : { kind: "view", view: kind }}
        initialItems={items}
        empty={
          <div className="task-empty">
            {copy.icon}
            <h2>{copy.emptyTitle}</h2>
            <p className="muted">{copy.emptyText}</p>
          </div>
        }
      />
    </div>
  );
}
