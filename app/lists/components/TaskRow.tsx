"use client";

import { forwardRef } from "react";
import { motion } from "framer-motion";
import { Calendar, Check, GripVertical, ListChecks, StickyNote, Star, Trash2 } from "lucide-react";
import { dueLabel, isOverdue } from "@/lib/dates";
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
};

const TaskRow = forwardRef<HTMLLIElement, Props>(function TaskRow(
  { item, showList, selected, dragHandle, onToggle, onStar, onOpen, onDelete, style, dragging, animateLayout = true, rowProps },
  ref,
) {
  const overdue = isOverdue(item.due_date, item.done);
  const hasMeta = showList || item.due_date || item.subtask_count > 0 || item.note;

  return (
    <motion.li
      ref={ref}
      style={style}
      layout={animateLayout && !dragging}
      {...(rowProps as object)}
      data-task-id={item.id}
      className={`task-item task-row${item.done ? " completed" : ""}${selected ? " selected" : ""}${dragging ? " dragging" : ""}`}
      initial={animateLayout ? { opacity: 0, y: 8 } : false}
      animate={animateLayout ? { opacity: 1, y: 0 } : { opacity: 1 }}
      exit={animateLayout ? { opacity: 0, x: -24, height: 0, marginBottom: 0, paddingTop: 0, paddingBottom: 0 } : undefined}
      transition={{ type: "spring", stiffness: 500, damping: 38 }}
    >
      <div className="task-item-main">
        {dragHandle}
        <motion.button
          className={`task-checkbox${item.done ? " checked" : ""}`}
          type="button"
          onClick={onToggle}
          whileTap={{ scale: 0.8 }}
          aria-label={item.done ? `Mark "${item.text}" as not done` : `Mark "${item.text}" as done`}
          aria-pressed={item.done}
        >
          {item.done && (
            <motion.span
              className="tick-mark"
              initial={{ scale: 0.3, rotate: -20, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              transition={{ type: "spring", stiffness: 700, damping: 18 }}
            >
              <Check size={15} strokeWidth={3} />
            </motion.span>
          )}
        </motion.button>

        <button type="button" className="task-open" onClick={onOpen} aria-label={`Open details for "${item.text}"`}>
          <span className="task-item-text">{item.text}</span>
          {hasMeta && (
            <span className="task-meta">
              {showList && item.list_name && <span className="meta-list">{item.list_name}</span>}
              {item.due_date && (
                <span className={`meta-due${overdue ? " overdue" : ""}`}>
                  <Calendar size={13} aria-hidden="true" />
                  {overdue ? `Overdue, ${dueLabel(item.due_date)}` : dueLabel(item.due_date)}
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
            <Star size={17} fill={item.important ? "currentColor" : "none"} />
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
      </div>
    </motion.li>
  );
});

export default TaskRow;

export function DragHandle(props: React.HTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className="drag-handle" aria-label="Drag to reorder" {...props}>
      <GripVertical size={16} aria-hidden="true" />
    </button>
  );
}
