// Task 5 criterion 8: history in plain words.
import { test } from "node:test";
import assert from "node:assert/strict";
import { byWhom, describe, type HistoryRow } from "@mc/portal-core/admin/history";

const names = { roles: { r1: "Contributor", r2: "AO leader" }, orgs: { o1: "WJS" } };
const row = (p: Partial<HistoryRow>): HistoryRow => ({
  id: 1,
  occurred_at: "2026-11-04T20:00:00Z",
  action: "update",
  table_name: "memberships",
  before: null,
  after: null,
  actor_name: "Dillon Workman",
  ...p,
});

test("role change reads as a sentence with who did it", () => {
  const e = row({
    before: { role_id: "r1", organization_id: "o1" },
    after: { role_id: "r2", organization_id: "o1" },
  });
  assert.deepEqual(describe(e, names), ["Role changed from Contributor to AO leader, WJS"]);
  assert.equal(byWhom(e), "by Dillon Workman");
  assert.equal(byWhom(row({ actor_name: null })), "by the system");
});

test("membership added, ended, suspended, reactivated", () => {
  const m = { role_id: "r1", organization_id: "o1", starts_on: "2026-01-01" };
  assert.deepEqual(describe(row({ action: "insert", after: m }), names), ["Added as Contributor, WJS, starting Jan 1, 2026"]);
  assert.deepEqual(describe(row({ before: m, after: { ...m, ends_on: "2026-12-31" } }), names), [
    "Contributor, WJS ends Dec 31, 2026",
  ]);
  assert.deepEqual(
    describe(row({ before: m, after: { ...m, suspended_at: "x", suspension_reason: "Leave" } }), names),
    ["Suspended: Contributor, WJS (Leave)"],
  );
  assert.deepEqual(describe(row({ before: { ...m, suspended_at: "x" }, after: m }), names), ["Reactivated: Contributor, WJS"]);
});

test("portal access and person changes", () => {
  assert.deepEqual(describe(row({ table_name: "allowed_emails", action: "insert", after: {} }), names), ["Portal access granted"]);
  assert.deepEqual(
    describe(row({ table_name: "allowed_emails", before: { revoked_at: null }, after: { revoked_at: "x" } }), names),
    ["Portal access revoked"],
  );
  assert.deepEqual(
    describe(row({ table_name: "people", before: { auth_user_id: null }, after: { auth_user_id: "u" } }), names),
    ["Signed in for the first time"],
  );
  assert.deepEqual(
    describe(row({ table_name: "people", before: { display_name: "A", updated_at: 1 }, after: { display_name: "B", updated_at: 2 } }), names),
    ["Name changed from A to B"],
  );
});
