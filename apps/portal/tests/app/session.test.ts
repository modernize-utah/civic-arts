// Tests for the sign-in rules in lib/auth/session.ts.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MAX_SIGN_IN_AGE_SECONDS,
  isPublicPath,
  normalizeCode,
  normalizeEmail,
  safeNext,
  signInExpired,
  signedInAt,
} from "@mc/portal-core/auth/session";

const now = 1_800_000_000;

test("7/14 days: a sign-in within 14 days is valid; older, or missing, needs a new code", () => {
  assert.equal(signInExpired({ amr: [{ method: "otp", timestamp: now - 60 }] }, now), false);
  assert.equal(signInExpired({ amr: [{ method: "otp", timestamp: now - MAX_SIGN_IN_AGE_SECONDS }] }, now), false);
  assert.equal(signInExpired({ amr: [{ method: "otp", timestamp: now - MAX_SIGN_IN_AGE_SECONDS - 1 }] }, now), true);
  assert.equal(signInExpired({}, now), true);
  assert.equal(signInExpired(null, now), true);
  assert.equal(signInExpired({ amr: "nonsense" }, now), true);
  assert.equal(MAX_SIGN_IN_AGE_SECONDS, 14 * 24 * 60 * 60);
});

test("the most recent code entry counts", () => {
  assert.equal(signedInAt({ amr: [{ timestamp: 10 }, { timestamp: 30 }, { timestamp: 20 }] }), 30);
});

test("7. only sign in, access ended, privacy, and terms are public", () => {
  for (const p of [
    "/sign-in",
    "/access-ended",
    "/privacy",
    "/terms",
    "/fishbone-tool",
    "/api/reminders/run",
    "/oauth/token",
    "/.well-known/jwks.json",
    "/.well-known/openid-configuration",
    "/api/v1/people",
    "/api/integrations/deliver",
  ]) assert.equal(isPublicPath(p), true, p);
  for (const p of ["/", "/people", "/feedback", "/sign-inx", "/privacy-admin", "/fishbone-toolx", "/fishbone", "/oauth/authorize", "/oauth/confirm"]) {
    assert.equal(isPublicPath(p), false, p);
  }
});

test("7. after sign-in, only same-site return addresses are used", () => {
  assert.equal(safeNext("/people?x=1"), "/people?x=1");
  for (const bad of ["https://evil.example", "//evil.example", "/\\evil", "people", "", undefined, 5, "/sign-in"]) {
    assert.equal(safeNext(bad), "/", String(bad));
  }
});

test("1. codes are exactly 6 digits; spaces are ignored", () => {
  assert.equal(normalizeCode("123456"), "123456");
  assert.equal(normalizeCode("123 456"), "123456");
  for (const bad of ["12345", "1234567", "12a456", "", null]) assert.equal(normalizeCode(bad), null, String(bad));
});

test("emails are trimmed and lowercased; malformed ones are refused", () => {
  assert.equal(normalizeEmail("  Name@Example.COM "), "name@example.com");
  for (const bad of ["name", "name@", "@example.com", "a b@example.com", "", null]) {
    assert.equal(normalizeEmail(bad), null, String(bad));
  }
});
