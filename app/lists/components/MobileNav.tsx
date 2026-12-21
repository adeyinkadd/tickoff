"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Inbox, LayoutGrid, Star } from "lucide-react";

const TABS = [
  { href: "/lists/views/all", label: "All", Icon: Inbox },
  { href: "/lists/views/important", label: "Important", Icon: Star },
  { href: "/lists/views/planned", label: "Planned", Icon: CalendarDays },
  { href: "/lists", label: "Lists", Icon: LayoutGrid },
];

/** The phone tab bar. The tab you're on is green, with a short bar above it. */
export default function MobileNav() {
  const pathname = usePathname();
  const active = (href: string) =>
    href === "/lists"
      ? pathname === "/lists" || (pathname.startsWith("/lists/") && !pathname.startsWith("/lists/views") && !pathname.startsWith("/lists/search"))
      : pathname.startsWith(href);
  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
      {TABS.map(({ href, label, Icon }) => (
        <Link
          key={href}
          href={href}
          className={`mobile-nav-link${active(href) ? " active" : ""}`}
          aria-current={active(href) ? "page" : undefined}
        >
          <Icon size={21} />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
