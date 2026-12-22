"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Plus, Trash } from "lucide-react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { generateKeyBetween } from "fractional-indexing";
import { api, plural } from "@/lib/api";
import { buzz } from "@/lib/haptics";
import { playAllDone, playStar, playTick, playUnstar } from "@/lib/sound";
import TaskPanel from "./TaskPanel";
import TaskRow, { DragHandle } from "./TaskRow";
import { useToast } from "./Toaster";
import ListBadge from "./ListBadge";
import { announceListChange, colorClass } from "@/lib/listStyle";
import type { BoardItem } from "./types";

type Mode =
  | { kind: "list"; listId: string }
  | { kind: "view"; view: "all" | "important" | "planned" }
  | { kind: "search" };

const byPosition = (a: BoardItem, b: BoardItem) =>
  a.position < b.position ? -1 : a.position > b.position ? 1 : a.created_at < b.created_at ? -1 : 1;

// Fixed scatter for the all done confetti, so every celebration looks the same and renders the same on server and client.
const CONFETTI = Array.from({ length: 22 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  const angle = -Math.PI / 2 + (r(1) - 0.5) * Math.PI * 1.5;
  const power = 70 + r(2) * 90;
  return {
    "--x": `${Math.round(Math.cos(angle) * power * 1.6)}px`,
    "--y": `${Math.round(Math.sin(angle) * power)}px`,
    "--r": `${Math.round((r(3) - 0.5) * 900)}deg`,
    "--delay": `${Math.round(r(4) * 90)}ms`,
  } as React.CSSProperties;
});

