"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CalendarDays, Inbox, LayoutGrid, ListTodo, Search, Star } from "lucide-react";
import { api } from "@/lib/api";
import ListBadge from "./components/ListBadge";

type NavList = { id: string; name: string; open_count: number; shared: boolean; icon: string | null; color: string };

const VIEWS = [
  { href: "/lists/views/all", label: "All tasks", icon: Inbox },
  { href: "/lists/views/important", label: "Important", icon: Star },
  { href: "/lists/views/planned", label: "Planned", icon: CalendarDays },
];

export default function SidebarNav() {
  const pathname = usePathname();
  const router = useRouter();
  const params = useSearchParams();
  const [lists, setLists] = useState<NavList[] | null>(null);
  const [query, setQuery] = useState(pathname === "/lists/search" ? params.get("q") ?? "" : "");
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let live = true;
    const load = () =>
      api<{ lists: NavList[] }>("/api/lists")
        .then(({ lists }) => live && setLists(lists))
        .catch(() => live && setLists((current) => current ?? []));
    void load();
    window.addEventListener("tickoff:lists-changed", load);
    return () => {
      live = false;
      window.removeEventListener("tickoff:lists-changed", load);
    };
  }, [pathname]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function search(event: React.FormEvent) {
    event.preventDefault();
    const q = query.trim();
    if (q.length < 2) return;
    router.push(`/lists/search?q=${encodeURIComponent(q)}`);
  }

  const active = (href: string) => pathname === href;

  return (
    <nav className="sidebar-nav" aria-label="Main navigation">
      <form className="sidebar-search" role="search" onSubmit={search}>
        <Search size={16} aria-hidden="true" />
        <label htmlFor="sidebar-search" className="visually-hidden">
          Search tasks
        </label>
        <input
          id="sidebar-search"
          ref={searchRef}
          type="search"
          placeholder="Search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") (e.target as HTMLInputElement).blur();
          }}
        />
        <kbd className="shortcut-hint" aria-hidden="true">Ctrl K</kbd>
      </form>

      {VIEWS.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} className={`nav-link${active(href) ? " active" : ""}`} aria-current={active(href) ? "page" : undefined}>
          <Icon size={18} />
          <span>{label}</span>
        </Link>
      ))}

      <div className="nav-section">
        <Link href="/lists" className={`nav-label nav-label-link${pathname === "/lists" ? " active" : ""}`}>
          <LayoutGrid size={14} aria-hidden="true" /> LISTS
        </Link>
      </div>

      {lists === null ? (
        <div className="nav-skeleton" aria-label="Loading lists">
          <span className="skeleton-row" />
          <span className="skeleton-row" />
        </div>
      ) : lists.length === 0 ? (
        <Link href="/lists" className="nav-link muted">
          <ListTodo size={18} />
          <span>Make your first list</span>
        </Link>
      ) : (
        <ul className="nav-lists">
          {lists.map((list) => {
            const href = `/lists/${list.id}`;
            return (
              <li key={list.id}>
                <Link href={href} className={`nav-link${active(href) ? " active" : ""}`} aria-current={active(href) ? "page" : undefined}>
                  <ListBadge icon={list.icon} color={list.color} shared={list.shared} size="sm" />
                  <span className="nav-link-name">{list.name}</span>
                  {list.shared && <span className="visually-hidden">, shared</span>}
                  {list.open_count > 0 && <span className="nav-count" aria-label={`${list.open_count} open`}>{list.open_count}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </nav>
  );
}
