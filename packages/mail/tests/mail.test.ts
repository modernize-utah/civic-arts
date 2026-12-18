import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { MailError, mailConfigured, sendMail } from "../src/index.ts";

const env = process.env as Record<string, string | undefined>;
const saved = { ...env };
const originalFetch = globalThis.fetch;

const set = (values: Record<string, string | undefined>) => {
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined) delete env[key];
    else env[key] = value;
  }
};

afterEach(() => {
  for (const key of Object.keys(env)) if (!(key in saved)) delete env[key];
  Object.assign(env, saved);
  globalThis.fetch = originalFetch;
});

test("mailConfigured needs a key and a from address", () => {
  set({ RESEND_API_KEY: undefined, FROM_EMAIL: undefined, EMAIL_FROM: undefined, APP_ENV: "local" });
  assert.equal(mailConfigured(), false);
  set({ RESEND_API_KEY: "re_test", FROM_EMAIL: "Auth <noreply@artsis.org>" });
  assert.equal(mailConfigured(), true);
});

test("sendMail posts to Resend with FROM_EMAIL", async () => {
  set({
    APP_ENV: "production",
    RESEND_API_KEY: "re_test",
    FROM_EMAIL: "Auth <noreply@artsis.org>",
    EMAIL_FROM: undefined,
    RESEND_API_URL: "https://api.resend.com/emails",
  });
  let captured: { url: string; body: Record<string, unknown> } | undefined;
  globalThis.fetch = (async (url, init) => {
    captured = { url: String(url), body: JSON.parse(String(init?.body)) };
    return new Response(JSON.stringify({ id: "mail" }), { status: 200 });
  }) as typeof fetch;

  await sendMail({ to: "person@example.com", subject: "Code", text: "123456", html: "<p>123456</p>" });
  assert.equal(captured?.url, "https://api.resend.com/emails");
  assert.deepEqual(captured?.body, {
    from: "Auth <noreply@artsis.org>",
    to: ["person@example.com"],
    subject: "Code",
    html: "<p>123456</p>",
    text: "123456",
  });
});

test("local sendMail logs and returns when Resend is unset", async () => {
  set({ APP_ENV: "local", NODE_ENV: "development", RESEND_API_KEY: undefined, FROM_EMAIL: undefined, EMAIL_FROM: undefined });
  await sendMail({ to: "person@example.com", subject: "Code", text: "123456", html: "<p>123456</p>" });
});

test("production sendMail throws when Resend is unset", async () => {
  set({ APP_ENV: "production", RESEND_API_KEY: undefined, FROM_EMAIL: undefined, EMAIL_FROM: undefined });
  await assert.rejects(
    () => sendMail({ to: "person@example.com", subject: "Code", text: "123456", html: "<p>123456</p>" }),
    (error) => error instanceof MailError && error.message === "Email is not configured.",
  );
});
