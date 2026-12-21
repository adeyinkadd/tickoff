"use client";

import { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";

/** The header logo. It hops in once, then gives a small cheer whenever a list is cleared. */
export default function LiveLogo() {
  const [cheer, setCheer] = useState(0);
  useEffect(() => {
    const onCheer = () => setCheer((n) => n + 1);
    window.addEventListener("tickoff:cheer", onCheer);
    return () => window.removeEventListener("tickoff:cheer", onCheer);
  }, []);
  return cheer ? <Logo key={cheer} mood="cheer" /> : <Logo mood="intro" />;
}