export default function TaskBoard({
  mode,
  initialItems,
  empty,
  onCountsChange,
  highlight,
  allDone,
}: {
  mode: Mode;
  initialItems: BoardItem[];
  empty: React.ReactNode;
  onCountsChange?: (open: number, done: number) => void;
  highlight?: string;
  /** Shown above Completed once every task in a list is ticked. */
  allDone?: React.ReactNode;
}) {
  const toast = useToast();
  const [items, setItems] = useState<BoardItem[]>(initialItems);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showCompleted, setShowCompleted] = useState(true);
  const [text, setText] = useState("");
  const [adding, setAdding] = useState(false);
  const [settling, setSettling] = useState<Set<string>>(() => new Set());
  const itemsRef = useRef(items);
  itemsRef.current = items;

  useEffect(() => setItems(initialItems), [initialItems]);

  // Near-live sync: while the board is on screen, check the server every 10 seconds and whenever
  // you come back to the tab, so changes from your other devices and from people you share with show up.
  const applyingRef = useRef(false);
  const lastLocalRef = useRef(0);
  const settlingRef = useRef(0);
  useEffect(() => {
    if (applyingRef.current) applyingRef.current = false;
    else lastLocalRef.current = Date.now();
  }, [items]);
  useEffect(() => {
    settlingRef.current = settling.size;
  }, [settling]);
  const syncUrl =
    mode.kind === "list" ? `/api/lists/${mode.listId}/items` : mode.kind === "view" ? `/api/views/${mode.view}` : null;
  useEffect(() => {
    const url = syncUrl;
    if (!url) return;
    const signature = (list: BoardItem[]) =>
      JSON.stringify(
        list.map((i) => [i.id, i.text, i.done, i.important, i.due_date, i.due_time, i.note, i.position, i.subtask_count, i.subtask_done_count]),
      );
    let stopped = false;
    let running = false;
    const check = async () => {
      if (stopped || running || document.visibilityState !== "visible") return;
      if (settlingRef.current > 0 || Date.now() - lastLocalRef.current < 4000) return;
      running = true;
      try {
        const { items: fresh } = await api<{ items: BoardItem[] }>(url);
        if (stopped || settlingRef.current > 0 || Date.now() - lastLocalRef.current < 4000) return;
        setItems((current) => {
          if (signature(current) === signature(fresh)) return current;
          applyingRef.current = true;
          announceListChange();
          return fresh;
        });
      } catch {
        // Offline or the list is gone; the next check tries again.
      } finally {
        running = false;
      }
    };
    const timer = window.setInterval(check, 10_000);
    const onVisible = () => document.visibilityState === "visible" && void check();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [syncUrl]);

  const isList = mode.kind === "list";
  const open = useMemo(() => {
    const list = items.filter((i) => !i.done || settling.has(i.id));
    return isList ? [...list].sort(byPosition) : list;
  }, [items, isList, settling]);
  const done = useMemo(
    () =>
      items
        .filter((i) => i.done && !settling.has(i.id))
        .sort((a, b) => (b.completed_at ?? "").localeCompare(a.completed_at ?? "")),
    [items, settling],
  );
  const openCount = open.filter((i) => !i.done).length;

  // The all done scene gets a confetti moment only when your own tick just cleared the list.
  const lastTickRef = useRef(0);
  const [celebrate, setCelebrate] = useState(false);
  useEffect(() => {
    if (open.length !== 0 || Date.now() - lastTickRef.current > 3000) return;
    lastTickRef.current = 0;
    setCelebrate(true);
    buzz([40, 80, 40, 80, 90]);
    playAllDone();
    window.dispatchEvent(new CustomEvent("tickoff:cheer"));
    const t = setTimeout(() => setCelebrate(false), 2200);
    return () => clearTimeout(t);
  }, [open.length]);

  useEffect(
    () => onCountsChange?.(openCount, items.length - openCount),
    [openCount, items.length, onCountsChange],
  );

  const replace = useCallback((updated: BoardItem) => {
    setItems((current) => current.map((i) => (i.id === updated.id ? { ...i, ...updated, list_name: i.list_name } : i)));
  }, []);

  const local = useCallback((id: string, changes: Partial<BoardItem>) => {
    setItems((current) => current.map((i) => (i.id === id ? { ...i, ...changes } : i)));
  }, []);

  /** Changes the screen first, then the server; puts it back if the server says no. */
  const patch = useCallback(
    async (id: string, changes: Partial<BoardItem>): Promise<boolean> => {
      const before = itemsRef.current.find((i) => i.id === id);
      if (!before) return false;
      const optimistic: Partial<BoardItem> = { ...changes };
      if (changes.done === true && !before.done) optimistic.completed_at = new Date().toISOString();
      if (changes.done === false) optimistic.completed_at = null;
      local(id, optimistic);
      try {
        const { item } = await api<{ item: BoardItem }>(`/api/items/${id}`, "PATCH", changes);
        replace(item);
        return true;
      } catch (err) {
        local(id, before);
        toast((err as Error).message, { tone: "error" });
        return false;
      }
    },
    [local, replace, toast],
  );

  const toggle = useCallback(
    (item: BoardItem) => {
      const nowDone = !item.done;
      if (nowDone) {
        buzz([35, 50, 45]);
        playTick();
        lastTickRef.current = Date.now();
        // The ticked row stays in place long enough to see the check and the strike, then slides into Completed.
        setSettling((current) => new Set(current).add(item.id));
        setTimeout(() => {
          setSettling((current) => {
            const next = new Set(current);
            next.delete(item.id);
            return next;
          });
        }, 760);
      }
      void patch(item.id, { done: nowDone }).then((ok) => {
        if (ok && nowDone) toast(`Completed "${shorten(item.text)}"`, { undo: () => void patch(item.id, { done: false }) });
      });
    },
    [patch, toast],
  );

  const remove = useCallback(
    async (item: BoardItem) => {
      const index = itemsRef.current.findIndex((i) => i.id === item.id);
      setItems((current) => current.filter((i) => i.id !== item.id));
      if (selectedId === item.id) setSelectedId(null);
      buzz(50);
      try {
        await api(`/api/items/${item.id}`, "DELETE");
        toast(`Deleted "${shorten(item.text)}"`, {
          undo: async () => {
            try {
              const { item: restored } = await api<{ item: BoardItem }>(`/api/items/${item.id}/restore`, "POST");
              setItems((current) => {
                const next = [...current];
                next.splice(Math.min(index, next.length), 0, { ...restored, list_name: item.list_name });
                return next;
              });
            } catch (err) {
              toast((err as Error).message, { tone: "error" });
            }
          },
        });
      } catch (err) {
        setItems((current) => {
          const next = [...current];
          next.splice(Math.min(index, next.length), 0, item);
          return next;
        });
        toast((err as Error).message, { tone: "error" });
      }
    },
    [selectedId, toast],
  );

  async function add(event: React.FormEvent) {
    event.preventDefault();
    if (mode.kind !== "list") return;
    const value = text.trim();
    if (!value || adding) return;
    setAdding(true);
    setText("");
    try {
      const { item } = await api<{ item: BoardItem }>(`/api/lists/${mode.listId}/items`, "POST", { text: value });
      setItems((current) => [...current, item]);
    } catch (err) {
      setText(value);
      toast((err as Error).message, { tone: "error" });
    } finally {
      setAdding(false);
    }
  }

  async function clearCompleted() {
    if (mode.kind !== "list") return;
    const cleared = done;
    setItems((current) => current.filter((i) => !i.done));
    try {
      const { ids } = await api<{ ids: string[] }>(`/api/lists/${mode.listId}/items?done=true`, "DELETE");
      toast(`Cleared ${plural(ids.length, "completed task")}`, {
        undo: async () => {
          const restored = await Promise.all(
            ids.map((id) => api<{ item: BoardItem }>(`/api/items/${id}/restore`, "POST").then((r) => r.item).catch(() => null)),
          );
          setItems((current) => [...current, ...restored.filter((i): i is BoardItem => Boolean(i))]);
        },
      });
    } catch (err) {
      setItems((current) => [...current, ...cleared]);
      toast((err as Error).message, { tone: "error" });
    }
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function onDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = open.findIndex((i) => i.id === active.id);
    const to = open.findIndex((i) => i.id === over.id);
    if (from < 0 || to < 0) return;
    const without = open.filter((i) => i.id !== active.id);
    const before = without[to - 1]?.position ?? null;
    const after = without[to]?.position ?? null;
    let position: string;
    try {
      position = generateKeyBetween(before, after);
    } catch {
      return;
    }
    buzz(25);
    void patch(String(active.id), { position });
  }

  const boardRef = useRef<HTMLDivElement>(null);

  // Laptop shortcuts: arrows move between tasks, Space ticks, Delete removes with Undo.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (selectedId || event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable=true], [role=dialog]")) return;
      const board = boardRef.current;
      if (!board) return;
      const rows = Array.from(board.querySelectorAll<HTMLButtonElement>("[data-task-id] .task-open"));
      if (rows.length === 0) return;
      const current = target?.closest<HTMLElement>("[data-task-id]");
      const index = current ? rows.findIndex((r) => current.contains(r)) : -1;

      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const next = event.key === "ArrowDown" ? Math.min(index + 1, rows.length - 1) : Math.max(index - 1, 0);
        rows[index < 0 ? 0 : next]?.focus();
        return;
      }
      if (!current) return;
      const item = itemsRef.current.find((i) => i.id === current.dataset.taskId);
      if (!item) return;
      if (event.key === " " && !target?.classList.contains("task-checkbox")) {
        event.preventDefault();
        toggle(item);
      } else if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        const focusNext = rows[index + 1] ?? rows[index - 1];
        void remove(item);
        setTimeout(() => focusNext?.focus(), 50);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedId, toggle, remove]);

  const selected = items.find((i) => i.id === selectedId) ?? null;
  const showList = mode.kind !== "list";

  const rowHandlers = (item: BoardItem) => ({
    onToggle: () => toggle(item),
    onStar: () => {
      buzz(25);
      if (item.important) playUnstar();
      else playStar();
      void patch(item.id, { important: !item.important });
    },
    onOpen: () => setSelectedId(item.id),
    onDelete: () => void remove(item),
  });

  const groups = useMemo(() => {
    if (mode.kind !== "view" || mode.view !== "all") return null;
    const map = new Map<string, BoardItem[]>();
    for (const item of open) {
      const key = item.list_name ?? "";
      map.set(key, [...(map.get(key) ?? []), item]);
    }
    return [...map.entries()];
  }, [mode, open]);

  return (
    <div className="board" ref={boardRef}>
      {mode.kind === "list" && (
        <form className={`add-bar${text.trim() ? " has-text" : ""}`} onSubmit={add} noValidate>
          <label htmlFor="new-item" className="visually-hidden">
            New task
          </label>
          <span className="add-ring" aria-hidden="true">
            <Plus size={16} strokeWidth={2.4} />
          </span>
          <input
            id="new-item"
            placeholder="Add a task"
            value={text}
            maxLength={500}
            autoComplete="off"
            enterKeyHint="done"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setText("");
                (e.target as HTMLInputElement).blur();
              }
            }}
          />
          <AnimatePresence>
            {text.trim() && (
              <motion.button
                className="add-submit"
                type="submit"
                disabled={adding}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.12 }}
              >
                Add
              </motion.button>
            )}
          </AnimatePresence>
        </form>
      )}

      {items.length === 0 ? (
        empty
      ) : (
        <>
          {mode.kind === "list" ? (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
              <SortableContext items={open.map((i) => i.id)} strategy={verticalListSortingStrategy}>
                {open.length > 0 && (
                  <ul className="task-items" aria-label="Open tasks">
                    <AnimatePresence initial={false}>
                      {open.map((item) => (
                        <SortableTask
                          key={item.id}
                          item={item}
                          selected={item.id === selectedId}
                          justTicked={settling.has(item.id)}
                          highlight={highlight}
                          {...rowHandlers(item)}
                        />
                      ))}
                    </AnimatePresence>
                  </ul>
                )}
              </SortableContext>
            </DndContext>
          ) : groups ? (
            groups.map(([name, list]) => (
              <section key={name} className={`task-group ${colorClass(list[0]?.list_color)}`}>
                <h2 className="group-title">
                  <ListBadge icon={list[0]?.list_icon ?? null} color={list[0]?.list_color ?? "green"} shared={list[0]?.list_shared} size="sm" />
                  {name}
                  <span className="group-count">{list.length}</span>
                </h2>
                <ul className="task-items">
                  <AnimatePresence initial={false}>
                    {list.map((item) => (
                      <TaskRow
                        key={item.id}
                        item={item}
                        selected={item.id === selectedId}
                        justTicked={settling.has(item.id)}
                          highlight={highlight}
                        {...rowHandlers(item)}
                      />
                    ))}
                  </AnimatePresence>
                </ul>
              </section>
            ))
          ) : (
            <ul className="task-items">
              <AnimatePresence initial={false}>
                {open.map((item) => (
                  <TaskRow
                    key={item.id}
                    item={item}
                    showList={showList}
                    selected={item.id === selectedId}
                    justTicked={settling.has(item.id)}
                          highlight={highlight}
                    {...rowHandlers(item)}
                  />
                ))}
              </AnimatePresence>
            </ul>
          )}

          {allDone && open.length === 0 && done.length > 0 && (
            <div className={`all-done-wrap${celebrate ? " celebrate" : ""}`}>
              {allDone}
              {celebrate && (
                <span className="confetti" aria-hidden="true">
                  {CONFETTI.map((c, i) => (
                    <i key={i} style={c} />
                  ))}
                </span>
              )}
            </div>
          )}

          {done.length > 0 && (
            <section className="completed-group">
              <div className="completed-head">
                <button
                  type="button"
                  className="completed-toggle"
                  aria-expanded={showCompleted}
                  onClick={() => setShowCompleted((v) => !v)}
                >
                  <motion.span animate={{ rotate: showCompleted ? 0 : -90 }} className="chevron">
                    <ChevronDown size={16} />
                  </motion.span>
                  Completed <span className="completed-count">{done.length}</span>
                </button>
                {mode.kind === "list" && (
                  <button type="button" className="clear-button" onClick={clearCompleted}>
                    <Trash size={14} /> Clear
                  </button>
                )}
              </div>
              <AnimatePresence initial={false}>
                {showCompleted && (
                  <motion.ul
                    className="task-items"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                  >
                    <AnimatePresence initial={false}>
                      {done.map((item) => (
                        <TaskRow key={item.id} item={item} showList={showList} highlight={highlight} selected={item.id === selectedId} {...rowHandlers(item)} />
                      ))}
                    </AnimatePresence>
                  </motion.ul>
                )}
              </AnimatePresence>
            </section>
          )}
        </>
      )}

      <AnimatePresence>
        {selected && (
          <TaskPanel
            key={selected.id}
            item={selected}
            onClose={() => setSelectedId(null)}
            onPatch={(changes) => patch(selected.id, changes)}
            onLocal={(changes) => local(selected.id, changes)}
            onDelete={() => void remove(selected)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function SortableTask(props: { item: BoardItem; selected: boolean } & Omit<React.ComponentProps<typeof TaskRow>, "item">) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: props.item.id });
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 5 : undefined,
  };
  return (
    <TaskRow
      {...props}
      ref={setNodeRef}
      style={style}
      dragging={isDragging}
      animateLayout={false}
      dragHandle={<DragHandle {...attributes} {...listeners} />}
    />
  );
}

function shorten(text: string): string {
  return text.length > 40 ? `${text.slice(0, 38)}...` : text;
}
