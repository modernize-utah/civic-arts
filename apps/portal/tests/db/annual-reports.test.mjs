// Annual reports (packages/portal-data/src/reports.ts): entering answers needs reports.enter, submitting needs
// reports.submit, and the report year's dates belong to administrators.
import assert from "node:assert/strict";
import { test } from "node:test";
import { call, describeAccess, notAllowed } from "./support/access.mjs";

const year = new Date().getFullYear() - 1;

const access = describeAccess("annual reports", {
  names: ["save_report_answer", "submit_annual_report", "reopen_annual_report", "save_report_year"],
  allowed: {
    as: "submitter",
    call: "submit_annual_report",
    args: (w) => ({ p_org: w.home.id, p_year: year }),
    check: async (_, w) => {
      const report = await w.f.db.orm.portal.AnnualReport.where((row) => row.organizationId.eq(w.home.id)).first();
      assert.equal(report.locked, true);
      assert.equal(report.submittedById, w.submitter.id);
    },
  },
  refused: { as: "enterer", call: "submit_annual_report", args: (w) => ({ p_org: w.other.id, p_year: year }) },
});

test("annual reports: only an administrator sets the report year's dates", async () => {
  const w = access.world();
  const args = { p_year: year, p_opens_at: `${year}-01-15T00:00:00Z`, p_deadline_at: `${year}-03-01T00:00:00Z` };
  assert.ok(await call(w.admin.id, "save_report_year", args));
  await assert.rejects(call(w.enterer.id, "save_report_year", args), notAllowed);
  await assert.rejects(call(w.admin.id, "save_report_year", { ...args, p_deadline_at: `${year}-01-01T00:00:00Z` }), (error) => error.message === "dates_order");
});
