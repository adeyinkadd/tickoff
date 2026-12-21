import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import SidebarNav from "./SidebarNav";
import Toaster from "./components/Toaster";
import MobileSearch from "./components/MobileSearch";
import Preferences from "./components/Preferences";
import Shortcuts from "./components/Shortcuts";
import DueAlert from "./components/DueAlert";
import LiveLogo from "./components/LiveLogo";
import Splash from "@/components/Splash";
import MobileNav from "./components/MobileNav";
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
          <span className="wordmark">Tickoff</span>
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
            <span className="wordmark">Tickoff</span>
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

        <MobileNav />
      </div>
    </div>
  );
}