import assert from "node:assert/strict";
import { test } from "node:test";
import { isDesignatedSuperAdmin } from "@mc/db";

test("the seeded platform operators are designated super admins", () => {
  assert.equal(isDesignatedSuperAdmin("JasonBaddley@gmail.com"), true);
  assert.equal(isDesignatedSuperAdmin(" executivedirector@wjarts.org "), true);
  assert.equal(isDesignatedSuperAdmin("someone@example.test"), false);
});
