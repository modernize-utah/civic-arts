// Metric catalog (catalog.ts): administrators add metrics, each with its first version.
import assert from "node:assert/strict";
import { describeAccess } from "./support/access.mjs";

describeAccess("metric catalog", {
  names: ["add_metric"],
  allowed: {
    as: "admin",
    call: "add_metric",
    args: () => ({ p_name: "Volunteer hours" }),
    check: async (id, w) => {
      const metric = await w.f.db.orm.portal.Metric.where((row) => row.id.eq(id)).first();
      assert.equal(metric.tenantId, w.tenant.id);
      assert.ok(await w.f.db.orm.portal.MetricVersion.where((row) => row.metricId.eq(id)).first());
    },
  },
  refused: { as: "submitter", call: "add_metric", args: () => ({ p_name: "Not mine to add" }) },
});
