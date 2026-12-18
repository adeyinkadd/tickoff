"use client";

import Link from "next/link";
import { useState } from "react";
import { api, plural } from "@/lib/api";
import type { List } from "@/lib/store";

export default function ListsView({ initialLists }: { initialLists: List[] }) {
  const [lists, setLists] = useState(initialLists);
  const [name, setName] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function create(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim()) return setMessage("Give the list a name.");
    setBusy(true);
    setMessage(null);
    try {
      const { list } = await api<{ list: List }>("/api/lists", "POST", { name });
      setLists((current) => [...current, list]);
      setName("");
    } catch (err) {
      setMessage((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>My lists</h1>

      <form className="add-row" onSubmit={create} noValidate>
        <label htmlFor="new-list" className="visually-hidden">New list name</label>
        <input
          id="new-list"
          placeholder="New list name, e.g. Groceries"
          value={name}
          maxLength={100}
          onChange={(e) => setName(e.target.value)}
        />
        <button className="button primary" type="submit" disabled={busy}>Create list</button>
      </form>
      {message && <p className="alert" role="alert">{message}</p>}

      {lists.length === 0 ? (
        <div className="empty">
          <p>No lists yet.</p>
          <p className="muted">Type a name above and press Create list to make your first one.</p>
        </div>
      ) : (
        <ul className="cards">
          {lists.map((list) => (
            <ListRow
              key={list.id}
              list={list}
              onRenamed={(updated) => setLists((c) => c.map((l) => (l.id === updated.id ? updated : l)))}
              onDeleted={() => setLists((c) => c.filter((l) => l.id !== list.id))}
            />
          ))}
        </ul>
      )}
    </>
  );
}

function ListRow({
  list,
  onRenamed,
  onDeleted,
}: {
  list: List;
  onRenamed: (list: List) => void;
  onDeleted: () => void;
}) {
  const [mode, setMode] = useState<"view" | "rename" | "confirm">("view");
  const [draft, setDraft] = useState(list.name);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function rename(event: React.FormEvent) {
    event.preventDefault();
    if (!draft.trim()) return setMessage("Give the list a name.");
    setBusy(true);
    try {
      const { list: updated } = await api<{ list: List }>(`/api/lists/${list.id}`, "PATCH", { name: draft });
      onRenamed(updated);
      setMode("view");
      setMessage(null);
    } catch (err) {
      setMessage((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await api(`/api/lists/${list.id}`, "DELETE");
      onDeleted();
    } catch (err) {
      setMessage((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <li className="card list-card">
      {mode === "rename" ? (
        <form className="inline-edit" onSubmit={rename} noValidate>
          <label htmlFor={`rename-${list.id}`} className="visually-hidden">List name</label>
          <input
            id={`rename-${list.id}`}
            value={draft}
            maxLength={100}
            autoFocus
            onFocus={(e) => e.target.select()}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && (setMode("view"), setDraft(list.name), setMessage(null))}
          />
          <button className="button primary small" type="submit" disabled={busy}>Save</button>
          <button className="button ghost small" type="button" onClick={() => (setMode("view"), setDraft(list.name), setMessage(null))}>
            Cancel
          </button>
        </form>
      ) : (
        <div className="list-main">
          <Link href={`/lists/${list.id}`} className="list-link">
            <span className="list-name">{list.name}</span>
            <span className="count">
              {list.item_count === 0 ? "No items yet" : `${list.open_count} open of ${list.item_count}`}
            </span>
          </Link>
          {mode === "view" && (
            <div className="actions">
              <button className="button ghost small" onClick={() => setMode("rename")} aria-label={`Rename ${list.name}`}>Rename</button>
              <button className="button ghost small danger-text" onClick={() => setMode("confirm")} aria-label={`Delete ${list.name}`}>Delete</button>
            </div>
          )}
        </div>
      )}

      {mode === "confirm" && (
        <div className="confirm" role="alertdialog" aria-label={`Delete ${list.name}?`}>
          <p>
            Delete <strong>{list.name}</strong>
            {list.item_count > 0 ? ` and its ${plural(list.item_count, "item")}` : ""}? This can&apos;t be undone.
          </p>
          <div className="actions">
            <button className="button danger small" onClick={remove} disabled={busy} autoFocus>Delete list</button>
            <button className="button ghost small" onClick={() => setMode("view")}>Cancel</button>
          </div>
        </div>
      )}
      {message && <p className="alert" role="alert">{message}</p>}
    </li>
  );
}
