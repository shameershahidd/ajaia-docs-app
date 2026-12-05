import { NextResponse, type NextRequest } from "next/server";
import { route } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/session";

function clearSession(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions, maxAge: 0 });
  return response;
}

export const POST = route(async () => clearSession(NextResponse.json({ ok: true })));

// Recovery for a validly signed cookie whose user no longer exists, which the
// proxy cannot detect. A signed-in user is never logged out by this GET.
export const GET = route(async (request: NextRequest) => {
  if (await getCurrentUser()) {
    return NextResponse.redirect(new URL("/documents", request.url));
  }
  return clearSession(NextResponse.redirect(new URL("/login", request.url)));
});
