"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Search, X } from "lucide-react";

export default function MobileSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  return (
    <>
      <button type="button" className="icon-button mobile-search-trigger" aria-label="Search tasks" onClick={() => setOpen(true)}>
        <Search size={19} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.form
            className="mobile-search"
            role="search"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            onSubmit={(e) => {
              e.preventDefault();
              const q = query.trim();
              if (q.length < 2) return;
              setOpen(false);
              router.push(`/lists/search?q=${encodeURIComponent(q)}`);
            }}
          >
            <Search size={17} aria-hidden="true" />
            <label htmlFor="mobile-search" className="visually-hidden">
              Search tasks
            </label>
            <input id="mobile-search" type="search" autoFocus placeholder="Search tasks" value={query} onChange={(e) => setQuery(e.target.value)} />
            <button type="button" className="icon-button" aria-label="Close search" onClick={() => setOpen(false)}>
              <X size={18} />
            </button>
          </motion.form>
        )}
      </AnimatePresence>
    </>
  );
}
