import { readSession } from "@mc/auth";
import { NextResponse, type NextRequest } from "next/server";
import { isPublicPath } from "@/lib/auth/session";

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const session = await readSession({
    issuer: process.env.AUTH_ISSUER ?? "http://localhost:3002",
    clientId: process.env.AUTH_CLIENT_ID ?? "portal",
    cookieHeader: request.headers.get("cookie"),
  });
  if (!session) {
    if (isPublicPath(pathname) || pathname.startsWith("/auth/")) return NextResponse.next();
    const next = encodeURIComponent(pathname + search);
    return NextResponse.redirect(new URL(`/auth/start?next=${next}`, request.url));
  }
  if (pathname === "/sign-in") return NextResponse.redirect(new URL("/", request.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
