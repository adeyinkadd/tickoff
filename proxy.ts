import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE = "tickoff_session";

// A quick first check: visitors with no session cookie go straight to the login page.
// Every page and API route still checks the session against the database.
export function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();
  const login = new URL("/login", request.url);
  login.searchParams.set("next", request.nextUrl.pathname);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/lists/:path*"],
};
