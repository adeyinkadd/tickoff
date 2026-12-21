import { query } from "@/lib/db";
import { error, fromSameOrigin, json, readBody } from "@/lib/http";
import { emailKey, ipKey, recordAttempt, retryAfter, tooManyMessage } from "@/lib/limits";
import { sendResetEmail } from "@/lib/mail";
import { appOrigin, createResetToken } from "@/lib/reset";
import { normaliseEmail } from "@/lib/validate";

const SENT = "If that email has a Tickoff account, a reset link is on its way. It works for 30 minutes.";

export async function POST(request: Request) {
  if (!fromSameOrigin(request)) return error("Cross-site request blocked.", 403);
  const body = await readBody(request);
  const email = normaliseEmail(body?.email);
  if (!email) return error("Enter your email.", 400);

  const byEmail = emailKey(email, "forgot");
  const byIp = ipKey(request, "forgot");
  const wait = await retryAfter([
    [byEmail, 3],
    [byIp, 10],
  ]);
  if (wait > 0) return error(tooManyMessage(wait), 429);
  await recordAttempt([byEmail, byIp]);

  const [user] = await query<{ id: string }>("SELECT id FROM users WHERE email = $1", [email]);
  let resetLink: string | undefined;
  if (user) {
    const token = await createResetToken(user.id);
    resetLink = `${appOrigin(request)}/reset?token=${token}`;
    await sendResetEmail(email, resetLink);
  }

  // Test runs set EXPOSE_RESET_LINKS=1 to read the link without an inbox. Never set it on the live site.
  const expose = process.env.EXPOSE_RESET_LINKS === "1" && resetLink;
  return json(expose ? { message: SENT, resetLink } : { message: SENT });
}
