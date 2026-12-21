"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronsUpDown, Keyboard, LogOut, Monitor, Moon, Sparkles, Sun, Vibrate, Volume2 } from "lucide-react";
import { api } from "@/lib/api";
import { buzz, canVibrate, isIos, setVibration, vibrationOn } from "@/lib/haptics";
import { playTick, setSound, soundOn } from "@/lib/sound";
import { applyTheme, readTheme, type Theme } from "@/lib/theme";

const THEMES: { value: Theme; label: string; icon: React.ElementType }[] = [
  { value: "system", label: "System", icon: Monitor },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

/** The account menu: opens from the email at the foot of the sidebar, or the avatar on a phone. */
export default function Preferences({ email, compact = false }: { email: string; compact?: boolean }) {
  const [leaving, setLeaving] = useState(false);
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>("system");
  const [vibrate, setVibrate] = useState(true);
  const [sound, setSoundState] = useState(true);
  const [supported, setSupported] = useState<"yes" | "ios" | "no">("no");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTheme(readTheme());
    setVibrate(vibrationOn());
    setSoundState(soundOn());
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
        className={compact ? "avatar-button" : "account-trigger"}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={`Account and settings for ${email}`}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="account-avatar" aria-hidden="true">
          {email.charAt(0).toUpperCase()}
        </span>
        {!compact && (
          <>
            <span className="account-email">{email}</span>
            <ChevronsUpDown size={15} aria-hidden="true" className="account-chevron" />
          </>
        )}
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
            <p className="prefs-email" title={email}>
              {email}
            </p>
            <p className="prefs-label" id="theme-label">
              Theme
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
                <Volume2 size={16} aria-hidden="true" /> Sound
              </span>
              <input
                type="checkbox"
                role="switch"
                checked={sound}
                onChange={(e) => {
                  setSoundState(e.target.checked);
                  setSound(e.target.checked);
                  if (e.target.checked) playTick();
                }}
              />
            </label>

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
              className="prefs-row prefs-link prefs-shortcuts"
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

            <button
              type="button"
              className="prefs-row prefs-link"
              onClick={() => {
                setOpen(false);
                window.dispatchEvent(new CustomEvent("tickoff:tour"));
              }}
            >
              <span>
                <Sparkles size={16} aria-hidden="true" /> Welcome tour
              </span>
            </button>

            <button
              type="button"
              className="prefs-row prefs-link prefs-logout"
              disabled={leaving}
              onClick={async () => {
                setLeaving(true);
                try {
                  await api("/api/auth/logout", "POST");
                } finally {
                  window.location.href = "/login";
                }
              }}
            >
              <span>
                <LogOut size={16} aria-hidden="true" /> {leaving ? "Logging out..." : "Log out"}
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
