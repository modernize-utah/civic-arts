import { readSession } from "@mc/auth";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname.startsWith("/auth/")) return NextResponse.next();
  const session = await readSession({
    issuer: process.env.AUTH_ISSUER ?? "http://localhost:3002",
    clientId: process.env.AUTH_CLIENT_ID ?? "tenant",
    cookieHeader: request.headers.get("cookie"),
  });
  if (!session) {
    const next = encodeURIComponent(pathname + search);
    return NextResponse.redirect(new URL(`/auth/start?next=${next}`, request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
