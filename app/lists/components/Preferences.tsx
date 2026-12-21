"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Keyboard, Monitor, Moon, Settings2, Sun, Vibrate } from "lucide-react";
import { buzz, canVibrate, isIos, setVibration, vibrationOn } from "@/lib/haptics";
import { applyTheme, readTheme, type Theme } from "@/lib/theme";

const THEMES: { value: Theme; label: string; icon: React.ElementType }[] = [
  { value: "system", label: "System", icon: Monitor },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

export default function Preferences({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>("system");
  const [vibrate, setVibrate] = useState(true);
  const [supported, setSupported] = useState<"yes" | "ios" | "no">("no");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTheme(readTheme());
    setVibrate(vibrationOn());
    setSupported(canVibrate() ? "yes" : isIos() ? "ios" : "no");
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className={`prefs${compact ? " compact" : ""}`} ref={ref}>
      <button
        type="button"
        className={compact ? "icon-button" : "button ghost wide prefs-trigger"}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Settings"
        onClick={() => setOpen((v) => !v)}
      >
        <Settings2 size={compact ? 19 : 16} />
        {!compact && <span>Settings</span>}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            className="prefs-pop"
            role="dialog"
            aria-label="Settings"
            initial={{ opacity: 0, y: compact ? -6 : 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: compact ? -6 : 6, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 500, damping: 34 }}
          >
            <p className="prefs-label" id="theme-label">
              Appearance
            </p>
            <div className="segmented" role="radiogroup" aria-labelledby="theme-label">
              {THEMES.map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={theme === value}
                  className={theme === value ? "on" : ""}
                  onClick={() => {
                    setTheme(value);
                    applyTheme(value);
                  }}
                >
                  <Icon size={15} /> {label}
                </button>
              ))}
            </div>

            <label className="prefs-row">
              <span>
                <Vibrate size={16} aria-hidden="true" /> Vibration
              </span>
              <input
                type="checkbox"
                role="switch"
                checked={vibrate}
                disabled={supported === "no"}
                onChange={(e) => {
                  setVibrate(e.target.checked);
                  setVibration(e.target.checked);
                  if (e.target.checked) buzz(14);
                }}
              />
            </label>
            {supported !== "yes" && (
              <p className="prefs-hint">
                {supported === "ios"
                  ? "iPhones give a light tap in Safari 18 and later."
                  : "This device or browser can't vibrate."}
              </p>
            )}

            <button
              type="button"
              className="prefs-row prefs-link"
              onClick={() => {
                setOpen(false);
                window.dispatchEvent(new CustomEvent("tickoff:shortcuts"));
              }}
            >
              <span>
                <Keyboard size={16} aria-hidden="true" /> Keyboard shortcuts
              </span>
              <kbd>?</kbd>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
