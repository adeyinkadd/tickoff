"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { ArrowLeft, UserPlus, Users } from "lucide-react";
import { AllDoneArt, EmptyListArt } from "@/components/Art";
import { api } from "@/lib/api";
import { announceListChange, colorClass, type ListColor } from "@/lib/listStyle";
import ListBadge from "../components/ListBadge";
import ListStylePicker from "../components/ListStylePicker";
import ShareDialog from "../components/ShareDialog";
import TaskBoard from "../components/TaskBoard";
import { useToast } from "../components/Toaster";
import type { BoardItem, List } from "../components/types";

export default function ListView({ list: initial, initialItems }: { list: List; initialItems: BoardItem[] }) {
  const toast = useToast();
  const [list, setList] = useState(initial);
  const [counts, setCounts] = useState({ open: initial.open_count, done: initial.item_count - initial.open_count });
  const [sharing, setSharing] = useState(false);
  const [styling, setStyling] = useState(false);
  const onCounts = useCallback((open: number, done: number) => setCounts({ open, done }), []);
  const closeStyle = useCallback(() => setStyling(false), []);

  async function restyle(changes: { icon?: string | null; color?: ListColor }) {
    const before = list;
    setList((current) => ({ ...current, ...changes }) as List);
    try {
      await api(`/api/lists/${list.id}`, "PATCH", changes);
      announceListChange();
    } catch (err) {
      setList(before);
      toast((err as Error).message, { tone: "error" });
    }
  }

  const summary =
    counts.open === 0 && counts.done === 0
      ? "No tasks yet"
      : counts.open === 0
        ? "All done"
        : `${counts.open} open`;

  return (
    <div className={`task-page list-page ${colorClass(list.color)}`}>
      <Link href="/lists" className="back-link phone-only">
        <ArrowLeft size={17} />
        <span>Lists</span>
      </Link>

      <header className="list-head">
        <div className="list-title">
          <div className="style-anchor">
            <button
              type="button"
              className="badge-button"
              onClick={() => setStyling((v) => !v)}
              aria-expanded={styling}
              aria-label="Change the list's icon and colour"
              title="Icon and colour"
            >
              <ListBadge icon={list.icon} color={list.color} shared={list.shared} size="lg" />
            </button>
            <AnimatePresence>
              {styling && <ListStylePicker icon={list.icon} color={list.color} onPick={restyle} onClose={closeStyle} />}
            </AnimatePresence>
          </div>
          <div className="list-title-text">
            <h1>{list.name}</h1>
            <p className="list-sub">
              <span>{summary}</span>
              {counts.done > 0 && counts.open > 0 && <span>{counts.done} done</span>}
              {list.shared && <span>{list.is_owner ? "Shared" : `Shared by ${list.owner_email}`}</span>}
            </p>
          </div>
        </div>
        <button type="button" className="head-action" onClick={() => setSharing(true)}>
          {list.shared ? <Users size={17} /> : <UserPlus size={17} />}
          <span>{list.is_owner ? "Share" : "Members"}</span>
        </button>
      </header>

      <TaskBoard
        mode={{ kind: "list", listId: list.id }}
        initialItems={initialItems}
        onCountsChange={onCounts}
        allDone={
          <div className="task-empty all-done">
            <AllDoneArt className="art-lg" />
            <h2>All done</h2>
            <p className="muted">Every task in this list is finished.</p>
          </div>
        }
        empty={
          <div className="task-empty">
            <EmptyListArt className="art-lg" />
            <h2>Start with one small thing</h2>
            <p className="muted">Type it above and press Enter.</p>
          </div>
        }
      />

      <AnimatePresence>
        {sharing && (
          <ShareDialog listId={list.id} listName={list.name} isOwner={list.is_owner} onClose={() => setSharing(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}
