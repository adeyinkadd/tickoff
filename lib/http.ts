import "server-only";
import { getCurrentUser, type User } from "./auth";

export function json(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export function error(message: string, status: number): Response {
  return json({ error: message }, status);
}

/** Rejects writes sent from another site's page. Requests with no Origin header (scripts, curl) pass unless Sec-Fetch-Site indicates cross-site. */
export function fromSameOrigin(request: Request): boolean {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    return false;
  }
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await request.json();
    return body && typeof body === "object" && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  }
}

type Handler<C> = (request: Request, user: User, context: C) => Promise<Response>;

/** Wraps a route handler so it only runs for a signed-in user. */
export function withUser<C>(handler: Handler<C>) {
  return async (request: Request, context: C): Promise<Response> => {
    if (request.method !== "GET" && !fromSameOrigin(request)) return error("Cross-site request blocked.", 403);
    const user = await getCurrentUser();
    if (!user) return error("Please log in.", 401);
    try {
      return await handler(request, user, context);
    } catch (err) {
      console.error(err);
      return error("Something went wrong. Please try again.", 500);
    }
  };
}
