// Report numbers and the combined summary (reports.ts, aggregates.ts): an organization's numbers are visible to
// people who may enter or submit its reports, and to nobody in another organization.
import assert from "node:assert/strict";
import { test } from "node:test";
import { call, describeAccess, notAllowed } from "./support/access.mjs";

const year = new Date().getFullYear() - 1;

const access = describeAccess("annual summary", {
  names: ["combined_summary", "report_numbers", "my_annual_orgs"],
  allowed: {
    as: "submitter",
    call: "report_numbers",
    args: (w) => ({ p_org: w.home.id, p_year: year }),
    check: (numbers) => assert.equal(numbers.events, 0),
  },
  refused: { as: "enterer", call: "report_numbers", args: (w) => ({ p_org: w.other.id, p_year: year }) },
});

test("annual summary: the combined summary needs administrator rights or summary.combined", async () => {
  const w = access.world();
  const period = await w.f.period(w.tenant);
  await call(w.admin.id, "combined_summary", { p_year: period.id });
  await assert.rejects(call(w.submitter.id, "combined_summary", { p_year: period.id }), notAllowed);
});

test("annual summary: a reporting period from another tenant is not summarized", async () => {
  const w = access.world();
  const period = await w.f.period(w.tenant);
  await assert.rejects(call(w.outsider.id, "combined_summary", { p_year: period.id }), (error) => error.message === "summary_calendar_year");
});

test("annual summary: my_annual_orgs lists only the organizations a person reports for", async () => {
  const w = access.world();
  const ids = (await call(w.submitter.id, "my_annual_orgs")).map((row) => row.id);
  assert.ok(ids.includes(w.home.id));
  assert.ok(!ids.includes(w.other.id));
});
