"use client";

import { forwardRef, useEffect, useState } from "react";
import { motion, useMotionValue, useTransform } from "framer-motion";
import { Calendar, Check, GripVertical, ListChecks, StickyNote, Star, Trash2 } from "lucide-react";
import { dueLabel, isOverdue, todayIso } from "@/lib/dates";
import { colorClass } from "@/lib/listStyle";
import { buzz } from "@/lib/haptics";
import type { BoardItem } from "./types";

type Props = {
  item: BoardItem;
  showList?: boolean;
  selected?: boolean;
  dragHandle?: React.ReactNode;
  onToggle: () => void;
  onStar: () => void;
  onOpen: () => void;
  onDelete: () => void;
  style?: React.CSSProperties;
  dragging?: boolean;
  animateLayout?: boolean;
  rowProps?: React.HTMLAttributes<HTMLLIElement>;
  /** True for the half second after the user ticks the task, while it settles into Completed. */
  justTicked?: boolean;
  /** Search words to mark in the task's text. */
  highlight?: string;
};

const TaskRow = forwardRef<HTMLLIElement, Props>(function TaskRow(
  { item, showList, selected, dragHandle, onToggle, onStar, onOpen, onDelete, style, dragging, animateLayout = true, rowProps, justTicked, highlight },
  ref,
) {
  const overdue = isOverdue(item.due_date, item.done, item.due_time);
  const touch = useCoarsePointer();
  const x = useMotionValue(0);
  const doneHint = useTransform(x, [0, 90], [0, 1]);
  const deleteHint = useTransform(x, [-90, 0], [1, 0]);
  const [armed, setArmed] = useState<"done" | "delete" | null>(null);
  const hasMeta = showList || item.subtask_count > 0 || item.note || item.due_date;
  const dueText = item.due_date ? dueLabel(item.due_date, item.due_time) : null;
  const dueTone = !item.due_date || item.done ? "" : overdue ? " overdue" : item.due_date === todayIso() ? " today" : "";

  return (
    <motion.li
      ref={ref}
      style={style}
      layout={animateLayout && !dragging}
      {...(rowProps as object)}
      data-task-id={item.id}
      className={`task-item task-row${item.done ? " completed" : ""}${justTicked ? " ticking" : ""}${selected ? " selected" : ""}${dragging ? " dragging" : ""}`}
      initial={animateLayout ? { opacity: 0, y: 8 } : false}
      animate={animateLayout ? { opacity: 1, y: 0 } : { opacity: 1 }}
      exit={dragging ? undefined : { opacity: 0, height: 0, transition: { duration: 0.2, ease: [0.2, 0.8, 0.2, 1] } }}
      transition={{ type: "spring", stiffness: 500, damping: 38 }}
    >
      {touch && (
        <>
          <motion.span className="swipe-hint swipe-done" style={{ opacity: doneHint }} aria-hidden="true">
            <Check size={18} strokeWidth={3} /> {item.done ? "Not done" : "Done"}
          </motion.span>
          <motion.span className="swipe-hint swipe-delete" style={{ opacity: deleteHint }} aria-hidden="true">
            Delete <Trash2 size={17} />
          </motion.span>
        </>
      )}
      <motion.div
        className="task-item-main"
        style={touch ? { x } : undefined}
        drag={touch && !dragging ? "x" : false}
        dragDirectionLock
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.55}
        dragSnapToOrigin
        onDrag={(_e, info) => {
          const next = info.offset.x > 90 ? "done" : info.offset.x < -90 ? "delete" : null;
          if (next !== armed) {
            if (next) buzz(25);
            setArmed(next);
          }
        }}
        onDragEnd={(_e, info) => {
          setArmed(null);
          if (info.offset.x > 90) onToggle();
          else if (info.offset.x < -90) onDelete();
        }}
      >
        {dragHandle}
        <motion.button
          className={`task-checkbox${item.done ? " checked" : ""}`}
          type="button"
          onClick={onToggle}
          whileTap={{ scale: 0.9 }}
          aria-label={item.done ? `Mark "${item.text}" as not done` : `Mark "${item.text}" as done`}
          aria-pressed={item.done}
        >
          <svg className="tick-svg" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6.5 12.5l3.6 3.6 7.4-8" />
          </svg>
          {justTicked && (
            <>
              <span className="tick-ring" aria-hidden="true" />
              <span className="tick-burst" aria-hidden="true">
                <i /><i /><i /><i /><i /><i /><i /><i />
              </span>
            </>
          )}
        </motion.button>

        <button type="button" className="task-open" onClick={onOpen} aria-label={`Open details for "${item.text}"`}>
          <span className="task-item-text">{highlight ? <Highlighted text={item.text} query={highlight} /> : item.text}</span>
          {hasMeta && (
            <span className="task-meta">
              {dueText && (
                <span className={`due-pill due-pill-inline${dueTone}`}>
                  <Calendar size={12} aria-hidden="true" />
                  {dueText}
                </span>
              )}
              {showList && item.list_name && (
                <span className={`meta-list ${colorClass(item.list_color)}`}>
                  <span className="meta-list-dot" aria-hidden="true">{item.list_icon ?? ""}</span>
                  {item.list_name}
                </span>
              )}
              {item.subtask_count > 0 && (
                <span className="meta-sub">
                  <ListChecks size={13} aria-hidden="true" />
                  {item.subtask_done_count} of {item.subtask_count}
                </span>
              )}
              {item.note && (
                <span className="meta-note" title="Has a note">
                  <StickyNote size={13} aria-label="Has a note" />
                </span>
              )}
            </span>
          )}
        </button>

        {dueText && (
          <span className={`due-pill due-pill-side${dueTone}`} title={overdue ? `Overdue, due ${dueText}` : `Due ${dueText}`}>
            <Calendar size={12} aria-hidden="true" />
            {dueText}
            {overdue && <span className="visually-hidden">, overdue</span>}
          </span>
        )}
        <div className="task-item-actions">
          <motion.button
            type="button"
            className={`icon-button star-button${item.important ? " on" : ""}`}
            onClick={onStar}
            whileTap={{ scale: 0.75 }}
            aria-pressed={item.important}
            aria-label={item.important ? `Remove star from "${item.text}"` : `Star "${item.text}"`}
            title={item.important ? "Starred" : "Star"}
          >
            <Star size={18} fill={item.important ? "currentColor" : "none"} />
          </motion.button>
          <button
            type="button"
            className="icon-button danger-text row-delete"
            onClick={onDelete}
            aria-label={`Delete "${item.text}"`}
            title="Delete"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </motion.div>
    </motion.li>
  );
});

export default TaskRow;

/** True on phones and tablets, where rows can be swiped. */
function useCoarsePointer(): boolean {
  const [coarse, setCoarse] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(pointer: coarse)");
    setCoarse(query.matches);
    const onChange = () => setCoarse(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);
  return coarse;
}

export function DragHandle(props: React.HTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className="drag-handle" aria-label="Drag to reorder" {...props}>
      <GripVertical size={16} aria-hidden="true" />
    </button>
  );
}

function Highlighted({ text, query }: { text: string; query: string }) {
  const words = query
    .split(/\s+/)
    .filter((w) => w.length > 1)
    .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (words.length === 0) return <>{text}</>;
  const parts = text.split(new RegExp(`(${words.join("|")})`, "gi"));
  return (
    <>
      {parts.map((part, i) => (i % 2 === 1 ? <mark key={i}>{part}</mark> : part))}
    </>
  );
}
