// Tests for the typed environment readers in src/env.ts.
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { EnvError, appEnv, authClient, isLocalEnvironment, mailEnv, mailFrom } from "../src/env";

const env = process.env as Record<string, string | undefined>;
const saved = { ...env };
const set = (values: Record<string, string | undefined>) => {
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined) delete env[key];
    else env[key] = value;
  }
};
afterEach(() => {
  for (const key of Object.keys(env)) if (!(key in saved)) delete env[key];
  Object.assign(env, saved);
});

test("auth client settings default to local dev and take the environment when set", () => {
  set({ AUTH_ISSUER: undefined, AUTH_CLIENT_ID: undefined, AUTH_CLIENT_SECRET: undefined, AUTH_REDIRECT_URI: undefined });
  assert.deepEqual(authClient({ clientId: "portal", redirectUri: "http://localhost:3011/auth/callback" }), {
    issuer: "http://localhost:3002",
    clientId: "portal",
    clientSecret: undefined,
    redirectUri: "http://localhost:3011/auth/callback",
  });
  set({ AUTH_ISSUER: "https://auth.artsis.org", AUTH_CLIENT_ID: "portal-prod", AUTH_REDIRECT_URI: "https://portal.artsis.org/auth/callback" });
  const live = authClient({ clientId: "portal", redirectUri: "http://localhost:3011/auth/callback" });
  assert.deepEqual([live.issuer, live.clientId, live.redirectUri], ["https://auth.artsis.org", "portal-prod", "https://portal.artsis.org/auth/callback"]);
});

test("an issuer that is not a URL is a clear error, not a silent default", () => {
  set({ AUTH_ISSUER: "auth.artsis.org" });
  assert.throws(() => authClient({ clientId: "portal", redirectUri: "" }), (error) => error instanceof EnvError && /AUTH_ISSUER/.test(error.message));
});

test("blank values read as unset", () => {
  set({ AUTH_CLIENT_ID: "   ", RESEND_API_KEY: "" });
  assert.equal(authClient({ clientId: "fallback", redirectUri: "" }).clientId, "fallback");
  assert.equal(mailEnv().RESEND_API_KEY, undefined);
});

test("mail settings default to the Resend API and prefer FROM_EMAIL", () => {
  set({ FROM_EMAIL: undefined, EMAIL_FROM: "Old <noreply@example.com>", RESEND_API_URL: undefined });
  assert.equal(mailEnv().RESEND_API_URL, "https://api.resend.com/emails");
  assert.equal(mailFrom(), "Old <noreply@example.com>");
  set({ FROM_EMAIL: "Auth <noreply@artsis.org>" });
  assert.equal(mailFrom(), "Auth <noreply@artsis.org>");
});

// Readers cache once NODE_ENV is production, so each case loads its own copy of the module.
let copies = 0;
const freshEnv = (): Promise<typeof import("../src/env")> => import(`../src/env.ts?copy=${++copies}`);

test("a local environment is APP_ENV local or development, or no APP_ENV outside production", async () => {
  const cases: [string | undefined, string, boolean][] = [
    ["local", "production", true],
    ["development", "production", true],
    [undefined, "development", true],
    [undefined, "production", false],
    ["production", "development", false],
    ["staging", "development", false],
  ];
  for (const [APP_ENV, NODE_ENV, expected] of cases) {
    set({ APP_ENV, NODE_ENV });
    assert.equal((await freshEnv()).isLocalEnvironment(), expected, `${APP_ENV}/${NODE_ENV}`);
  }
  set({ NODE_ENV: "nonsense" });
  assert.equal(appEnv().NODE_ENV, "development");
});

test("production reads the environment once; other environments read it every time", async () => {
  set({ NODE_ENV: "development", APP_ENV: "local" });
  assert.equal(isLocalEnvironment(), true);
  set({ APP_ENV: "staging" });
  assert.equal(isLocalEnvironment(), false);

  const production = await freshEnv();
  set({ NODE_ENV: "production", APP_ENV: "production" });
  assert.equal(production.isLocalEnvironment(), false);
  set({ APP_ENV: "local" });
  assert.equal(production.isLocalEnvironment(), false);
});
