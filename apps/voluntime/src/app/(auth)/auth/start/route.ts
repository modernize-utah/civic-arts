import { authorizeUrl, createPkce } from "@mc/auth";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const next = url.searchParams.get("next") || "/dashboard";
  const { verifier, challenge, state } = createPkce();
  const issuer = process.env.AUTH_ISSUER ?? "http://localhost:3002";
  const clientId = process.env.AUTH_CLIENT_ID ?? "voluntime";
  const redirectUri = process.env.AUTH_REDIRECT_URI ?? "http://localhost:3025/auth/callback";
  const response = NextResponse.redirect(
    authorizeUrl({ issuer, clientId, redirectUri, state, codeChallenge: challenge }),
  );
  const secure = process.env.NODE_ENV === "production";
  const base = { httpOnly: true, sameSite: "lax" as const, secure, path: "/", maxAge: 600 };
  response.cookies.set("mc_oauth_state", state, base);
  response.cookies.set("mc_oauth_verifier", verifier, base);
  response.cookies.set("mc_oauth_next", next.startsWith("/") ? next : "/dashboard", base);
  return response;
}
