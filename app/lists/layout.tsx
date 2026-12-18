import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import LogoutButton from "./LogoutButton";

export default async function ListsLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/lists");
  return (
    <>
      <header className="topbar">
        <Link href="/lists" className="brand">
          <span className="logo" aria-hidden="true">✓</span> Tickoff
        </Link>
        <div className="account">
          <span className="email" title={user.email}>{user.email}</span>
          <LogoutButton />
        </div>
      </header>
      <main className="page">{children}</main>
    </>
  );
}
