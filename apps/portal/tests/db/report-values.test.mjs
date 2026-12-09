import assert from "node:assert/strict";
import test from "node:test";
import { procedureNames } from "../../../../packages/portal-data/src/procedures.ts";

test("report-values procedures are on the shared schema", () => {
  const registered = new Set(procedureNames());
  for (const name of ["save_report_value","submit_report","reopen_report"]) assert.equal(registered.has(name), true, name);
});
