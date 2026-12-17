// Staff review list (reports.ts): administrators see every annual report in their tenant.
import assert from "node:assert/strict";
import { describeAccess } from "./support/access.mjs";

describeAccess("staff review", {
  names: ["staff_review_list", "my_report_orgs"],
  allowed: { as: "admin", call: "staff_review_list", check: (rows, w) => assert.ok(rows.every((row) => row.tenantId === w.tenant.id)) },
  refused: { as: "enterer", call: "staff_review_list" },
});
