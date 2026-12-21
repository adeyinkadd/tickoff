import "server-only";
import crypto from "node:crypto";
import { query } from "./db";

const WINDOW_MINUTES = 15;

function hash(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex").slice(0, 32);
}

/** A key for the caller's network address, hashed so raw IPs are never stored. */
export function ipKey(request: Request, scope: string): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || request.headers.get("x-real-ip") || "local";
  return `${scope}:ip:${hash(ip)}`;
}

export function emailKey(email: string, scope: string): string {
  return `${scope}:email:${hash(email)}`;
}

/**
 * Seconds until the caller may try again, or 0 when they are under every limit.
 * Each entry is a key and the most attempts it may record inside the window.
 */
export async function retryAfter(limits: [key: string, max: number][]): Promise<number> {
  let wait = 0;
  for (const [key, max] of limits) {
    const [row] = await query<{ count: number; oldest: string | null }>(
      `SELECT count(*)::int AS count, min(attempted_at)::text AS oldest
         FROM login_attempts
        WHERE attempt_key = $1 AND NOT succeeded
          AND attempted_at > now() - ($2 || ' minutes')::interval`,
      [key, String(WINDOW_MINUTES)],
    );
    if (row && row.count >= max && row.oldest) {
      const freeAt = new Date(row.oldest).getTime() + WINDOW_MINUTES * 60_000;
      wait = Math.max(wait, Math.ceil((freeAt - Date.now()) / 1000));
    }
  }
  return Math.max(wait, 0);
}

export async function recordAttempt(keys: string[]): Promise<void> {
  for (const key of keys) {
    await query("INSERT INTO login_attempts (attempt_key) VALUES ($1)", [key]);
  }
  await query("DELETE FROM login_attempts WHERE attempted_at < now() - interval '1 day'");
}

export async function clearAttempts(key: string): Promise<void> {
  await query("DELETE FROM login_attempts WHERE attempt_key = $1", [key]);
}

export function tooManyMessage(seconds: number): string {
  const minutes = Math.max(1, Math.ceil(seconds / 60));
  return `Too many tries. Please wait ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`;
}
