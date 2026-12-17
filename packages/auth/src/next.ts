import { authClient } from "@mc/config/env";
import { NextResponse, type NextRequest } from "next/server";
import { authorizeUrl, createPkce, exchangeCode, readCookie, readSession, safeRedirectPath, sessionCookieName, userInfo, verifyIdToken } from "./index";

// Route handlers for an app that signs people in through the central auth app with OAuth + PKCE.

type ClientDefaults = {
  /** Used when AUTH_CLIENT_ID is unset (local dev). */
  clientId: string;
  /** Used when AUTH_REDIRECT_URI is unset (local dev). */
  redirectUri: string;
  /** Where to land after sign-in when no safe `next` was given. */
  fallback?: string;
};

export type SignedInPerson = { subject: string; email: string; name: string; idToken: string; expiresIn: number };

const STATE = "mc_oauth_state";
const VERIFIER = "mc_oauth_verifier";
const NEXT = "mc_oauth_next";

const secure = () => process.env.NODE_ENV === "production";

export function authStartRoute(
  options: ClientDefaults & { prepare?: (url: URL) => { next?: string; params?: Record<string, string> } },
) {
  const fallback = options.fallback ?? "/";
  return async function GET(request: Request) {
    const url = new URL(request.url);
    const extra = options.prepare?.(url) ?? {};
    const next = url.searchParams.get("next") || extra.next || fallback;
    const { verifier, challenge, state } = createPkce();
    const { issuer, clientId, redirectUri } = authClient(options);
    const authorize = new URL(authorizeUrl({ issuer, clientId, redirectUri, state, codeChallenge: challenge }));
    for (const [key, value] of Object.entries(extra.params ?? {})) authorize.searchParams.set(key, value);
    const response = NextResponse.redirect(authorize);
    const base = { httpOnly: true, sameSite: "lax" as const, secure: secure(), path: "/", maxAge: 600 };
    response.cookies.set(STATE, state, base);
    response.cookies.set(VERIFIER, verifier, base);
    response.cookies.set(NEXT, safeRedirectPath(next, fallback), base);
    return response;
  };
}

export function authCallbackRoute(
  options: ClientDefaults & {
    /** Where a failed or tampered sign-in goes. */
    failurePath: string;
    /** App-specific work after the person is verified: create their record, set app cookies on `response`. */
    onSignIn: (person: SignedInPerson, response: NextResponse) => Promise<void>;
  },
) {
  const fallback = options.fallback ?? "/";
  return async function GET(request: Request) {
    const url = new URL(request.url);
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");
    const cookie = request.headers.get("cookie");
    const expected = readCookie(cookie, STATE);
    const verifier = readCookie(cookie, VERIFIER);
    const next = safeRedirectPath(readCookie(cookie, NEXT), fallback);
    if (!code || !state || !verifier || state !== expected) {
      return NextResponse.redirect(new URL(options.failurePath, url.origin));
    }
    const { issuer, clientId, clientSecret, redirectUri } = authClient(options);
    const tokens = await exchangeCode({ issuer, clientId, clientSecret, redirectUri, code, codeVerifier: verifier });
    const person = await verifyIdToken(issuer, tokens.id_token, clientId);
    const profile = await userInfo(issuer, tokens.access_token);
    const response = NextResponse.redirect(new URL(next, url.origin));
    await options.onSignIn(
      {
        subject: person.sub,
        email: profile.email || person.email,
        name: profile.name || person.name,
        idToken: tokens.id_token,
        expiresIn: tokens.expires_in ?? 3600,
      },
      response,
    );
    response.cookies.delete(STATE);
    response.cookies.delete(VERIFIER);
    response.cookies.delete(NEXT);
    return response;
  };
}

/** Stores the verified ID token as the app's session cookie. */
export function setSessionCookie(response: NextResponse, person: SignedInPerson) {
  response.cookies.set(sessionCookieName(), person.idToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: person.expiresIn,
    secure: secure(),
  });
}

/** A Next.js proxy that sends signed-out visitors to /auth/start and signed-in visitors away from /sign-in. */
export function sessionProxy(options: { clientId: string; isPublicPath: (pathname: string) => boolean }) {
  return async function proxy(request: NextRequest) {
    const { pathname, search } = request.nextUrl;
    const { issuer, clientId } = authClient({ clientId: options.clientId, redirectUri: "" });
    const session = await readSession({ issuer, clientId, cookieHeader: request.headers.get("cookie") });
    if (!session) {
      if (options.isPublicPath(pathname) || pathname.startsWith("/auth/")) return NextResponse.next();
      const next = encodeURIComponent(pathname + search);
      return NextResponse.redirect(new URL(`/auth/start?next=${next}`, request.url));
    }
    if (pathname === "/sign-in") return NextResponse.redirect(new URL("/", request.url));
    return NextResponse.next();
  };
}
