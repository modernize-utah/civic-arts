import { createHash, randomBytes } from "node:crypto";
import { createRemoteJWKSet, jwtVerify, type JWTPayload } from "jose";

export { readCookie, safeRedirectPath } from "./redirect";

/** OAuth client id for the running app. AUTH_CLIENT_ID wins; otherwise the redirect URI names the app. */
export function sessionClientId(fallback = "portal") {
  const configured = process.env.AUTH_CLIENT_ID?.trim();
  if (configured) return configured;
  const redirect = process.env.AUTH_REDIRECT_URI ?? "";
  if (/admin\.artsis\.org|:3005\b/.test(redirect)) return "admin";
  if (/timetrack\.artsis\.org|:3025\b|:3004\b|:3001\b/.test(redirect)) return "timetrack";
  if (/portal\.artsis\.org|:3000\b/.test(redirect)) return "portal";
  return fallback;
}

export type AuthSession = {
  sub: string;
  email: string;
  name: string;
};

const COOKIE = "mc_session";

export function sessionCookieName() {
  return COOKIE;
}

export function createPkce() {
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const state = randomBytes(16).toString("base64url");
  return { verifier, challenge, state };
}

export function authorizeUrl(options: {
  issuer: string;
  clientId: string;
  redirectUri: string;
  state: string;
  codeChallenge: string;
  scope?: string;
}) {
  const url = new URL("/api/auth/oauth2/authorize", options.issuer);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", options.clientId);
  url.searchParams.set("redirect_uri", options.redirectUri);
  url.searchParams.set("state", options.state);
  url.searchParams.set("code_challenge", options.codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("scope", options.scope ?? "openid profile email");
  return url.toString();
}

export async function exchangeCode(options: {
  issuer: string;
  clientId: string;
  clientSecret?: string;
  redirectUri: string;
  code: string;
  codeVerifier: string;
}) {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: options.clientId,
    redirect_uri: options.redirectUri,
    code: options.code,
    code_verifier: options.codeVerifier,
  });
  if (options.clientSecret) body.set("client_secret", options.clientSecret);
  const response = await fetch(new URL("/api/auth/oauth2/token", options.issuer), {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!response.ok) {
    throw new Error(`Auth token exchange failed (${response.status})`);
  }
  return (await response.json()) as { access_token: string; id_token: string; refresh_token?: string; expires_in: number };
}

const jwks = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

function keysFor(issuer: string) {
  const existing = jwks.get(issuer);
  if (existing) return existing;
  const set = createRemoteJWKSet(new URL("/api/auth/jwks", issuer));
  jwks.set(issuer, set);
  return set;
}

export async function verifyIdToken(issuer: string, idToken: string, clientId: string): Promise<AuthSession> {
  const origin = issuer.replace(/\/$/, "");
  const { payload } = await jwtVerify(idToken, keysFor(origin), {
    issuer: `${origin}/api/auth`,
    audience: clientId,
  });
  return sessionFromPayload(payload);
}

export async function userInfo(issuer: string, accessToken: string): Promise<AuthSession> {
  const response = await fetch(new URL("/api/auth/oauth2/userinfo", issuer), {
    headers: { authorization: `Bearer ${accessToken}` },
  });
  if (!response.ok) {
    throw new Error(`Auth user info failed (${response.status})`);
  }
  const payload = (await response.json()) as { sub?: string; email?: string; name?: string };
  return {
    sub: String(payload.sub ?? ""),
    email: payload.email ?? "",
    name: payload.name ?? payload.email ?? "",
  };
}

function sessionFromPayload(payload: JWTPayload): AuthSession {
  const email = typeof payload.email === "string" ? payload.email : "";
  const name = typeof payload.name === "string" ? payload.name : email;
  return { sub: String(payload.sub), email, name };
}

export function sessionCookie(idToken: string, maxAge: number) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${COOKIE}=${idToken}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

export function clearSessionCookie() {
  return `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export async function readSession(options: {
  issuer: string;
  clientId: string;
  cookieHeader: string | null;
}): Promise<AuthSession | null> {
  if (!options.cookieHeader) return null;
  const token = options.cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1);
  if (!token) return null;
  try {
    return await verifyIdToken(options.issuer, decodeURIComponent(token), options.clientId);
  } catch {
    return null;
  }
}
