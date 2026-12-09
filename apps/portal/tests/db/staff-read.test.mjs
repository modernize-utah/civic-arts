import assert from "node:assert/strict";
import test from "node:test";
import { procedureNames } from "../../../../packages/portal-data/src/procedures.ts";

test("staff-read procedures are on the shared schema", () => {
  const registered = new Set(procedureNames());
  for (const name of ["staff_review_list","my_report_orgs"]) assert.equal(registered.has(name), true, name);
});
