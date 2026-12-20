import Link from "next/link";
import { redirect } from "next/navigation";
import { ListTodo } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import LogoutButton from "./LogoutButton";
import SidebarNav from "./SidebarNav";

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

        <SidebarNav />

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
            <span className="mobile-avatar">
              {user.email.charAt(0).toUpperCase()}
            </span>
            <LogoutButton />
          </div>
        </header>

        <main className="page dashboard-content">
          {children}
        </main>

        <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
          <Link href="/lists" className="mobile-nav-link">
            <ListTodo size={21} />
            <span>My Lists</span>
          </Link>
        </nav>
      </div>
    </div>
  );
}