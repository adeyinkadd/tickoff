"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { COLOR_NAMES, LIST_COLORS, LIST_EMOJI, colorClass, type ListColor } from "@/lib/listStyle";

export default function ListStylePicker({
  icon,
  color,
  onPick,
  onClose,
}: {
  icon: string | null;
  color: ListColor;
  onPick: (changes: { icon?: string | null; color?: ListColor }) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) onClose();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      }
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    ref.current?.querySelector<HTMLButtonElement>("button[aria-pressed=true], button")?.focus();
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <motion.div
      ref={ref}
      className="style-pop"
      role="dialog"
      aria-label="List icon and colour"
      initial={{ opacity: 0, y: -6, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6, scale: 0.97 }}
      transition={{ type: "spring", stiffness: 520, damping: 34 }}
    >
      <p className="style-label">Colour</p>
      <div className="swatches" role="radiogroup" aria-label="List colour">
        {LIST_COLORS.map((name) => (
          <button
            key={name}
            type="button"
            role="radio"
            aria-checked={color === name}
            aria-label={COLOR_NAMES[name]}
            title={COLOR_NAMES[name]}
            className={`swatch ${colorClass(name)}${color === name ? " on" : ""}`}
            onClick={() => onPick({ color: name })}
          >
            {color === name && <Check size={14} strokeWidth={3} />}
          </button>
        ))}
      </div>
      <p className="style-label">Icon</p>
      <div className="emoji-grid">
        {LIST_EMOJI.map((emoji) => (
          <button
            key={emoji}
            type="button"
            aria-pressed={icon === emoji}
            aria-label={`Use ${emoji}`}
            className={`emoji-cell${icon === emoji ? " on" : ""}`}
            onClick={() => onPick({ icon: emoji })}
          >
            {emoji}
          </button>
        ))}
      </div>
      {icon && (
        <button type="button" className="style-clear" onClick={() => onPick({ icon: null })}>
          Remove icon
        </button>
      )}
    </motion.div>
  );
}
