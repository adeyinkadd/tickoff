import { endSession } from "@/lib/auth";
import { error, fromSameOrigin, json } from "@/lib/http";

export async function POST(request: Request) {
  if (!fromSameOrigin(request)) return error("Cross-site request blocked.", 403);
  await endSession();
  return json({ ok: true });
}
