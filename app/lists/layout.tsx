import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CalendarDays, Inbox, LayoutGrid, Star } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import SidebarNav from "./SidebarNav";
import Toaster from "./components/Toaster";
import MobileSearch from "./components/MobileSearch";
import Preferences from "./components/Preferences";
import Shortcuts from "./components/Shortcuts";
import DueAlert from "./components/DueAlert";
import LiveLogo from "./components/LiveLogo";
import Splash from "@/components/Splash";
import Tour from "./components/Tour";

export default async function ListsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) redirect("/login?next=/lists");

  return (
    <div className="dashboard">
      <Splash />
      <Tour />
      <aside className="sidebar">
        <Link href="/lists" className="brand sidebar-brand">
          <LiveLogo />
          Tickoff
        </Link>

        <Suspense fallback={null}>
          <SidebarNav />
        </Suspense>

        <div className="sidebar-bottom">
          <Preferences email={user.email} />
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="mobile-header">
          <Link href="/lists" className="brand">
            <LiveLogo />
            Tickoff
          </Link>

          <div className="mobile-account">
            <MobileSearch />
            <Preferences email={user.email} compact />
          </div>
        </header>

        <main className="page dashboard-content">
          <DueAlert />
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