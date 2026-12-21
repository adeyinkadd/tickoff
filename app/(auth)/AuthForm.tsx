"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { ChevronLeft, Eye, EyeOff } from "lucide-react";
import { api } from "@/lib/api";

type Mode = "login" | "signup";

function safeNext(value: string | null): string {
  return value && value.startsWith("/") && !value.startsWith("//")
    ? value
    : "/lists";
}

export default function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const params = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const signup = mode === "signup";

  // Show a message under the field it is about; anything else goes above the form.
  const field: "email" | "password" | null = !message
    ? null
    : /wrong email or password|too many|email and password/i.test(message)
      ? null
      : /password/i.test(message)
        ? "password"
        : /email|account/i.test(message)
          ? "email"
          : null;

  async function submit(event: React.FormEvent) {
    event.preventDefault();

    if (!email.trim() && !password) {
      setMessage("Enter your email and password.");
      return;
    }

    if (!email.trim()) {
      setMessage("Enter your email.");
      return;
    }

    if (!password) {
      setMessage("Enter your password.");
      return;
    }

    if (signup && password.length < 8) {
      setMessage("Password must be at least 8 characters.");
      return;
    }

    setBusy(true);
    setMessage(null);

    try {
      await api(`/api/auth/${mode}`, "POST", {
        email: email.trim(),
        password,
      });

      // Opens the setup tour once the lists load, after sign-up and after every log-in.
      sessionStorage.setItem("tickoff-show-setup", "1");
      router.replace(safeNext(params.get("next")));
      router.refresh();
    } catch (err) {
      setMessage((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form className="card auth-card" onSubmit={submit} noValidate>
      <button type="button" className="auth-back" onClick={() => window.dispatchEvent(new Event("tickoff:intro"))}>
        <ChevronLeft size={17} aria-hidden="true" /> Back
      </button>
      <div className="auth-heading">
        <h1>{signup ? "Create your account" : "Welcome back"}</h1>

        <p className="muted">
          {signup
            ? "One account, the same lists on your phone and laptop."
            : "Log in to pick up where you left off."}
        </p>
      </div>

      {message && !field && (
        <p className="alert" role="alert">
          {message}
        </p>
      )}

      <div className="auth-field">
        <label htmlFor="email">Email address</label>
        <input
          id="email"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={field === "email"}
          aria-describedby={field === "email" ? "email-error" : undefined}
          autoFocus
        />
        {field === "email" && (
          <p className="field-error" id="email-error" role="alert">
            {message}
          </p>
        )}
      </div>

      <div className="auth-field">
        <label htmlFor="password">Password</label>

        <div className="password-wrapper">
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            placeholder="Enter your password"
            autoComplete={signup ? "new-password" : "current-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={field === "password"}
            aria-describedby={field === "password" ? "password-error" : undefined}
          />

          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>

        {field === "password" && (
          <p className="field-error" id="password-error" role="alert">
            {message}
          </p>
        )}

        {signup ? (
          <p className="hint">Use at least 8 characters.</p>
        ) : (
          <Link href="/forgot" className="forgot-link">
            Forgot password?
          </Link>
        )}
      </div>

      <button className="button primary wide" type="submit" disabled={busy}>
        {busy
          ? "Please wait..."
          : signup
            ? "Create account"
            : "Log in"}
      </button>

      <p className="switch">
        {signup ? "Already have an account? " : "New to Tickoff? "}
        <Link href={signup ? "/login" : "/signup"}>
          {signup ? "Log in" : "Create an account"}
        </Link>
      </p>
    </form>
  );
}