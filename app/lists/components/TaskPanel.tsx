"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Calendar, Check, Clock, Plus, Star, Trash2, X } from "lucide-react";
import { generateKeyBetween } from "fractional-indexing";
import { api } from "@/lib/api";
import { dueLabel, isOverdue, timeLabel, todayIso } from "@/lib/dates";
import { buzz } from "@/lib/haptics";
import { playStar, playTick, playUnstar } from "@/lib/sound";
import { useToast } from "./Toaster";
import type { BoardItem, Subtask } from "./types";

type Props = {
  item: BoardItem;
  onClose: () => void;
  onPatch: (changes: Partial<BoardItem>) => Promise<boolean>;
  onLocal: (changes: Partial<BoardItem>) => void;
  onDelete: () => void;
};

export default function TaskPanel({ item, onClose, onPatch, onLocal, onDelete }: Props) {
  const toast = useToast();
  const [title, setTitle] = useState(item.text);
  const [note, setNote] = useState(item.note ?? "");
  const [noteState, setNoteState] = useState<"idle" | "saving" | "saved">("idle");
  const [subtasks, setSubtasks] = useState<Subtask[] | null>(null);
  const [newSub, setNewSub] = useState("");
  const noteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTitle(item.text);
    setNote(item.note ?? "");
    setNoteState("idle");
    setSubtasks(null);
    let live = true;
    api<{ subtasks: Subtask[] }>(`/api/items/${item.id}/subtasks`)
      .then(({ subtasks }) => live && setSubtasks(subtasks))
      .catch(() => live && setSubtasks([]));
    return () => {
      live = false;
    };
    // Only reload when another task opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    panelRef.current?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Docked beside the list on wide screens there is no backdrop, so a click anywhere outside the panel closes it.
  // Clicking another task switches to it instead, and menus, toasts and dialogs keep it open.
  useEffect(() => {
    const onDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (!target || panelRef.current?.contains(target)) return;
      if (target.closest(".task-row, .toast-region, .prefs, [role='dialog'], [role='alertdialog'], .tour-backdrop")) return;
      onClose();
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [onClose]);

  useEffect(() => () => {
    if (noteTimer.current) clearTimeout(noteTimer.current);
  }, []);

  // On wide screens the panel sits beside the list, and the list narrows to make room.
  useEffect(() => {
    document.body.classList.add("panel-open");
    return () => document.body.classList.remove("panel-open");
  }, []);

  function saveTitle() {
    const text = title.trim().replace(/\s+/g, " ");
    if (!text) {
      setTitle(item.text);
      return;
    }
    if (text !== item.text) void onPatch({ text });
  }

  function changeNote(value: string) {
    setNote(value);
    setNoteState("saving");
    if (noteTimer.current) clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(async () => {
      const ok = await onPatch({ note: value.trim() ? value : null });
      setNoteState(ok ? "saved" : "idle");
    }, 600);
  }

  function countSubtasks(list: Subtask[]) {
    onLocal({ subtask_count: list.length, subtask_done_count: list.filter((s) => s.done).length });
  }

  async function addSubtask(event: React.FormEvent) {
    event.preventDefault();
    const text = newSub.trim();
    if (!text || !subtasks) return;
    setNewSub("");
    try {
      const { subtask } = await api<{ subtask: Subtask }>(`/api/items/${item.id}/subtasks`, "POST", { text });
      const next = [...subtasks, subtask];
      setSubtasks(next);
      countSubtasks(next);
    } catch (err) {
      setNewSub(text);
      toast((err as Error).message, { tone: "error" });
    }
  }

  async function patchSubtask(sub: Subtask, changes: Partial<Subtask>) {
    if (!subtasks) return;
    const before = subtasks;
    const next = subtasks.map((s) => (s.id === sub.id ? { ...s, ...changes } : s));
    setSubtasks(next);
    countSubtasks(next);
    if (changes.done) buzz(35);
    try {
      await api(`/api/subtasks/${sub.id}`, "PATCH", changes);
    } catch (err) {
      setSubtasks(before);
      countSubtasks(before);
      toast((err as Error).message, { tone: "error" });
    }
  }

  async function removeSubtask(sub: Subtask) {
    if (!subtasks) return;
    const before = subtasks;
    const next = subtasks.filter((s) => s.id !== sub.id);
    setSubtasks(next);
    countSubtasks(next);
    try {
      await api(`/api/subtasks/${sub.id}`, "DELETE");
    } catch (err) {
      setSubtasks(before);
      countSubtasks(before);
      toast((err as Error).message, { tone: "error" });
    }
  }

  const overdue = isOverdue(item.due_date, item.done, item.due_time);

  return (
    <>
      <motion.div
        className="panel-backdrop"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      />
      <motion.aside
        ref={panelRef}
        tabIndex={-1}
        className="task-panel"
        role="dialog"
        aria-modal="true"
        aria-label={`Details for ${item.text}`}
        initial={{ opacity: 0, x: 40, y: 0 }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        exit={{ opacity: 0, x: 40 }}
        transition={{ type: "spring", stiffness: 420, damping: 36 }}
        drag={typeof window !== "undefined" && window.innerWidth < 760 ? "y" : false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.6 }}
        onDragEnd={(_e, info) => {
          if (info.offset.y > 120) onClose();
        }}
      >
        <div className="sheet-grip" aria-hidden="true" />
        <div className="panel-head">
          <motion.button
            className={`task-checkbox${item.done ? " checked" : ""}`}
            type="button"
            whileTap={{ scale: 0.8 }}
            onClick={() => {
              if (!item.done) {
                buzz([35, 50, 45]);
                playTick();
              }
              void onPatch({ done: !item.done });
            }}
            aria-pressed={item.done}
            aria-label={item.done ? "Mark as not done" : "Mark as done"}
          >
            <svg className="tick-svg" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6.5 12.5l3.6 3.6 7.4-8" />
            </svg>
          </motion.button>
          <label htmlFor="panel-title" className="visually-hidden">
            Task
          </label>
          <textarea
            id="panel-title"
            className="panel-title"
            rows={1}
            value={title}
            maxLength={500}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={saveTitle}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                (e.target as HTMLTextAreaElement).blur();
              }
            }}
          />
          <motion.button
            type="button"
            className={`icon-button star-button${item.important ? " on" : ""}`}
            whileTap={{ scale: 0.75 }}
            onClick={() => {
              if (item.important) playUnstar();
              else playStar();
              void onPatch({ important: !item.important });
            }}
            aria-pressed={item.important}
            aria-label={item.important ? "Remove star" : "Star this task"}
          >
            <Star size={19} fill={item.important ? "currentColor" : "none"} />
          </motion.button>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close details">
            <X size={19} />
          </button>
        </div>

        <section className="panel-section">
          <h3>Subtasks</h3>
          {subtasks === null ? (
            <div className="skeleton-row" aria-label="Loading subtasks" />
          ) : (
            <ul className="subtasks">
              <AnimatePresence initial={false}>
                {subtasks.map((sub, index) => (
                  <motion.li
                    key={sub.id}
                    className={`subtask${sub.done ? " done" : ""}`}
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, height: 0 }}
                  >
                    <motion.button
                      type="button"
                      className={`task-checkbox small${sub.done ? " checked" : ""}`}
                      whileTap={{ scale: 0.8 }}
                      onClick={() => patchSubtask(sub, { done: !sub.done })}
                      aria-pressed={sub.done}
                      aria-label={sub.done ? `Mark "${sub.text}" as not done` : `Mark "${sub.text}" as done`}
                    >
                      {sub.done && <Check size={12} strokeWidth={3} />}
                    </motion.button>
                    <input
                      className="subtask-text"
                      defaultValue={sub.text}
                      aria-label="Subtask"
                      maxLength={300}
                      onBlur={(e) => {
                        const text = e.target.value.trim();
                        if (text && text !== sub.text) void patchSubtask(sub, { text });
                        else e.target.value = sub.text;
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                        if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
                          e.preventDefault();
                          const to = e.key === "ArrowUp" ? index - 1 : index + 1;
                          if (to < 0 || to >= subtasks.length) return;
                          const without = subtasks.filter((s) => s.id !== sub.id);
                          const before = without[to - 1]?.position ?? null;
                          const after = without[to]?.position ?? null;
                          try {
                            const position = generateKeyBetween(before, after);
                            const next = [...without];
                            next.splice(to, 0, { ...sub, position });
                            const previous = subtasks;
                            setSubtasks(next);
                            void api(`/api/subtasks/${sub.id}`, "PATCH", { position }).catch(() => {
                              setSubtasks(previous);
                            });
                          } catch {
                            // Ignore invalid key generation bounds
                          }
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="icon-button small danger-text"
                      onClick={() => removeSubtask(sub)}
                      aria-label={`Delete subtask "${sub.text}"`}
                    >
                      <X size={15} />
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
          <form className="subtask-add" onSubmit={addSubtask}>
            <Plus size={16} aria-hidden="true" />
            <label htmlFor="new-subtask" className="visually-hidden">
              Add a subtask
            </label>
            <input
              id="new-subtask"
              placeholder="Add a step"
              value={newSub}
              maxLength={300}
              onChange={(e) => setNewSub(e.target.value)}
            />
          </form>
        </section>

        <section className="panel-section">
          <h3>Due</h3>
          <div className="due-row">
            <Calendar size={17} aria-hidden="true" />
            <label htmlFor="panel-due" className="visually-hidden">
              Due date
            </label>
            <input
              id="panel-due"
              type="date"
              value={item.due_date ?? ""}
              onChange={(e) => void onPatch(e.target.value ? { due_date: e.target.value } : { due_date: null, due_time: null })}
            />
            {item.due_date && (
              <span className={`due-hint${overdue ? " overdue" : ""}`}>
                {overdue ? `Overdue, ${dueLabel(item.due_date, item.due_time)}` : dueLabel(item.due_date, item.due_time)}
              </span>
            )}
          </div>
          <div className="due-quick">
            <button type="button" className="chip" onClick={() => void onPatch({ due_date: todayIso() })}>
              Today
            </button>
            <button
              type="button"
              className="chip"
              onClick={() => {
                const d = new Date(`${todayIso()}T12:00:00`);
                d.setDate(d.getDate() + 1);
                void onPatch({ due_date: d.toISOString().slice(0, 10) });
              }}
            >
              Tomorrow
            </button>
            <button
              type="button"
              className="chip"
              onClick={() => {
                const d = new Date(`${todayIso()}T12:00:00`);
                d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7));
                void onPatch({ due_date: d.toISOString().slice(0, 10) });
              }}
            >
              Next Monday
            </button>
            {item.due_date && (
              <button type="button" className="chip ghost" onClick={() => void onPatch({ due_date: null, due_time: null })}>
                Remove date
              </button>
            )}
          </div>
          {item.due_date && (
            <>
              <div className="due-row due-time-row">
                <Clock size={17} aria-hidden="true" />
                <label htmlFor="panel-time" className="visually-hidden">
                  Due time
                </label>
                <input
                  id="panel-time"
                  type="time"
                  step={300}
                  value={item.due_time ?? ""}
                  onChange={(e) => void onPatch({ due_time: e.target.value ? e.target.value.slice(0, 5) : null })}
                />
                <span className="due-hint">{item.due_time ? "Reminder 15 minutes before" : "Any time that day"}</span>
              </div>
              <div className="due-quick">
                {[
                  ["Morning", "09:00"],
                  ["Afternoon", "14:00"],
                  ["Evening", "18:00"],
                ].map(([name, time]) => (
                  <button
                    key={time}
                    type="button"
                    className={`chip${item.due_time === time ? " on" : ""}`}
                    aria-pressed={item.due_time === time}
                    onClick={() => void onPatch({ due_time: time })}
                  >
                    {name} {timeLabel(time)}
                  </button>
                ))}
                {item.due_time && (
                  <button type="button" className="chip ghost" onClick={() => void onPatch({ due_time: null })}>
                    Remove time
                  </button>
                )}
              </div>
            </>
          )}
        </section>

        <section className="panel-section grow">
          <h3>
            <label htmlFor="panel-note">Note</label>
            <span className="note-state" aria-live="polite">
              {noteState === "saving" ? "Saving..." : noteState === "saved" ? "Saved" : ""}
            </span>
          </h3>
          <textarea
            id="panel-note"
            className="panel-note"
            placeholder="Add details, links or anything to remember"
            value={note}
            maxLength={2000}
            onChange={(e) => changeNote(e.target.value)}
          />
        </section>

        <footer className="panel-foot">
          <span className="muted small">
            {item.done && item.completed_at
              ? `Completed ${new Date(item.completed_at).toLocaleDateString(undefined, { day: "numeric", month: "short" })}`
              : `Added ${new Date(item.created_at).toLocaleDateString(undefined, { day: "numeric", month: "short" })}`}
          </span>
          <button type="button" className="button ghost small danger-text" onClick={onDelete}>
            <Trash2 size={15} /> Delete task
          </button>
        </footer>
      </motion.aside>
    </>
  );
}
