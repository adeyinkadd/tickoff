"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";

const ROWS: [string, string][] = [
  ["Ctrl or Cmd + K", "Search"],
  ["Up and Down arrows", "Move between tasks"],
  ["Space", "Tick or untick the task"],
  ["Enter", "Open the task's details"],
  ["Delete", "Delete the task, with Undo"],
  ["Ctrl or Cmd + Z", "Undo"],
  ["Esc", "Close the panel or dialog"],
  ["?", "Show these shortcuts"],
];

export default function Shortcuts() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable=true]")) return;
      if (event.key === "?") {
        event.preventDefault();
        setOpen((v) => !v);
      }
      if (event.key === "Escape") setOpen(false);
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("tickoff:shortcuts", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("tickoff:shortcuts", onOpen);
    };
  }, []);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="panel-backdrop" onClick={() => setOpen(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.div
            className="dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="shortcuts-title"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
          >
            <div className="dialog-head">
              <h2 id="shortcuts-title">Keyboard shortcuts</h2>
              <button type="button" className="icon-button" onClick={() => setOpen(false)} aria-label="Close" autoFocus>
                <X size={18} />
              </button>
            </div>
            <dl className="shortcut-list">
              {ROWS.map(([keys, what]) => (
                <div key={keys}>
                  <dt>
                    <kbd>{keys}</kbd>
                  </dt>
                  <dd>{what}</dd>
                </div>
              ))}
            </dl>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
