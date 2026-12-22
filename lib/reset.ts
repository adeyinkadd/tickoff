import "server-only";
import crypto from "node:crypto";
import { query } from "./db";

const RESET_MINUTES = 30;

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

/** Creates a single-use reset token and retires any older unused ones for the user. */
export async function createResetToken(userId: string): Promise<string> {
  await query("UPDATE password_resets SET used_at = now() WHERE user_id = $1 AND used_at IS NULL", [userId]);
  const token = crypto.randomBytes(32).toString("base64url");
  await query(
    `INSERT INTO password_resets (user_id, token_hash, expires_at)
     VALUES ($1, $2, now() + ($3 || ' minutes')::interval)`,
    [userId, hashToken(token), String(RESET_MINUTES)],
  );
  return token;
}

/** Uses up a valid token and returns its user, or null when it is unknown, used or expired. */
export async function consumeResetToken(token: string): Promise<string | null> {
  const [row] = await query<{ user_id: string }>(
    `UPDATE password_resets SET used_at = now()
      WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now()
     RETURNING user_id`,
    [hashToken(token)],
  );
  return row?.user_id ?? null;
}

/** Sets a new password and signs the user out everywhere. */
export async function setPassword(userId: string, passwordHash: string): Promise<void> {
  await query("UPDATE users SET password_hash = $2 WHERE id = $1", [userId, passwordHash]);
  await query("DELETE FROM sessions WHERE user_id = $1", [userId]);
}

export function appOrigin(request: Request): string {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  if (process.env.NODE_ENV === "production") {
    throw new Error("APP_URL must be set in production to generate safe password reset links.");
  }
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  return host ? `${proto}://${host}` : new URL(request.url).origin;
}
