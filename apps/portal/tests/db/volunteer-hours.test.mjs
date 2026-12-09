import assert from "node:assert/strict";
import test from "node:test";
import { procedureNames } from "../../../../packages/portal-data/src/procedures.ts";

test("volunteer-hours procedures are on the shared schema", () => {
  const registered = new Set(procedureNames());
  for (const name of ["import_volunteer_hours","volunteer_totals"]) assert.equal(registered.has(name), true, name);
});
