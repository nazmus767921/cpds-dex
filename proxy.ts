import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PUBLIC_PATH_PREFIXES = [
  "/health",
  "/api/health",
  "/api/auth",
  "/api/scanner",
  "/scan",
  "/_next",
  "/favicon.ico",
  "/login",
  "/forgot-password",
];

export function resolveProxyAction(
  pathname: string,
  hasSessionCookie: boolean
): { action: "next" | "redirect"; destination?: string } {
  if (PUBLIC_PATH_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return { action: "next" };
  }

  if (!hasSessionCookie) {
    return { action: "redirect", destination: "/login" };
  }

  return { action: "next" };
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const sessionToken =
    request.cookies.get("better-auth.session_token")?.value ??
    request.cookies.get("__Secure-better-auth.session_token")?.value;

  const decision = resolveProxyAction(pathname, Boolean(sessionToken));

  if (decision.action === "redirect" && decision.destination) {
    const url = new URL(decision.destination, request.url);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|pdf)$).*)"],
};
