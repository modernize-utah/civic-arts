// Report goals (catalog.ts): an organization's report enterers set its goals; nobody in another organization may.
import assert from "node:assert/strict";
import { call, describeAccess } from "./support/access.mjs";

const goalArgs = (w, organization) => ({ p_org: organization.id, p_period: w.period.id, p_metric: w.metricId, p_version: w.versionId, p_target: 500 });

describeAccess("report goals", {
  names: ["save_report_goal"],
  setup: async (w) => {
    w.period = await w.f.period(w.tenant, { kind: "fiscal_year" });
    w.metricId = await call(w.admin.id, "add_metric", { p_name: "Audience" });
    w.versionId = (await w.f.db.orm.portal.MetricVersion.where((row) => row.metricId.eq(w.metricId)).first()).id;
  },
  allowed: {
    as: "enterer",
    call: "save_report_goal",
    args: (w) => goalArgs(w, w.home),
    check: async (_, w) => {
      const goal = await w.f.db.orm.portal.ReportGoal.where((row) => row.organizationId.eq(w.home.id)).first();
      assert.equal(Number(goal.target), 500);
    },
  },
  refused: { as: "enterer", call: "save_report_goal", args: (w) => goalArgs(w, w.other) },
});
