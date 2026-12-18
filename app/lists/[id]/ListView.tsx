"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { api, plural } from "@/lib/api";
import type { Item, List } from "@/lib/store";

type Filter = "all" | "open" | "done";

export default function ListView({ list, initialItems }: { list: List; initialItems: Item[] }) {
  const [items, setItems] = useState(initialItems);
  const [text, setText] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const openCount = items.filter((i) => !i.done).length;
  const doneCount = items.length - openCount;

  // Open items first, then done ones, each in the order they were added.
  const shown = useMemo(() => {
    const sorted = [...items].sort((a, b) => Number(a.done) - Number(b.done));
    return sorted.filter((i) => (filter === "all" ? true : filter === "open" ? !i.done : i.done));
  }, [items, filter]);

  const replace = (updated: Item) => setItems((c) => c.map((i) => (i.id === updated.id ? updated : i)));

  async function add(event: React.FormEvent) {
    event.preventDefault();
    if (!text.trim()) return setMessage("Write something for the item.");
    setBusy(true);
    setMessage(null);
    try {
      const { item } = await api<{ item: Item }>(`/api/lists/${list.id}/items`, "POST", { text });
      setItems((c) => [...c, item]);
      setText("");
      if (filter === "done") setFilter("all");
    } catch (err) {
      setMessage((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function clearCompleted() {
    setBusy(true);
    try {
      await api(`/api/lists/${list.id}/items?done=true`, "DELETE");
      setItems((c) => c.filter((i) => !i.done));
      setConfirmClear(false);
    } catch (err) {
      setMessage((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Link href="/lists" className="back">← All lists</Link>
      <div className="list-header">
        <h1>{list.name}</h1>
        <span className="badge" aria-live="polite">{plural(openCount, "open item")}</span>
      </div>

      <form className="add-row" onSubmit={add} noValidate>
        <label htmlFor="new-item" className="visually-hidden">New item</label>
        <input
          id="new-item"
          placeholder="Add an item, e.g. Buy milk"
          value={text}
          maxLength={500}
          onChange={(e) => setText(e.target.value)}
          autoFocus
        />
        <button className="button primary" type="submit" disabled={busy}>Add</button>
      </form>
      {message && <p className="alert" role="alert">{message}</p>}

      {items.length > 0 && (
        <div className="toolbar">
          <div className="filters" role="group" aria-label="Show items">
            {(["all", "open", "done"] as Filter[]).map((f) => (
              <button
                key={f}
                className={`chip${filter === f ? " active" : ""}`}
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
              >
                {f === "all" ? `All ${items.length}` : f === "open" ? `Open ${openCount}` : `Done ${doneCount}`}
              </button>
            ))}
          </div>
          {doneCount > 0 && !confirmClear && (
            <button className="button ghost small" onClick={() => setConfirmClear(true)}>Clear done</button>
          )}
        </div>
      )}

      {confirmClear && (
        <div className="confirm" role="alertdialog" aria-label="Clear done items?">
          <p>Delete {plural(doneCount, "done item")}? This can&apos;t be undone.</p>
          <div className="actions">
            <button className="button danger small" onClick={clearCompleted} disabled={busy} autoFocus>Delete done items</button>
            <button className="button ghost small" onClick={() => setConfirmClear(false)}>Cancel</button>
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <div className="empty">
          <p>This list is empty.</p>
          <p className="muted">Add your first item above.</p>
        </div>
      ) : shown.length === 0 ? (
        <div className="empty">
          <p className="muted">{filter === "open" ? "Everything is done." : "Nothing is done yet."}</p>
        </div>
      ) : (
        <ul className="items">
          {shown.map((item) => (
            <ItemRow
              key={item.id}
              item={item}
              onChange={replace}
              onDelete={() => setItems((c) => c.filter((i) => i.id !== item.id))}
            />
          ))}
        </ul>
      )}
    </>
  );
}

function ItemRow({ item, onChange, onDelete }: { item: Item; onChange: (item: Item) => void; onDelete: () => void }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item.text);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function patch(changes: { text?: string; done?: boolean }) {
    setBusy(true);
    try {
      const { item: updated } = await api<{ item: Item }>(`/api/items/${item.id}`, "PATCH", changes);
      onChange(updated);
      setMessage(null);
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
    if (!draft.trim()) return setMessage("Write something for the item.");
    if (await patch({ text: draft })) setEditing(false);
  }

  async function remove() {
    setBusy(true);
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
    <li className={`item${item.done ? " done" : ""}`}>
      <div className="item-row">
        <input
          type="checkbox"
          className="tick"
          checked={item.done}
          disabled={busy}
          onChange={(e) => patch({ done: e.target.checked })}
          aria-label={item.done ? `Mark "${item.text}" as not done` : `Mark "${item.text}" as done`}
        />
        {editing ? (
          <form className="inline-edit" onSubmit={save} noValidate>
            <label htmlFor={`edit-${item.id}`} className="visually-hidden">Item text</label>
            <input
              id={`edit-${item.id}`}
              value={draft}
              maxLength={500}
              autoFocus
              onFocus={(e) => e.target.select()}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && cancel()}
            />
            <button className="button primary small" type="submit" disabled={busy}>Save</button>
            <button className="button ghost small" type="button" onClick={cancel}>Cancel</button>
          </form>
        ) : (
          <>
            <span className="item-text" onDoubleClick={() => setEditing(true)}>{item.text}</span>
            <div className="actions">
              <button className="button ghost small" onClick={() => setEditing(true)} aria-label={`Edit "${item.text}"`}>Edit</button>
              <button className="button ghost small danger-text" onClick={remove} disabled={busy} aria-label={`Delete "${item.text}"`}>
                Delete
              </button>
            </div>
          </>
        )}
      </div>
      {message && <p className="alert" role="alert">{message}</p>}
    </li>
  );
}
