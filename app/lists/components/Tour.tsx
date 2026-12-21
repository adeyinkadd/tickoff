"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BellRing, CalendarDays, ListTodo, Share, Smartphone, Star, Volume2, X } from "lucide-react";
import { Logo } from "@/components/Logo";
import { buzz, canVibrate, isIos, setVibration, vibrationOn } from "@/lib/haptics";
import { playTick, setSound, soundOn } from "@/lib/sound";

const DONE = "tickoff-tour-done";

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
let installEvent: InstallPrompt | null = null;
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    installEvent = e as InstallPrompt;
  });
}

function standalone() {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
}

/** A short welcome after sign-up: what Tickoff does, the sound and vibration switches, reminders, and adding it to the home screen. */
export default function Tour() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [sound, setSoundState] = useState(true);
  const [vibrate, setVibrateState] = useState(true);
  const [alerts, setAlerts] = useState<NotificationPermission | "unsupported">("unsupported");
  const [platform, setPlatform] = useState<"ios" | "android" | "desktop">("desktop");
  const [canInstall, setCanInstall] = useState(false);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const start = () => {
      setStep(0);
      setOpen(true);
    };
    if (sessionStorage.getItem("tickoff-new-user") === "1" && !localStorage.getItem(DONE)) {
      sessionStorage.removeItem("tickoff-new-user");
      setTimeout(start, 1300);
    }
    window.addEventListener("tickoff:tour", start);
    return () => window.removeEventListener("tickoff:tour", start);
  }, []);

  useEffect(() => {
    if (!open) return;
    setSoundState(soundOn());
    setVibrateState(vibrationOn());
    setAlerts("Notification" in window ? Notification.permission : "unsupported");
    setPlatform(isIos() ? "ios" : /Android/i.test(navigator.userAgent) ? "android" : "desktop");
    setCanInstall(Boolean(installEvent));
    setInstalled(standalone());
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && finish();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function finish() {
    localStorage.setItem(DONE, "1");
    setOpen(false);
  }

  const steps = [
    {
      title: "Welcome to Tickoff",
      body: (
        <>
          <p>Lists for anything: school, groceries, a launch week. They stay the same on your phone and your laptop.</p>
          <ul className="tour-points">
            <li><ListTodo size={17} /> Give each list an emoji and a colour.</li>
            <li><Star size={17} /> Star what matters and find it under Important.</li>
            <li><CalendarDays size={17} /> Add due dates and see them all under Planned.</li>
          </ul>
        </>
      ),
    },
    {
      title: "Tick it off",
      body: (
        <>
          <p>Every tick gets a little bounce, a chime and a buzz. Clearing a whole list gets a celebration.</p>
          <label className="prefs-row tour-switch">
            <span><Volume2 size={16} /> Sound</span>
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
          <label className="prefs-row tour-switch">
            <span><Smartphone size={16} /> Vibration</span>
            <input
              type="checkbox"
              role="switch"
              checked={vibrate}
              disabled={!canVibrate() && !isIos()}
              onChange={(e) => {
                setVibrateState(e.target.checked);
                setVibration(e.target.checked);
                if (e.target.checked) buzz(14);
              }}
            />
          </label>
          <p className="tour-note">
            {canVibrate()
              ? "You can change both later in the account menu."
              : isIos()
                ? "iPhones give a light tap instead of a buzz, in Safari 18 and later. You can change both later in the account menu."
                : "This device can't vibrate, so you'll get the sound and the bounce. You can change these later in the account menu."}
          </p>
        </>
      ),
    },
    {
      title: "Never miss a due date",
      body: (
        <>
          <p>When you open Tickoff, a banner tells you what's overdue, due today and due tomorrow.</p>
          {alerts === "default" && (
            <button
              type="button"
              className="button primary tour-action"
              onClick={async () => setAlerts(await Notification.requestPermission())}
            >
              <BellRing size={16} /> Turn on alerts
            </button>
          )}
          {alerts === "granted" && <p className="tour-ok"><BellRing size={16} /> Alerts are on.</p>}
          <p className="tour-note">
            {platform === "ios" && !installed
              ? "On iPhone, alerts work once Tickoff is on your home screen. The next step shows how."
              : "Alerts show while Tickoff is open, once a day. Tasks have a due day, not a time."}
          </p>
        </>
      ),
    },
    {
      title: installed ? "You're all set" : "Put Tickoff on your home screen",
      body: installed ? (
        <p>Tickoff is on your home screen, so it opens like an app.</p>
      ) : platform === "ios" ? (
        <ol className="tour-steps">
          <li>Open Tickoff in Safari.</li>
          <li>Tap <Share size={15} aria-label="Share" /> <strong>Share</strong> at the bottom of the screen.</li>
          <li>Tap <strong>Add to Home Screen</strong>, then <strong>Add</strong>.</li>
        </ol>
      ) : canInstall ? (
        <>
          <p>Install Tickoff and it opens in its own window, like an app.</p>
          <button
            type="button"
            className="button primary tour-action"
            onClick={async () => {
              await installEvent?.prompt();
              const choice = await installEvent?.userChoice;
              if (choice?.outcome === "accepted") setInstalled(true);
              installEvent = null;
              setCanInstall(false);
            }}
          >
            Install Tickoff
          </button>
        </>
      ) : platform === "android" ? (
        <ol className="tour-steps">
          <li>Open Tickoff in Chrome.</li>
          <li>Tap the <strong>⋮</strong> menu at the top right.</li>
          <li>Tap <strong>Add to Home screen</strong> or <strong>Install app</strong>.</li>
        </ol>
      ) : (
        <p>In Chrome or Edge, click the install icon at the right end of the address bar. On your phone, open Tickoff and add it to the home screen from the browser menu.</p>
      ),
    },
  ];

  const last = step === steps.length - 1;

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="tour-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div
            className="tour"
            role="dialog"
            aria-modal="true"
            aria-labelledby="tour-title"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
          >
            <button type="button" className="icon-button tour-close" onClick={finish} aria-label="Skip the tour">
              <X size={18} />
            </button>
            <div className="tour-mark">
              <Logo key={step} mood={step === steps.length - 1 ? "cheer" : "intro"} className="tour-logo" />
            </div>
            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.2 }}
              >
                <h2 id="tour-title">{steps[step].title}</h2>
                <div className="tour-body">{steps[step].body}</div>
              </motion.div>
            </AnimatePresence>
            <div className="tour-foot">
              <div className="tour-dots" aria-label={`Step ${step + 1} of ${steps.length}`}>
                {steps.map((_, i) => (
                  <span key={i} className={i === step ? "on" : ""} />
                ))}
              </div>
              <div className="tour-buttons">
                {step > 0 && (
                  <button type="button" className="button ghost" onClick={() => setStep(step - 1)}>
                    Back
                  </button>
                )}
                <button
                  type="button"
                  className="button primary"
                  autoFocus
                  onClick={() => (last ? finish() : setStep(step + 1))}
                >
                  {last ? "Start ticking" : "Next"}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
