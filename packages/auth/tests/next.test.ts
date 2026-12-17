// Tests for the Next.js sign-in routes and proxy in src/next.ts, against a local stand-in for the auth app.
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { NextRequest } from "next/server";
import { sessionCookieName } from "../src/index";
import { authCallbackRoute, authStartRoute, sessionProxy, setSessionCookie, type SignedInPerson } from "../src/next";
import { startIssuer, type Issuer } from "./issuer";

const app = "https://portal.example.test";
const client = { clientId: "portal", redirectUri: `${app}/auth/callback` };
let issuer: Issuer;

before(async () => {
  issuer = await startIssuer("portal");
  process.env.AUTH_ISSUER = issuer.origin;
});
after(() => issuer.close());

const cookiesOf = (response: Response) =>
  Object.fromEntries(response.headers.getSetCookie().map((line) => line.split(";")[0].split("=")).map(([name, ...value]) => [name, decodeURIComponent(value.join("="))]));

describe("authStartRoute", () => {
  test("sends the browser to the issuer and remembers state, verifier and a safe return path", async () => {
    const response = await authStartRoute(client)(new Request(`${app}/auth/start?next=%2Freports%3Fyear%3D2026`));
    const location = new URL(response.headers.get("location")!);
    assert.equal(location.origin, issuer.origin);
    const cookies = cookiesOf(response);
    assert.equal(location.searchParams.get("state"), cookies.mc_oauth_state);
    assert.ok(cookies.mc_oauth_verifier);
    assert.equal(cookies.mc_oauth_next, "/reports?year=2026");
  });

  test("an off-site return path falls back to the app's default", async () => {
    const response = await authStartRoute({ ...client, fallback: "/home" })(new Request(`${app}/auth/start?next=//evil.test`));
    assert.equal(cookiesOf(response).mc_oauth_next, "/home");
  });
});

describe("authCallbackRoute", () => {
  const signedIn: SignedInPerson[] = [];
  const callback = authCallbackRoute({
    ...client,
    failurePath: "/sign-in?msg=failed",
    onSignIn: async (person, response) => {
      signedIn.push(person);
      setSessionCookie(response, person);
    },
  });
  const request = (query: string, cookie: string) => new Request(`${app}/auth/callback?${query}`, { headers: { cookie } });

  test("a state that does not match the cookie is turned away before any token exchange", async () => {
    const response = await callback(request("code=good-code&state=forged", "mc_oauth_state=real; mc_oauth_verifier=v"));
    assert.equal(response.headers.get("location"), `${app}/sign-in?msg=failed`);
    assert.equal(signedIn.length, 0);
  });

  test("a matching state exchanges the code with the verifier, signs the person in, and returns them", async () => {
    const response = await callback(request("code=good-code&state=s1", "mc_oauth_state=s1; mc_oauth_verifier=v1; mc_oauth_next=%2Fpeople"));
    assert.equal(response.headers.get("location"), `${app}/people`);
    assert.equal(issuer.lastTokenRequest()?.get("code_verifier"), "v1");
    assert.deepEqual(
      signedIn.map(({ subject, email, name, expiresIn }) => ({ subject, email, name, expiresIn })),
      [{ subject: "user-1", email: "ada@example.test", name: "Ada King", expiresIn: 900 }],
    );
    const cookies = cookiesOf(response);
    assert.ok(cookies[sessionCookieName()]);
    assert.equal(cookies.mc_oauth_state, "");
  });
});

describe("sessionProxy", () => {
  const proxy = sessionProxy({ clientId: "portal", isPublicPath: (path) => path === "/privacy" });
  const visit = async (path: string, token?: string) =>
    proxy(new NextRequest(`${app}${path}`, { headers: token ? { cookie: `${sessionCookieName()}=${token}` } : {} }));
  const passes = (response: Response) => response.headers.get("x-middleware-next") === "1";

  test("a signed-out visitor goes to sign-in with the page they wanted", async () => {
    const response = await visit("/reports?year=2026");
    assert.equal(response.headers.get("location"), `${app}/auth/start?next=%2Freports%3Fyear%3D2026`);
  });

  test("public pages and the auth routes stay open when signed out", async () => {
    assert.ok(passes(await visit("/privacy")));
    assert.ok(passes(await visit("/auth/callback")));
  });

  test("a signed-in visitor passes, and is sent home from the sign-in page", async () => {
    const token = await issuer.idToken();
    assert.ok(passes(await visit("/reports", token)));
    assert.equal((await visit("/sign-in", token)).headers.get("location"), `${app}/`);
  });

  test("a token for another app counts as signed out", async () => {
    const response = await visit("/reports", await issuer.idToken({ aud: "admin" }));
    assert.match(response.headers.get("location") ?? "", /\/auth\/start/);
  });
});