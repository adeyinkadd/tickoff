"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Plus,
  Check,
  Pencil,
  Trash2,
  X,
  ListTodo,
  Sparkles,
  Trash,
} from "lucide-react";

import { api, plural } from "@/lib/api";
import type { Item, List } from "@/lib/store";

type Filter = "all" | "open" | "done";

export default function ListView({
  list,
  initialItems,
}: {
  list: List;
  initialItems: Item[];
}) {
  const [items, setItems] = useState(initialItems);
  const [text, setText] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const openCount = items.filter((i) => !i.done).length;
  const doneCount = items.length - openCount;

  const progress =
    items.length > 0
      ? Math.round((doneCount / items.length) * 100)
      : 0;

  const shown = useMemo(() => {
    const sorted = [...items].sort(
      (a, b) => Number(a.done) - Number(b.done)
    );

    return sorted.filter((i) =>
      filter === "all"
        ? true
        : filter === "open"
          ? !i.done
          : i.done
    );
  }, [items, filter]);

  const replace = (updated: Item) =>
    setItems((current) =>
      current.map((i) => (i.id === updated.id ? updated : i))
    );

  async function add(event: React.FormEvent) {
    event.preventDefault();

    if (!text.trim()) {
      setMessage("Write something for the item.");
      return;
    }

    setBusy(true);
    setMessage(null);

    try {
      const { item } = await api<{ item: Item }>(
        `/api/lists/${list.id}/items`,
        "POST",
        { text: text.trim() }
      );

      setItems((current) => [...current, item]);
      setText("");

      if (filter === "done") setFilter("all");
    } catch (err) {
      setMessage((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function clearCompleted() {
    if (busy) return;

    setBusy(true);
    setMessage(null);

    try {
      await api(`/api/lists/${list.id}/items?done=true`, "DELETE");

      setItems((current) => current.filter((i) => !i.done));
      setConfirmClear(false);
    } catch (err) {
      setMessage((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="task-page">
      <Link href="/lists" className="back-link">
        <ArrowLeft size={17} />
        <span>All lists</span>
      </Link>

      <div className="task-heading">
        <div>
          <span className="eyebrow">YOUR WORKSPACE</span>
          <h1>{list.name}</h1>
          <p className="muted">
            {openCount === 0
              ? "Everything is taken care of."
              : `${plural(openCount, "task")} left to complete.`}
          </p>
        </div>

        <div className="task-heading-icon">
          <ListTodo size={26} />
        </div>
      </div>

      <div className="task-overview">
        <div className="overview-numbers">
          <div>
            <strong>{items.length}</strong>
            <span>Total</span>
          </div>

          <div>
            <strong>{openCount}</strong>
            <span>Remaining</span>
          </div>

          <div>
            <strong>{doneCount}</strong>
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
            <motion.div
              className="progress-fill"
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.4 }}
            />
          </div>
        </div>
      </div>

      <form className="task-input-form" onSubmit={add} noValidate>
        <label htmlFor="new-item" className="visually-hidden">
          New task
        </label>

        <Plus size={20} aria-hidden="true" />

        <input
          id="new-item"
          placeholder="Add a task..."
          value={text}
          maxLength={500}
          onChange={(e) => setText(e.target.value)}
        />

        <button
          className="button primary"
          type="submit"
          disabled={busy || !text.trim()}
        >
          {busy ? "Adding..." : "Add task"}
        </button>
      </form>

      {message && (
        <p className="alert" role="alert">
          {message}
        </p>
      )}

      {items.length > 0 && (
        <div className="task-toolbar">
          <div className="task-filters" role="group" aria-label="Show tasks">
            {(["all", "open", "done"] as Filter[]).map((f) => (
              <button
                key={f}
                className={`task-filter${filter === f ? " active" : ""}`}
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
                type="button"
              >
                {f === "all"
                  ? `All (${items.length})`
                  : f === "open"
                    ? `Open (${openCount})`
                    : `Done (${doneCount})`}
              </button>
            ))}
          </div>

          {doneCount > 0 && !confirmClear && (
            <button
              className="clear-button"
              onClick={() => setConfirmClear(true)}
              type="button"
            >
              <Trash size={15} />
              Clear completed
            </button>
          )}
        </div>
      )}

      <AnimatePresence>
        {confirmClear && (
          <motion.div
            className="confirm"
            role="alertdialog"
            aria-label="Clear completed tasks?"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
          >
            <p>
              Delete {plural(doneCount, "completed task")}?
              This can't be undone.
            </p>

            <div className="actions">
              <button
                className="button danger small"
                onClick={clearCompleted}
                disabled={busy}
                type="button"
              >
                {busy ? "Deleting..." : "Delete tasks"}
              </button>

              <button
                className="button ghost small"
                onClick={() => setConfirmClear(false)}
                type="button"
                disabled={busy}
              >
                Cancel
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {items.length === 0 ? (
        <div className="task-empty">
          <div className="empty-icon">
            <Sparkles size={28} />
          </div>

          <h2>Nothing on your list yet</h2>
          <p className="muted">
            Add your first task above and start getting things done.
          </p>
        </div>
      ) : shown.length === 0 ? (
        <div className="task-empty compact">
          <div className="empty-icon">
            <Check size={28} />
          </div>

          <h2>
            {filter === "open"
              ? "You're all caught up!"
              : "No completed tasks yet"}
          </h2>

          <p className="muted">
            {filter === "open"
              ? "You've completed everything on this list."
              : "Completed tasks will appear here."}
          </p>
        </div>
      ) : (
        <ul className="task-items">
          <AnimatePresence initial={false}>
            {shown.map((item) => (
              <ItemRow
                key={item.id}
                item={item}
                onChange={replace}
                onDelete={() =>
                  setItems((current) =>
                    current.filter((i) => i.id !== item.id)
                  )
                }
              />
            ))}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
}

function ItemRow({
  item,
  onChange,
  onDelete,
}: {
  item: Item;
  onChange: (item: Item) => void;
  onDelete: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item.text);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function patch(changes: { text?: string; done?: boolean }) {
    if (busy) return false;

    setBusy(true);
    setMessage(null);

    try {
      const { item: updated } = await api<{ item: Item }>(
        `/api/items/${item.id}`,
        "PATCH",
        changes
      );

      onChange(updated);
      return true;
    } catch (err) {
      setMessage((err as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();

    if (!draft.trim()) {
      setMessage("Write something for the item.");
      return;
    }

    if (await patch({ text: draft.trim() })) {
      setEditing(false);
    }
  }

  async function remove() {
    if (busy) return;

    setBusy(true);
    setMessage(null);

    try {
      await api(`/api/items/${item.id}`, "DELETE");
      onDelete();
    } catch (err) {
      setMessage((err as Error).message);
      setBusy(false);
    }
  }

  function cancel() {
    setEditing(false);
    setDraft(item.text);
    setMessage(null);
  }

  return (
    <motion.li
      className={`task-item${item.done ? " completed" : ""}`}
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -15, height: 0, marginBottom: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div className="task-item-main">
        <motion.button
          className={`task-checkbox${item.done ? " checked" : ""}`}
          type="button"
          disabled={busy}
          onClick={() => patch({ done: !item.done })}
          whileTap={{ scale: 0.85 }}
          aria-label={
            item.done
              ? `Mark "${item.text}" as not done`
              : `Mark "${item.text}" as done`
          }
        >
          {item.done && <Check size={15} strokeWidth={3} />}
        </motion.button>

        {editing ? (
          <form className="task-edit-form" onSubmit={save} noValidate>
            <label
              htmlFor={`edit-${item.id}`}
              className="visually-hidden"
            >
              Task text
            </label>

            <input
              id={`edit-${item.id}`}
              value={draft}
              maxLength={500}
              autoFocus
              disabled={busy}
              onFocus={(e) => e.target.select()}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") cancel();
              }}
            />

            <button
              className="icon-button success"
              type="submit"
              disabled={busy}
              aria-label="Save task"
            >
              <Check size={17} />
            </button>

            <button
              className="icon-button"
              type="button"
              onClick={cancel}
              disabled={busy}
              aria-label="Cancel editing"
            >
              <X size={17} />
            </button>
          </form>
        ) : (
          <>
            <motion.span
              className="task-item-text"
              animate={{
                opacity: item.done ? 0.55 : 1,
              }}
            >
              {item.text}
            </motion.span>

            <div className="task-item-actions">
              <button
                className="icon-button"
                type="button"
                onClick={() => {
                  setDraft(item.text);
                  setEditing(true);
                }}
                disabled={busy}
                aria-label={`Edit "${item.text}"`}
                title="Edit"
              >
                <Pencil size={16} />
              </button>

              <button
                className="icon-button danger-text"
                type="button"
                onClick={remove}
                disabled={busy}
                aria-label={`Delete "${item.text}"`}
                title="Delete"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </>
        )}
      </div>

      {message && (
        <p className="alert" role="alert">
          {message}
        </p>
      )}
    </motion.li>
  );
}