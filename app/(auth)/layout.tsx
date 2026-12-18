import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getCurrentUser()) redirect("/lists");
  return (
    <main className="auth">
      <div className="brand big">
        <span className="logo" aria-hidden="true">✓</span> Tickoff
      </div>
      {children}
    </main>
  );
}
