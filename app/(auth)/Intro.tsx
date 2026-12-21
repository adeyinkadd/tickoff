"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { BellRing, ChevronRight, RefreshCw } from "lucide-react";
import { Logo } from "@/components/Logo";
import { WelcomeArt } from "@/components/Art";

const SEEN = "tickoff-intro-seen";
// Runs before the page paints: each new visit to the sign-up or log-in page opens on the intro, with no flash.
const BOOT = `try{if(!sessionStorage.getItem("${SEEN}")&&/^\\/(login|signup)\\/?$/.test(location.pathname))document.documentElement.dataset.intro="show"}catch(e){}`;

function TickDemo() {
  return (
    <div className="intro-demo" aria-hidden="true">
      {["Buy milk", "Finish the slides", "Call Grandma"].map((text, i) => (
        <div key={text} className={`intro-row intro-row-${i}`}>
          <span className="intro-check">
            <svg viewBox="0 0 24 24">
              <path d="M6 12.5l4 4 8-9" />
            </svg>
          </span>
          <span className="intro-text">{text}</span>
        </div>
      ))}
    </div>
  );
}

function DueDemo() {
  return (
    <div className="intro-demo intro-due" aria-hidden="true">
      <div className="intro-banner">
        <BellRing size={16} />
        <span>1 overdue, 2 due today</span>
      </div>
      <div className="intro-pills">
        <span className="intro-pill overdue">Yesterday</span>
        <span className="intro-pill today">Today</span>
        <span className="intro-pill">Tomorrow</span>
      </div>
      <div className="intro-sync">
        <RefreshCw size={15} /> Same lists on phone and laptop
      </div>
    </div>
  );
}

const SLIDES = [
  {
    title: "Lists for anything",
    body: "School, groceries, a launch week. Give each list an emoji and a colour.",
    art: <WelcomeArt className="art-welcome intro-art" />,
  },
  {
    title: "Tick it off",
    body: "Every tick gets a little bounce, a chime and a buzz. Clear a list and it celebrates.",
    art: <TickDemo />,
  },
  {
    title: "Never miss a due date",
    body: "Tickoff tells you what's due when you open it, and keeps every device in step.",
    art: <DueDemo />,
  },
];

/** The welcome slides before sign-up, on every new visit. Sign up and Log in sit on every screen, so nobody has to sit through it. */
export default function Intro() {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(true);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (document.documentElement.dataset.intro !== "show") setOpen(false);
    // The Back button on the sign-up and log-in forms brings the intro back.
    const reopen = () => {
      document.documentElement.dataset.intro = "show";
      setStep(0);
      setOpen(true);
    };
    window.addEventListener("tickoff:intro", reopen);
    return () => window.removeEventListener("tickoff:intro", reopen);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setStep((s) => Math.min(s + 1, SLIDES.length - 1));
      if (e.key === "ArrowLeft") setStep((s) => Math.max(s - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function go(path: "/signup" | "/login") {
    sessionStorage.setItem(SEEN, "1");
    delete document.documentElement.dataset.intro;
    setOpen(false);
    if (pathname !== path) router.push(path + window.location.search);
  }

  if (!open) return null;
  const last = step === SLIDES.length - 1;
  const slide = SLIDES[step];

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      <div className="intro" role="dialog" aria-modal="true" aria-labelledby="intro-title">
        <header className="intro-head">
          <span className="brand intro-brand">
            <Logo mood="intro" /> <span className="wordmark">Tickoff</span>
          </span>
        </header>

        <div className="intro-stage">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              className="intro-slide"
              initial={{ opacity: 0, x: 32 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -32 }}
              transition={{ duration: 0.22 }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.25}
              onDragEnd={(_, info) => {
                if (info.offset.x < -60) setStep((s) => Math.min(s + 1, SLIDES.length - 1));
                if (info.offset.x > 60) setStep((s) => Math.max(s - 1, 0));
              }}
            >
              <div className="intro-visual">{slide.art}</div>
              <h1 id="intro-title">{slide.title}</h1>
              <p>{slide.body}</p>
            </motion.div>
          </AnimatePresence>
        </div>

        <footer className="intro-foot">
          <div className="intro-nav">
            <div className="tour-dots" role="tablist" aria-label={`Screen ${step + 1} of ${SLIDES.length}`}>
              {SLIDES.map((s, i) => (
                <button
                  key={s.title}
                  type="button"
                  role="tab"
                  aria-selected={i === step}
                  aria-label={s.title}
                  className={`intro-dot${i === step ? " on" : ""}`}
                  onClick={() => setStep(i)}
                />
              ))}
            </div>
            {!last && (
              <button type="button" className="intro-next" onClick={() => setStep(step + 1)}>
                Next <ChevronRight size={17} />
              </button>
            )}
          </div>
          <button type="button" className="button primary intro-cta" onClick={() => go("/signup")}>
            Get started
          </button>
          <button type="button" className="button ghost intro-cta" onClick={() => go("/login")}>
            I already have an account
          </button>
        </footer>
      </div>
    </>
  );
}
