import { hashPassword, startSession } from "@/lib/auth";
import { query } from "@/lib/db";
import { error, fromSameOrigin, json, readBody } from "@/lib/http";
import { ipKey, recordAttempt, retryAfter, tooManyMessage } from "@/lib/limits";
import { credentialError, normaliseEmail } from "@/lib/validate";

const PER_IP = 50;

export async function POST(request: Request) {
  if (!fromSameOrigin(request)) return error("Cross-site request blocked.", 403);
  const body = await readBody(request);
  const email = normaliseEmail(body?.email);
  const password = typeof body?.password === "string" ? body.password.trim() : "";

  const problem = credentialError(email, password, "signup");
  if (problem) return error(problem, 400);

  const byIp = ipKey(request, "signup");
  const wait = await retryAfter([[byIp, PER_IP]]);
  if (wait > 0) {
    const response = Response.json({ error: tooManyMessage(wait), retryAfter: wait }, { status: 429 });
    response.headers.set("Retry-After", String(wait));
    response.headers.set("Cache-Control", "no-store");
    return response;
  }
  await recordAttempt([byIp]);

  const passwordHash = await hashPassword(password);
  const [user] = await query<{ id: string }>(
    `INSERT INTO users (email, password_hash) VALUES ($1, $2)
     ON CONFLICT (email) DO NOTHING
     RETURNING id`,
    [email, passwordHash],
  );
  if (!user) return error("An account with this email already exists. Log in instead.", 409);

  await startSession(user.id);
  return json({ user: { id: user.id, email } }, 201);
}
