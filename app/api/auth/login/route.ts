import { startSession, verifyCredentials } from "@/lib/auth";
import { error, fromSameOrigin, json, readBody } from "@/lib/http";
import { clearAttempts, emailKey, ipKey, recordAttempt, retryAfter, tooManyMessage } from "@/lib/limits";
import { credentialError, normaliseEmail } from "@/lib/validate";

const PER_EMAIL = 5;
const PER_IP = 20;

export async function POST(request: Request) {
  if (!fromSameOrigin(request)) return error("Cross-site request blocked.", 403);
  const body = await readBody(request);
  const email = normaliseEmail(body?.email);
  const password = typeof body?.password === "string" ? body.password.trim() : "";

  const problem = credentialError(email, password, "login");
  if (problem) return error(problem, 400);

  const byEmail = emailKey(email, "login");
  const byIp = ipKey(request, "login");
  const wait = await retryAfter([
    [byEmail, PER_EMAIL],
    [byIp, PER_IP],
  ]);
  if (wait > 0) {
    const response = Response.json({ error: tooManyMessage(wait), retryAfter: wait }, { status: 429 });
    response.headers.set("Retry-After", String(wait));
    response.headers.set("Cache-Control", "no-store");
    return response;
  }

  const user = await verifyCredentials(email, password);
  if (!user) {
    await recordAttempt([byEmail, byIp]);
    return error("Wrong email or password.", 401);
  }

  await clearAttempts(byEmail);
  await startSession(user.id);
  return json({ user });
}
