import { exchangeCode, userInfo, verifyIdToken } from "@mc/auth";
import { NextResponse } from "next/server";
import { createClient, ensurePerson } from "@/lib/data/client";
import { THEME_COOKIE, THEME_COOKIE_OPTIONS, parseTheme } from "@/lib/theme";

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
  const next = decodeURIComponent(read("mc_oauth_next") ?? "/");
  if (!code || !state || !verifier || state !== decodeURIComponent(expected ?? "")) {
    return NextResponse.redirect(new URL("/sign-in?status=wrong-code", url.origin));
  }
  const issuer = process.env.AUTH_ISSUER ?? "http://localhost:3002";
  const clientId = process.env.AUTH_CLIENT_ID ?? "portal";
  const redirectUri = process.env.AUTH_REDIRECT_URI ?? "http://localhost:3000/auth/callback";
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
  const personRow = await ensurePerson({ subject: person.sub, email: profile.email || person.email, name: profile.name || person.name });
  const db = createClient();
  // THM-01 (D.6): the saved theme follows the person to this browser. No row means Match my device.
  const { data: pref } = await db.from("person_preferences").select("theme").eq("person_id", personRow.id).maybeSingle();
  const theme = parseTheme(pref?.theme);
  const response = NextResponse.redirect(new URL(next.startsWith("/") ? next : "/", url.origin));
  if (theme === "device") response.cookies.delete(THEME_COOKIE);
  else response.cookies.set(THEME_COOKIE, theme, THEME_COOKIE_OPTIONS);
  response.cookies.set("mc_session", tokens.id_token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: tokens.expires_in ?? 3600,
    secure: process.env.NODE_ENV === "production",
  });
  response.cookies.delete("mc_oauth_state");
  response.cookies.delete("mc_oauth_verifier");
  response.cookies.delete("mc_oauth_next");
  return response;
}
