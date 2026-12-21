"use client";

import { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";

const SEEN = "tickoff-splash";
// Runs before the page paints, so a visit that already saw the splash never flashes it.
const BOOT = `try{if(sessionStorage.getItem("${SEEN}"))document.documentElement.dataset.splash="seen"}catch(e){}`;

/** Opening a Tickoff visit: the logo hops in, draws its tick, and the app fades up behind it. Once per visit. */
export default function Splash() {
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (document.documentElement.dataset.splash === "seen") {
      setGone(true);
      return;
    }
    sessionStorage.setItem(SEEN, "1");
    const quick = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(() => setGone(true), quick ? 250 : 1600);
    return () => clearTimeout(t);
  }, []);
  if (gone) return null;
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      <div className="splash" aria-hidden="true">
        <div className="splash-mark">
          <Logo mood="intro" className="splash-logo" />
          <span className="splash-word wordmark">Tickoff</span>
        </div>
      </div>
    </>
  );
}
