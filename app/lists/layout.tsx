import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CalendarDays, Inbox, LayoutGrid, Star } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import LogoutButton from "./LogoutButton";
import SidebarNav from "./SidebarNav";
import Toaster from "./components/Toaster";
import MobileSearch from "./components/MobileSearch";
import Preferences from "./components/Preferences";
import Shortcuts from "./components/Shortcuts";

export default async function ListsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) redirect("/login?next=/lists");

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <Link href="/lists" className="brand sidebar-brand">
          <span className="logo" aria-hidden="true">✓</span>
          Tickoff
        </Link>

        <Suspense fallback={null}>
          <SidebarNav />
        </Suspense>

        <div className="sidebar-bottom">
          <div className="sidebar-account">
            <div className="account-avatar">
              {user.email.charAt(0).toUpperCase()}
            </div>

            <div className="sidebar-user-info">
              <span className="sidebar-user-name">Your account</span>
              <span className="sidebar-user-email" title={user.email}>
                {user.email}
              </span>
            </div>
          </div>

          <Preferences />
          <LogoutButton />
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="mobile-header">
          <Link href="/lists" className="brand">
            <span className="logo" aria-hidden="true">✓</span>
            Tickoff
          </Link>

          <div className="mobile-account">
            <MobileSearch />
            <Preferences compact />
            <span className="mobile-avatar">
              {user.email.charAt(0).toUpperCase()}
            </span>
            <LogoutButton />
          </div>
        </header>

        <main className="page dashboard-content">
          <Toaster>{children}</Toaster>
          <Shortcuts />
        </main>

        <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
          <Link href="/lists/views/all" className="mobile-nav-link">
            <Inbox size={21} />
            <span>All</span>
          </Link>
          <Link href="/lists/views/important" className="mobile-nav-link">
            <Star size={21} />
            <span>Important</span>
          </Link>
          <Link href="/lists/views/planned" className="mobile-nav-link">
            <CalendarDays size={21} />
            <span>Planned</span>
          </Link>
          <Link href="/lists" className="mobile-nav-link">
            <LayoutGrid size={21} />
            <span>Lists</span>
          </Link>
        </nav>
      </div>
    </div>
  );
}