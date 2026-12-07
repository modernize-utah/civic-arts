import { exchangeCode, userInfo, verifyIdToken } from "@mc/auth";
import { NextResponse } from "next/server";
import { signInFromAuthority } from "@/lib/api/features/auth";
import { setSessionCookies } from "@/lib/server/session";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookie = request.headers.get("cookie") ?? "";
  const read = (name: string) =>
    cookie
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${name}=`))
      ?.slice(name.length + 1);
  const expected = read("mc_oauth_state");
  const verifier = read("mc_oauth_verifier");
  const next = decodeURIComponent(read("mc_oauth_next") ?? "/dashboard");
  if (!code || !state || !verifier || state !== expected) {
    return NextResponse.redirect(new URL("/login?error=auth", url.origin));
  }
  const issuer = process.env.AUTH_ISSUER ?? "http://localhost:3002";
  const clientId = process.env.AUTH_CLIENT_ID ?? "voluntime";
  const redirectUri = process.env.AUTH_REDIRECT_URI ?? "http://localhost:3025/auth/callback";
  const tokens = await exchangeCode({
    issuer,
    clientId,
    clientSecret: process.env.AUTH_CLIENT_SECRET,
    redirectUri,
    code,
    codeVerifier: decodeURIComponent(verifier),
  });
  const person = await verifyIdToken(issuer, tokens.id_token, clientId);
  const profile = await userInfo(issuer, tokens.access_token);
  const session = await signInFromAuthority({
    subject: person.sub,
    email: profile.email,
    name: profile.name,
  });
  await setSessionCookies(session);
  const response = NextResponse.redirect(new URL(next.startsWith("/") ? next : "/dashboard", url.origin));
  response.cookies.delete("mc_oauth_state");
  response.cookies.delete("mc_oauth_verifier");
  response.cookies.delete("mc_oauth_next");
  return response;
}
