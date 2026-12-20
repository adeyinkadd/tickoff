"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ListTodo } from "lucide-react";

export default function SidebarNav() {
  const pathname = usePathname();

  const isListsActive =
    pathname === "/lists" || pathname.startsWith("/lists/");

  return (
    <nav className="sidebar-nav" aria-label="Main navigation">
      <span className="nav-label">WORKSPACE</span>

      <Link
        href="/lists"
        className={`nav-link ${isListsActive ? "active" : ""}`}
        aria-current={isListsActive ? "page" : undefined}
      >
        <ListTodo size={19} />
        <span>My Lists</span>
      </Link>
    </nav>
  );
}