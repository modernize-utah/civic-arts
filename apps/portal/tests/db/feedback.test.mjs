// Portal feedback and page comments (catalog.ts): administrators triage their own tenant's feedback.
import assert from "node:assert/strict";
import { test } from "node:test";
import { call, describeAccess } from "./support/access.mjs";

const feedbackRow = (w, tenant) =>
  w.f.db.orm.portal.PortalFeedback.create({ tenantId: tenant.id, submittedById: w.member.id, body: "The save button is hidden", directedTo: "admins" });
const statusOf = async (w, id) => (await w.f.db.orm.portal.PortalFeedback.where((row) => row.id.eq(id)).first()).status;

const access = describeAccess("feedback", {
  names: ["set_feedback_status", "set_feedback_issue"],
  setup: async (w) => {
    w.feedback = await feedbackRow(w, w.tenant);
  },
  allowed: {
    as: "admin",
    call: "set_feedback_status",
    args: (w) => ({ p_id: w.feedback.id, p_status: "planned" }),
    check: async (_, w) => assert.equal(await statusOf(w, w.feedback.id), "planned"),
  },
  refused: { as: "enterer", call: "set_feedback_status", args: (w) => ({ p_id: w.feedback.id, p_status: "closed" }) },
});

test("feedback: another tenant's administrator cannot change this tenant's feedback", async () => {
  const w = access.world();
  await call(w.outsider.id, "set_feedback_status", { p_id: w.feedback.id, p_status: "closed" });
  await call(w.outsider.id, "set_feedback_issue", { p_id: w.feedback.id, p_issue: 99 });
  const row = await w.f.db.orm.portal.PortalFeedback.where((r) => r.id.eq(w.feedback.id)).first();
  assert.deepEqual([row.status, row.issueNumber], ["planned", null]);
});
