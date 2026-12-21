"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronRight, MoreHorizontal, Pencil, Plus, Trash2, X } from "lucide-react";
import { api, plural } from "@/lib/api";
import { EmptyListArt } from "@/components/Art";
import { announceListChange, colorClass } from "@/lib/listStyle";
import ListBadge from "./components/ListBadge";
import type { List } from "@/lib/store";

export default function ListsView({ initialLists }: { initialLists: List[] }) {
  const [lists, setLists] = useState(initialLists);
  const [name, setName] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const openTotal = lists.reduce((sum, l) => sum + l.open_count, 0);

  async function create(event: React.FormEvent) {
    event.preventDefault();
    const value = name.trim();
    if (!value) {
      setMessage("Give the list a name.");
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const { list } = await api<{ list: List }>("/api/lists", "POST", { name: value });
      setLists((current) => [...current, list]);
      setName("");
      announceListChange();
    } catch (err) {
      setMessage((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="task-page list-page lists-home">
      <header className="list-head">
        <div className="list-title">
          <div className="list-title-text">
            <h1 className="plain-title">Lists</h1>
            <p className="list-sub">
              {lists.length > 0 && <span>{plural(lists.length, "list")}</span>}
              {openTotal > 0 && <span>{openTotal} open tasks</span>}
            </p>
          </div>
        </div>
      </header>

      <form className={`add-bar${name.trim() ? " has-text" : ""}`} onSubmit={create} noValidate>
        <label htmlFor="new-list" className="visually-hidden">
          New list name
        </label>
        <span className="add-ring" aria-hidden="true">
          <Plus size={16} strokeWidth={2.4} />
        </span>
        <input
          id="new-list"
          placeholder="New list"
          value={name}
          maxLength={100}
          autoComplete="off"
          enterKeyHint="done"
          onChange={(e) => setName(e.target.value)}
          aria-invalid={Boolean(message)}
          aria-describedby={message ? "new-list-error" : undefined}
        />
        <AnimatePresence>
          {name.trim() && (
            <motion.button
              className="add-submit"
              type="submit"
              disabled={busy}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.12 }}
            >
              Create
            </motion.button>
          )}
        </AnimatePresence>
      </form>
      {message && (
        <p className="field-error" id="new-list-error" role="alert">
          {message}
        </p>
      )}

      {lists.length === 0 ? (
        <motion.div className="task-empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }}>
          <EmptyListArt className="art-lg" />
          <h2>Make your first list</h2>
          <p className="muted">Groceries, school, anything. Name it above.</p>
        </motion.div>
      ) : (
        <div className="board">
          <ul className="task-items list-rows">
            <AnimatePresence initial={false}>
              {lists.map((list) => (
                <ListRow
                  key={list.id}
                  list={list}
                  onChanged={(updated) => {
                    setLists((current) => current.map((l) => (l.id === updated.id ? { ...l, ...updated } : l)));
                    announceListChange();
                  }}
                  onDeleted={() => {
                    setLists((current) => current.filter((l) => l.id !== list.id));
                    announceListChange();
                  }}
                />
              ))}
            </AnimatePresence>
          </ul>
        </div>
      )}
    </div>
  );
}

function ListRow({
  list,
  onChanged,
  onDeleted,
}: {
  list: List;
  onChanged: (list: List) => void;
  onDeleted: () => void;
}) {
  const [mode, setMode] = useState<"view" | "rename" | "confirm" | "menu">("view");
  const [draft, setDraft] = useState(list.name);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function rename(event: React.FormEvent) {
    event.preventDefault();
    if (!draft.trim()) {
      setMessage("Give the list a name.");
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const { list: updated } = await api<{ list: List }>(`/api/lists/${list.id}`, "PATCH", { name: draft.trim() });
      onChanged(updated);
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
      await api(list.is_owner ? `/api/lists/${list.id}` : `/api/lists/${list.id}/members/me`, "DELETE");
      onDeleted();
    } catch (err) {
      setMessage((err as Error).message);
      setBusy(false);
    }
  }

  const cancel = () => {
    setDraft(list.name);
    setMessage(null);
    setMode("view");
  };

  return (
    <motion.li
      className={`task-row list-row ${colorClass(list.color)}`}
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0, transition: { duration: 0.2 } }}
      transition={{ type: "spring", stiffness: 500, damping: 40 }}
    >
      {mode === "rename" ? (
        <form className="task-item-main list-rename" onSubmit={rename} noValidate>
          <ListBadge icon={list.icon} color={list.color} shared={list.shared} size="md" />
          <label htmlFor={`rename-${list.id}`} className="visually-hidden">
            List name
          </label>
          <input
            id={`rename-${list.id}`}
            value={draft}
            maxLength={100}
            autoFocus
            onFocus={(e) => e.target.select()}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && cancel()}
          />
          <button className="row-icon ok" type="submit" disabled={busy} aria-label="Save name">
            <Check size={18} />
          </button>
          <button className="row-icon" type="button" onClick={cancel} disabled={busy} aria-label="Cancel">
            <X size={18} />
          </button>
        </form>
      ) : (
        <div className="task-item-main">
          <Link href={`/lists/${list.id}`} className="list-row-link">
            <ListBadge icon={list.icon} color={list.color} shared={list.shared} size="md" />
            <span className="list-row-text">
              <span className="list-row-name">{list.name}</span>
              <span className="list-row-meta">
                {list.item_count === 0
                  ? "No tasks yet"
                  : list.open_count === 0
                    ? "All done"
                    : `${list.open_count} open`}
                {!list.is_owner && ` · Shared by ${list.owner_email}`}
                {list.is_owner && list.shared && " · Shared"}
              </span>
            </span>
          </Link>
          <div className="task-item-actions list-row-actions">
            <button
              className="row-icon"
              type="button"
              onClick={() => {
                setDraft(list.name);
                setMode("rename");
              }}
              aria-label={`Rename ${list.name}`}
              title="Rename"
            >
              <Pencil size={16} />
            </button>
            <button
              className="row-icon danger"
              type="button"
              onClick={() => setMode("confirm")}
              aria-label={list.is_owner ? `Delete ${list.name}` : `Leave ${list.name}`}
              title={list.is_owner ? "Delete" : "Leave"}
            >
              <Trash2 size={16} />
            </button>
          </div>
          <button
            className="row-icon list-row-more"
            type="button"
            onClick={() => setMode(mode === "menu" ? "view" : "menu")}
            aria-label={`More for ${list.name}`}
            aria-expanded={mode === "menu"}
          >
            <MoreHorizontal size={18} />
          </button>
          <ChevronRight size={18} className="list-row-chevron" aria-hidden="true" />
        </div>
      )}

      <AnimatePresence>
        {mode === "menu" && (
          <motion.div
            className="row-confirm"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <div className="row-confirm-inner row-menu">
              <button
                className="button ghost small"
                type="button"
                onClick={() => {
                  setDraft(list.name);
                  setMode("rename");
                }}
              >
                <Pencil size={15} /> Rename
              </button>
              <button className="button ghost small danger-text" type="button" onClick={() => setMode("confirm")}>
                <Trash2 size={15} /> {list.is_owner ? "Delete" : "Leave"}
              </button>
            </div>
          </motion.div>
        )}
        {mode === "confirm" && (
          <motion.div
            className="row-confirm"
            role="alertdialog"
            aria-label={list.is_owner ? `Delete ${list.name}?` : `Leave ${list.name}?`}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <div className="row-confirm-inner">
              <p>
                {list.is_owner ? (
                  <>
                    <strong>Delete &ldquo;{list.name}&rdquo;?</strong>{" "}
                    {list.item_count > 0 ? `It has ${plural(list.item_count, "task")}. ` : ""}
                    {list.shared ? "It goes for everyone it's shared with. " : ""}This can&apos;t be undone.
                  </>
                ) : (
                  <>
                    <strong>Leave &ldquo;{list.name}&rdquo;?</strong> {list.owner_email} would have to share it again.
                  </>
                )}
              </p>
              <div className="row-confirm-actions">
                <button className="button ghost small" type="button" onClick={() => setMode("view")} disabled={busy}>
                  Cancel
                </button>
                <button className="button danger small" type="button" onClick={remove} disabled={busy} autoFocus>
                  {busy ? (list.is_owner ? "Deleting..." : "Leaving...") : list.is_owner ? "Delete" : "Leave"}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {message && (
        <p className="field-error row-error" role="alert">
          {message}
        </p>
      )}
    </motion.li>
  );
}
