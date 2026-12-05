import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

// Optimistic check of the JWT only. Pages and routes still verify the user.
export async function proxy(request: NextRequest) {
  const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);
  const { pathname } = request.nextUrl;
  const isDocuments = pathname === "/documents" || pathname.startsWith("/documents/");

  if (!session && isDocuments) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (session && (pathname === "/login" || pathname === "/")) {
    return NextResponse.redirect(new URL("/documents", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/login", "/documents/:path*"],
};
