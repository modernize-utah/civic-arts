// Enrollment counts (catalog.ts): an organization's report enterers record its counts; nobody else may.
import assert from "node:assert/strict";
import { call, describeAccess } from "./support/access.mjs";

const countArgs = (w, organization) => ({ p_org: organization.id, p_period: w.period.id, p_metric: w.metricId, p_version: w.versionId, p_value: 42 });

describeAccess("enrollment counts", {
  names: ["save_enrollment_count", "replace_enrollment_counts"],
  setup: async (w) => {
    w.period = await w.f.period(w.tenant, { kind: "fiscal_year" });
    w.metricId = await call(w.admin.id, "add_metric", { p_name: "Students enrolled" });
    w.versionId = (await w.f.db.orm.portal.MetricVersion.where((row) => row.metricId.eq(w.metricId)).first()).id;
  },
  allowed: {
    as: "enterer",
    call: "save_enrollment_count",
    args: (w) => countArgs(w, w.home),
    check: async (_, w) => {
      const count = await w.f.db.orm.portal.EnrollmentCount.where((row) => row.organizationId.eq(w.home.id)).first();
      assert.equal(Number(count.value), 42);
    },
  },
  refused: { as: "enterer", call: "save_enrollment_count", args: (w) => countArgs(w, w.other) },
});
