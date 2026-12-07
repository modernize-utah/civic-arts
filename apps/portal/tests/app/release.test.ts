// Task 8 follow-up: the dev deployment from main must not call itself "production".
import { test } from "node:test";
import assert from "node:assert/strict";
import { environmentLabel } from "../../lib/release-environment.ts";

test("a deployment from main on the dev team says dev, not production", () => {
  assert.equal(environmentLabel({ VERCEL_ENV: "production" }), "dev");
});

test("branch previews and local runs keep their names", () => {
  assert.equal(environmentLabel({ VERCEL_ENV: "preview" }), "preview");
  assert.equal(environmentLabel({}), "development");
});

test("an explicit PORTAL_ENVIRONMENT wins, so a real production project can say production", () => {
  assert.equal(environmentLabel({ PORTAL_ENVIRONMENT: "production", VERCEL_ENV: "production" }), "production");
  assert.equal(environmentLabel({ PORTAL_ENVIRONMENT: "  ", VERCEL_ENV: "production" }), "dev");
});
