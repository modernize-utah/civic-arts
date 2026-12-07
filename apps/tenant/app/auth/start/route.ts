import { authorizeUrl, createPkce } from "@mc/auth";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const signup = url.searchParams.get("intent") === "signup";
  const next = url.searchParams.get("next") || (signup ? "/tenants/new" : "/");
  const { verifier, challenge, state } = createPkce();
  const issuer = process.env.AUTH_ISSUER ?? "http://localhost:3002";
  const clientId = process.env.AUTH_CLIENT_ID ?? "tenant";
  const redirectUri = process.env.AUTH_REDIRECT_URI ?? "http://localhost:3007/auth/callback";
  const authorize = new URL(authorizeUrl({ issuer, clientId, redirectUri, state, codeChallenge: challenge }));
  if (signup) authorize.searchParams.set("screen", "signup");
  const response = NextResponse.redirect(authorize);
  const base = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: 600 };
  response.cookies.set("mc_oauth_state", state, base);
  response.cookies.set("mc_oauth_verifier", verifier, base);
  response.cookies.set("mc_oauth_next", next.startsWith("/") ? next : "/", base);
  return response;
}
