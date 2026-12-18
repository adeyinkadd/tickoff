import { startSession, verifyCredentials } from "@/lib/auth";
import { error, fromSameOrigin, json, readBody } from "@/lib/http";
import { credentialError, normaliseEmail } from "@/lib/validate";

export async function POST(request: Request) {
  if (!fromSameOrigin(request)) return error("Cross-site request blocked.", 403);
  const body = await readBody(request);
  const email = normaliseEmail(body?.email);
  const password = typeof body?.password === "string" ? body.password.trim() : "";

  const problem = credentialError(email, password, "login");
  if (problem) return error(problem, 400);

  const user = await verifyCredentials(email, password);
  if (!user) return error("Wrong email or password.", 401);

  await startSession(user.id);
  return json({ user });
}
