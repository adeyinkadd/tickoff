"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";

type Mode = "login" | "signup";

function safeNext(value: string | null): string {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/lists";
}

export default function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const signup = mode === "signup";

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!email.trim() || !password.trim()) {
      setMessage(!email.trim() && !password.trim() ? "Enter your email and password." : !email.trim() ? "Enter your email." : "Enter your password.");
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      await api(`/api/auth/${mode}`, "POST", { email: email.trim(), password: password.trim() });
      router.replace(safeNext(params.get("next")));
      router.refresh();
    } catch (err) {
      setMessage((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form className="card" onSubmit={submit} noValidate>
      <h1>{signup ? "Create your account" : "Welcome back"}</h1>
      <p className="muted">{signup ? "Your lists are saved to your account, so they follow you to any device." : "Log in to see your lists."}</p>

      {message && (
        <p className="alert" role="alert">
          {message}
        </p>
      )}

      <label htmlFor="email">Email</label>
      <input
        id="email"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        aria-invalid={Boolean(message && !email.trim())}
        autoFocus
      />

      <label htmlFor="password">Password</label>
      <input
        id="password"
        type="password"
        autoComplete={signup ? "new-password" : "current-password"}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        aria-describedby={signup ? "password-hint" : undefined}
        aria-invalid={Boolean(message && !password)}
      />
      {signup && (
        <p id="password-hint" className="hint">
          At least 8 characters.
        </p>
      )}

      <button className="button primary wide" type="submit" disabled={busy}>
        {busy ? "Please wait…" : signup ? "Sign up" : "Log in"}
      </button>

      <p className="switch">
        {signup ? "Already have an account? " : "New here? "}
        <Link href={signup ? "/login" : "/signup"}>{signup ? "Log in" : "Create an account"}</Link>
      </p>
    </form>
  );
}
