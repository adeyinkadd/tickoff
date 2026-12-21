import { hashPassword } from "@/lib/auth";
import { error, fromSameOrigin, json, readBody } from "@/lib/http";
import { consumeResetToken, setPassword } from "@/lib/reset";
import { LIMITS } from "@/lib/validate";

export async function POST(request: Request) {
  if (!fromSameOrigin(request)) return error("Cross-site request blocked.", 403);
  const body = await readBody(request);
  const token = typeof body?.token === "string" ? body.token : "";
  const password = typeof body?.password === "string" ? body.password.trim() : "";

  if (!password) return error("Enter a new password.", 400);
  if (password.length < LIMITS.passwordMin) return error(`Use a password of at least ${LIMITS.passwordMin} characters.`, 400);
  if (password.length > LIMITS.passwordMax) return error(`Use a password of at most ${LIMITS.passwordMax} characters.`, 400);
  if (!token) return error("This reset link is not valid. Ask for a new one.", 400);

  const passwordHash = await hashPassword(password);
  const userId = await consumeResetToken(token);
  if (!userId) return error("This reset link has expired or was already used. Ask for a new one.", 400);

  await setPassword(userId, passwordHash);
  return json({ ok: true });
}
