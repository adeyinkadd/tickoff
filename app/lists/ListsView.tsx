"use client";

import Link from "next/link";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  ListTodo,
  Pencil,
  Trash2,
  Check,
  X,
  ArrowUpRight,
  Sparkles,
} from "lucide-react";

import { api, plural } from "@/lib/api";
import type { List } from "@/lib/store";

export default function ListsView({ initialLists }: { initialLists: List[] }) {
  const [lists, setLists] = useState(initialLists);
  const [name, setName] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function create(event: React.FormEvent) {
    event.preventDefault();

    if (!name.trim()) {
      setMessage("Give the list a name.");
      return;
    }

    setBusy(true);
    setMessage(null);

    try {
      const { list } = await api<{ list: List }>("/api/lists", "POST", {
        name: name.trim(),
      });

      setLists((current) => [...current, list]);
      setName("");
    } catch (err) {
      setMessage((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="lists-page">
      <div className="lists-heading">
        <div>
          <span className="eyebrow">YOUR WORKSPACE</span>
          <h1>My lists</h1>
          <p className="muted">
            Keep everything organised, one list at a time.
          </p>
        </div>

        <motion.div
          className="lists-total"
          key={lists.length}
          initial={{ scale: 0.85 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 300 }}
        >
          <span>{lists.length}</span>
          <small>{lists.length === 1 ? "list" : "lists"}</small>
        </motion.div>
      </div>

      <form className="create-list-form" onSubmit={create} noValidate>
        <label htmlFor="new-list" className="visually-hidden">
          New list name
        </label>

        <Plus size={20} aria-hidden="true" />

        <input
          id="new-list"
          placeholder="Create a new list..."
          value={name}
          maxLength={100}
          onChange={(e) => setName(e.target.value)}
        />

        <button
          className="button primary"
          type="submit"
          disabled={busy || !name.trim()}
        >
          {busy ? "Creating..." : "Create list"}
        </button>
      </form>

      {message && (
        <p className="alert" role="alert">
          {message}
        </p>
      )}

      {lists.length === 0 ? (
        <motion.div
          className="lists-empty"
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="empty-icon">
            <Sparkles size={30} />
          </div>

          <h2>Your workspace is empty</h2>

          <p className="muted">
            Create your first list to start organising your tasks.
          </p>
        </motion.div>
      ) : (
        <div className="lists-section">
          <div className="section-heading">
            <h2>All lists</h2>
            <span>{lists.length} total</span>
          </div>

          <motion.ul className="cards" layout>
            <AnimatePresence mode="popLayout">
              {lists.map((list, index) => (
                <ListRow
                  key={list.id}
                  list={list}
                  index={index}
                  onRenamed={(updated) =>
                    setLists((current) =>
                      current.map((l) =>
                        l.id === updated.id ? updated : l
                      )
                    )
                  }
                  onDeleted={() =>
                    setLists((current) =>
                      current.filter((l) => l.id !== list.id)
                    )
                  }
                />
              ))}
            </AnimatePresence>
          </motion.ul>
        </div>
      )}
    </div>
  );
}

function ListRow({
  list,
  index,
  onRenamed,
  onDeleted,
}: {
  list: List;
  index: number;
  onRenamed: (list: List) => void;
  onDeleted: () => void;
}) {
  const [mode, setMode] = useState<"view" | "rename" | "confirm">("view");
  const [draft, setDraft] = useState(list.name);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const completed = list.item_count - list.open_count;

  const progress =
    list.item_count > 0
      ? Math.round((completed / list.item_count) * 100)
      : 0;

  async function rename(event: React.FormEvent) {
    event.preventDefault();

    if (!draft.trim()) {
      setMessage("Give the list a name.");
      return;
    }

    setBusy(true);
    setMessage(null);

    try {
      const { list: updated } = await api<{ list: List }>(
        `/api/lists/${list.id}`,
        "PATCH",
        { name: draft.trim() }
      );

      onRenamed(updated);
      setDraft(updated.name);
      setMode("view");
    } catch (err) {
      setMessage((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    setMessage(null);

    try {
      await api(
        list.is_owner ? `/api/lists/${list.id}` : `/api/lists/${list.id}/members/me`,
        "DELETE"
      );
      onDeleted();
    } catch (err) {
      setMessage((err as Error).message);
      setBusy(false);
    }
  }

  function cancelEdit() {
    setDraft(list.name);
    setMessage(null);
    setMode("view");
  }

  return (
    <motion.li
      className="card list-card"
      layout
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, height: 0 }}
      transition={{
        duration: 0.25,
        delay: index * 0.04,
      }}
      whileHover={mode === "view" ? { y: -3 } : undefined}
    >
      {mode === "rename" ? (
        <form className="inline-edit" onSubmit={rename} noValidate>
          <label
            htmlFor={`rename-${list.id}`}
            className="visually-hidden"
          >
            List name
          </label>

          <input
            id={`rename-${list.id}`}
            value={draft}
            maxLength={100}
            autoFocus
            onFocus={(e) => e.target.select()}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") cancelEdit();
            }}
          />

          <button
            className="icon-button success"
            type="submit"
            disabled={busy}
            aria-label="Save changes"
          >
            <Check size={18} />
          </button>

          <button
            className="icon-button"
            type="button"
            onClick={cancelEdit}
            disabled={busy}
            aria-label="Cancel editing"
          >
            <X size={18} />
          </button>
        </form>
      ) : (
        <div className="list-main">
          <Link href={`/lists/${list.id}`} className="list-link">
            <div className="list-icon">
              <ListTodo size={21} />
            </div>

            <div className="list-info">
              <span className="list-name">{list.name}</span>

              {!list.is_owner && (
                <span className="shared-by">Shared by {list.owner_email}</span>
              )}
              <span className="count">
                {list.item_count === 0
                  ? "No tasks yet"
                  : `${list.open_count} remaining · ${completed} completed`}
              </span>
            </div>

            <ArrowUpRight
              className="list-arrow"
              size={18}
              aria-hidden="true"
            />
          </Link>

          <div className="list-progress">
            <div
              className="progress-track"
              role="progressbar"
              aria-label={`${list.name} completion`}
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <motion.div
                className="progress-fill"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>

            <span>{progress}%</span>
          </div>

          {mode === "view" && (
            <div className="actions">
              <button
                className="icon-button"
                type="button"
                onClick={() => {
                  setDraft(list.name);
                  setMode("rename");
                  setMessage(null);
                }}
                aria-label={`Rename ${list.name}`}
                title="Rename"
              >
                <Pencil size={17} />
              </button>

              <button
                className="icon-button danger-text"
                type="button"
                onClick={() => {
                  setMode("confirm");
                  setMessage(null);
                }}
                aria-label={list.is_owner ? `Delete ${list.name}` : `Leave ${list.name}`}
                title={list.is_owner ? "Delete" : "Leave"}
              >
                <Trash2 size={17} />
              </button>
            </div>
          )}
        </div>
      )}

      <AnimatePresence>
        {mode === "confirm" && (
          <motion.div
            className="confirm"
            role="alertdialog"
            aria-label={`Delete ${list.name}?`}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
          >
            {list.is_owner ? (
              <p>
                Delete <strong>{list.name}</strong>
                {list.item_count > 0
                  ? ` and its ${plural(list.item_count, "item")}`
                  : ""}
                {list.shared ? " for everyone it's shared with" : ""}? This
                can't be undone.
              </p>
            ) : (
              <p>
                Leave <strong>{list.name}</strong>? You'll need{" "}
                {list.owner_email} to share it again.
              </p>
            )}

            <div className="actions">
              <button
                className="button danger small"
                onClick={remove}
                disabled={busy}
                type="button"
              >
                {busy
                  ? list.is_owner
                    ? "Deleting..."
                    : "Leaving..."
                  : list.is_owner
                    ? "Delete list"
                    : "Leave list"}
              </button>

              <button
                className="button ghost small"
                onClick={() => setMode("view")}
                disabled={busy}
                type="button"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {message && (
        <p className="alert" role="alert">
          {message}
        </p>
      )}
    </motion.li>
  );
}