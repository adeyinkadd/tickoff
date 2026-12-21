import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { WelcomeArt } from "@/components/Art";
import { Logo } from "@/components/Logo";
import Intro from "./Intro";
import Splash from "@/components/Splash";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getCurrentUser()) redirect("/lists");
  return (
    <main className="auth auth-split">
      <section className="auth-showcase" aria-label="About Tickoff">
        <div className="brand big auth-brand">
          <Logo /> <span className="wordmark">Tickoff</span>
        </div>
        <WelcomeArt className="art-welcome" />
        <div className="auth-pitch">
          <h2>Your lists, on every screen.</h2>
          <p>Add on your laptop, tick on your phone. One account keeps them the same.</p>
        </div>
      </section>
      <section className="auth-form-side">{children}</section>
      <Intro />
      <Splash />
    </main>
  );
}
