import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { WelcomeArt } from "@/components/Art";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getCurrentUser()) redirect("/lists");
  return (
    <main className="auth auth-split">
      <section className="auth-showcase" aria-label="About Tickoff">
        <div className="brand big auth-brand">
          <span className="logo" aria-hidden="true">✓</span> Tickoff
        </div>
        <WelcomeArt className="art-welcome" />
        <div className="auth-pitch">
          <h2>Your lists, on every screen.</h2>
          <p>Add on your laptop, tick on your phone. One account keeps them the same.</p>
        </div>
      </section>
      <section className="auth-form-side">{children}</section>
    </main>
  );
}
