// Launch checklist (procedures.ts): administrators tick and untick their tenant's launch steps.
import assert from "node:assert/strict";
import { describeAccess } from "./support/access.mjs";

describeAccess("launch checklist", {
  names: ["launch_facts", "tick_launch_step", "untick_launch_step"],
  allowed: {
    as: "admin",
    call: "tick_launch_step",
    args: () => ({ p_key: "brand" }),
    check: async (result, w) => {
      assert.deepEqual(result, { key: "brand" });
      const tick = await w.f.db.orm.platform.LaunchTick.where((row) => row.tenantId.eq(w.tenant.id)).first();
      assert.equal(tick.stepKey, "brand");
    },
  },
  refused: { as: "enterer", call: "launch_facts" },
});
