import assert from "node:assert/strict";
import test from "node:test";
import { procedureNames } from "../../../../packages/portal-data/src/procedures.ts";

test("annual-reports procedures are on the shared schema", () => {
  const registered = new Set(procedureNames());
  for (const name of ["save_report_answer","submit_annual_report","reopen_annual_report","save_report_year"]) assert.equal(registered.has(name), true, name);
});
