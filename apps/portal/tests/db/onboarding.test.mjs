// Onboarding (procedures.ts): administrators manage their own tenant's onboarding groups.
import assert from "node:assert/strict";
import { test } from "node:test";
import { call, describeAccess } from "./support/access.mjs";

const access = describeAccess("onboarding", {
  names: ["save_onboarding_group", "assign_onboarding_group", "mark_onboarding_done", "undo_onboarding", "onboarding_overview"],
  allowed: {
    as: "admin",
    call: "save_onboarding_group",
    args: () => ({ p_name: "New board members", p_items: [] }),
    check: (group, w) => assert.equal(group.tenantId, w.tenant.id),
  },
  refused: { as: "enterer", call: "save_onboarding_group", args: () => ({ p_name: "Mine", p_items: [] }) },
});

test("onboarding: another tenant's administrator cannot rename this tenant's group", async () => {
  const w = access.world();
  await assert.rejects(call(w.outsider.id, "save_onboarding_group", { p_group: w.result.id, p_name: "Taken", p_items: [] }), (error) => error.message === "not_found");
});
