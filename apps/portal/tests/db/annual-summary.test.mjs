import assert from "node:assert/strict";
import test from "node:test";
import { procedureNames } from "../../../../packages/portal-data/src/procedures.ts";

test("annual-summary procedures are on the shared schema", () => {
  const registered = new Set(procedureNames());
  for (const name of ["combined_summary","report_numbers","my_annual_orgs"]) assert.equal(registered.has(name), true, name);
});
