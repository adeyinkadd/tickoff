"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff, MailCheck } from "lucide-react";
import { api } from "@/lib/api";

export function ForgotForm() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!email.trim()) {
      setMessage("Enter your email.");
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const { message: done } = await api<{ message: string }>("/api/auth/forgot", "POST", { email: email.trim() });
      setSent(done);
    } catch (err) {
      setMessage((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="card auth-card center">
        <div className="empty-icon">
          <MailCheck size={28} />
        </div>
        <h1>Check your email</h1>
        <p className="muted">{sent}</p>
        <p className="switch">
          <Link href="/login">Back to log in</Link>
        </p>
      </div>
    );
  }

  return (
    <form className="card auth-card" onSubmit={submit} noValidate>
      <div className="auth-heading">
        <span className="eyebrow">FORGOT PASSWORD</span>
        <h1>Reset your password</h1>
        <p className="muted">Enter your email and we'll send you a link to set a new password.</p>
      </div>
      <div className="auth-field">
        <label htmlFor="email">Email address</label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          autoFocus
          aria-invalid={Boolean(message)}
          aria-describedby={message ? "email-error" : undefined}
          onChange={(e) => setEmail(e.target.value)}
        />
        {message && (
          <p className="field-error" id="email-error" role="alert">
            {message}
          </p>
        )}
      </div>
      <button className="button primary wide" type="submit" disabled={busy}>
        {busy ? "Sending..." : "Send reset link"}
      </button>
      <p className="switch">
        Remembered it? <Link href="/login">Log in</Link>
      </p>
    </form>
  );
}

export function ResetForm() {
  const params = useSearchParams();
  const router = useRouter();
  const token = params.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (password.length < 8) {
      setMessage("Use a password of at least 8 characters.");
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      await api("/api/auth/reset", "POST", { token, password });
      setDone(true);
      setTimeout(() => router.replace("/login"), 1800);
    } catch (err) {
      setMessage((err as Error).message);
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="card auth-card center">
        <h1>Password changed</h1>
        <p className="muted">You've been logged out everywhere. Log in with your new password.</p>
        <Link href="/login" className="button primary wide">
          Log in
        </Link>
      </div>
    );
  }

  const linkProblem = message && /link/i.test(message);

  return (
    <form className="card auth-card" onSubmit={submit} noValidate>
      <div className="auth-heading">
        <span className="eyebrow">NEW PASSWORD</span>
        <h1>Choose a new password</h1>
        <p className="muted">This link works once, for 30 minutes.</p>
      </div>
      {linkProblem && (
        <p className="alert" role="alert">
          {message} <Link href="/forgot">Get a new link</Link>
        </p>
      )}
      <div className="auth-field">
        <label htmlFor="password">New password</label>
        <div className="password-wrapper">
          <input
            id="password"
            type={show ? "text" : "password"}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={password}
            autoFocus
            aria-invalid={Boolean(message && !linkProblem)}
            aria-describedby={message && !linkProblem ? "password-error" : undefined}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button type="button" className="password-toggle" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}>
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        {message && !linkProblem && (
          <p className="field-error" id="password-error" role="alert">
            {message}
          </p>
        )}
      </div>
      <button className="button primary wide" type="submit" disabled={busy || !token}>
        {busy ? "Saving..." : "Save new password"}
      </button>
      {!token && (
        <p className="alert" role="alert">
          This page needs the link from your email. <Link href="/forgot">Get a new link</Link>
        </p>
      )}
    </form>
  );
}
