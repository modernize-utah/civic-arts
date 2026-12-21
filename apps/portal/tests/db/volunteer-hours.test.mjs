// Volunteer hours (aggregates.ts): hours are recorded in Time Track; the portal reads totals for an organization.
import assert from "node:assert/strict";
import { test } from "node:test";
import { call, describeAccess } from "./support/access.mjs";

const year = new Date().getFullYear() - 1;
const range = (organization) => ({ p_org: organization.id, p_from: `${year}-01-01`, p_to: `${year}-12-31` });

describeAccess("volunteer hours", {
  names: ["import_volunteer_hours", "volunteer_totals"],
  signedOutOpen: ["import_volunteer_hours"],
  allowed: { as: "submitter", call: "volunteer_totals", args: (w) => range(w.home), check: (totals) => assert.equal(totals.hours, 0) },
  refused: { as: "member", call: "volunteer_totals", args: (w) => range(w.home) },
});

test("volunteer hours: importing in the portal is retired", async () => {
  await assert.rejects(call(null, "import_volunteer_hours", {}), (error) => error.message === "recorded_in_timetrack");
});
