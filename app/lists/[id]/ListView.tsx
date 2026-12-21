"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Sparkles, Users } from "lucide-react";
import { plural } from "@/lib/api";
import ShareDialog from "../components/ShareDialog";
import TaskBoard from "../components/TaskBoard";
import type { BoardItem, List } from "../components/types";

export default function ListView({ list, initialItems }: { list: List; initialItems: BoardItem[] }) {
  const [counts, setCounts] = useState({ open: list.open_count, done: list.item_count - list.open_count });
  const [sharing, setSharing] = useState(false);
  const total = counts.open + counts.done;
  const progress = total > 0 ? Math.round((counts.done / total) * 100) : 0;
  const onCounts = useCallback((open: number, done: number) => setCounts({ open, done }), []);

  return (
    <div className="task-page">
      <Link href="/lists" className="back-link">
        <ArrowLeft size={17} />
        <span>All lists</span>
      </Link>

      <div className="task-heading">
        <div>
          <span className="eyebrow">{list.is_owner ? (list.shared ? "SHARED BY YOU" : "YOUR LIST") : `SHARED BY ${list.owner_email.toUpperCase()}`}</span>
          <h1>{list.name}</h1>
          <p className="muted">
            {counts.open === 0 ? "Everything is taken care of." : `${plural(counts.open, "task")} left to complete.`}
          </p>
        </div>
        <button type="button" className="button ghost share-button" onClick={() => setSharing(true)}>
          <Users size={17} /> {list.is_owner ? "Share" : "Shared"}
        </button>
      </div>

      <div className="task-overview">
        <div className="overview-numbers">
          <div>
            <strong>{total}</strong>
            <span>Total</span>
          </div>
          <div>
            <strong>{counts.open}</strong>
            <span>Remaining</span>
          </div>
          <div>
            <strong>{counts.done}</strong>
            <span>Completed</span>
          </div>
        </div>
        <div className="overview-progress">
          <div className="overview-progress-label">
            <span>Overall progress</span>
            <strong>{progress}%</strong>
          </div>
          <div
            className="progress-track"
            role="progressbar"
            aria-label="Task completion progress"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <motion.div className="progress-fill" animate={{ width: `${progress}%` }} transition={{ duration: 0.4 }} />
          </div>
        </div>
      </div>

      <TaskBoard
        mode={{ kind: "list", listId: list.id }}
        initialItems={initialItems}
        onCountsChange={onCounts}
        empty={
          <div className="task-empty">
            <div className="empty-icon">
              <Sparkles size={28} />
            </div>
            <h2>Nothing on your list yet</h2>
            <p className="muted">Add your first task above and start getting things done.</p>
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
