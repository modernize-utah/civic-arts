// Report values and periodic reports (catalog.ts): enterers save values, submitters submit, administrators reopen.
import assert from "node:assert/strict";
import { describeAccess } from "./support/access.mjs";

describeAccess("report values", {
  names: ["save_report_value", "submit_report", "reopen_report"],
  allowed: {
    as: "submitter",
    call: "submit_report",
    args: (w) => ({ p_org: w.home.id }),
    check: (result) => assert.deepEqual(result, { submitted: true }),
  },
  refused: { as: "enterer", call: "submit_report", args: (w) => ({ p_org: w.home.id }) },
});
