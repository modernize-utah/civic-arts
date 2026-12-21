// Tests for the OAuth helpers in src/index.ts and src/redirect.ts.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { after, before, describe, test } from "node:test";
import { authorizeUrl, clearSessionCookie, createPkce, readCookie, readSession, safeRedirectPath, sessionClientId, sessionCookie, sessionCookieName } from "../src/index";
import { startIssuer, type Issuer } from "./issuer";

describe("PKCE", () => {
  test("the challenge is the base64url SHA-256 of the verifier", () => {
    const { verifier, challenge, state } = createPkce();
    assert.equal(challenge, createHash("sha256").update(verifier).digest("base64url"));
    assert.match(verifier, /^[A-Za-z0-9_-]{43}$/);
    assert.match(state, /^[A-Za-z0-9_-]{22}$/);
  });

  test("every sign-in gets a fresh verifier and state", () => {
    const first = createPkce();
    const second = createPkce();
    assert.notEqual(first.verifier, second.verifier);
    assert.notEqual(first.state, second.state);
  });
});

test("authorizeUrl asks the issuer for a code with S256 PKCE", () => {
  const url = new URL(
    authorizeUrl({ issuer: "https://auth.example.test", clientId: "portal", redirectUri: "https://portal.example.test/auth/callback", state: "s1", codeChallenge: "c1" }),
  );
  assert.equal(url.origin + url.pathname, "https://auth.example.test/api/auth/oauth2/authorize");
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    response_type: "code",
    client_id: "portal",
    redirect_uri: "https://portal.example.test/auth/callback",
    state: "s1",
    code_challenge: "c1",
    code_challenge_method: "S256",
    scope: "openid profile email",
  });
});

describe("safeRedirectPath", () => {
  test("keeps same-site paths with their query and hash", () => {
    for (const path of ["/", "/people", "/people?tab=roles&x=1", "/reports#numbers"]) assert.equal(safeRedirectPath(path), path);
  });

  test("turns away anything that could leave the site", () => {
    const bad = ["https://evil.test", "//evil.test", "/\\evil.test", "\\\\evil.test", "people", "", "/\u0000x", "/a\nb", `/${"a".repeat(2048)}`, null, 7, undefined];
    for (const next of bad) assert.equal(safeRedirectPath(next, "/home"), "/home", JSON.stringify(next));
  });
});

test("readCookie finds and decodes one cookie, and tolerates bad encoding", () => {
  const header = "a=1; mc_oauth_next=%2Fpeople%3Fx%3D1; broken=%E0%A4%A";
  assert.equal(readCookie(header, "mc_oauth_next"), "/people?x=1");
  assert.equal(readCookie(header, "broken"), "%E0%A4%A");
  assert.equal(readCookie(header, "missing"), undefined);
  assert.equal(readCookie(null, "a"), undefined);
});

test("the session cookie is HttpOnly and Lax, and Secure only in production", () => {
  const env = process.env as Record<string, string | undefined>;
  const before = env.NODE_ENV;
  try {
    env.NODE_ENV = "development";
    assert.equal(sessionCookie("tok", 60), `${sessionCookieName()}=tok; Path=/; HttpOnly; SameSite=Lax; Max-Age=60`);
    env.NODE_ENV = "production";
    assert.match(sessionCookie("tok", 60), /; Secure$/);
  } finally {
    env.NODE_ENV = before;
  }
  assert.match(clearSessionCookie(), /Max-Age=0/);
});

describe("readSession", () => {
  let issuer: Issuer;
  before(async () => {
    issuer = await startIssuer("portal");
  });
  after(() => issuer.close());

  const read = (token: string | null, clientId = "portal") =>
    readSession({ issuer: issuer.origin, clientId, cookieHeader: token === null ? null : `other=1; ${sessionCookieName()}=${encodeURIComponent(token)}` });

  test("returns the person for a token the issuer signed for this app", async () => {
    assert.deepEqual(await read(await issuer.idToken()), { sub: "user-1", email: "ada@example.test", name: "Ada Lovelace" });
  });

  test("refuses a token for another app, from another issuer, expired, or tampered with", async () => {
    assert.equal(await read(await issuer.idToken(), "admin"), null);
    assert.equal(await read(await issuer.idToken({ issuer: "https://evil.test/api/auth" })), null);
    assert.equal(await read(await issuer.idToken({ expiresIn: "-1m" })), null);
    const [header, , signature] = (await issuer.idToken()).split(".");
    const forged = Buffer.from(JSON.stringify({ sub: "admin", aud: "portal", iss: `${issuer.origin}/api/auth`, exp: 9_999_999_999 })).toString("base64url");
    assert.equal(await read(`${header}.${forged}.${signature}`), null);
  });

  test("is signed out with no cookie or an empty one", async () => {
    assert.equal(await read(null), null);
    assert.equal(await readSession({ issuer: issuer.origin, clientId: "portal", cookieHeader: "other=1" }), null);
  });
});

describe("sessionClientId", () => {
  const env = process.env as Record<string, string | undefined>;

  test("prefers AUTH_CLIENT_ID, then the redirect URI, then the fallback", () => {
    const before = { id: env.AUTH_CLIENT_ID, redirect: env.AUTH_REDIRECT_URI };
    try {
      env.AUTH_CLIENT_ID = "admin";
      env.AUTH_REDIRECT_URI = "https://portal.artsis.org/auth/callback";
      assert.equal(sessionClientId(), "admin");
      delete env.AUTH_CLIENT_ID;
      env.AUTH_REDIRECT_URI = "https://admin.artsis.org/auth/callback";
      assert.equal(sessionClientId(), "admin");
      env.AUTH_REDIRECT_URI = "https://portal.artsis.org/auth/callback";
      assert.equal(sessionClientId(), "portal");
      delete env.AUTH_REDIRECT_URI;
      assert.equal(sessionClientId(), "portal");
      assert.equal(sessionClientId("admin"), "admin");
    } finally {
      env.AUTH_CLIENT_ID = before.id;
      env.AUTH_REDIRECT_URI = before.redirect;
    }
  });
});
