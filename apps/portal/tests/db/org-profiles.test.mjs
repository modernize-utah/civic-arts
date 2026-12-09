import assert from "node:assert/strict";
import test from "node:test";
import { procedureNames } from "../../../../packages/portal-data/src/procedures.ts";

test("org-profiles procedures are on the shared schema", () => {
  const registered = new Set(procedureNames());
  for (const name of ["save_org_profile","org_profile_access","add_org_document","remove_org_document"]) assert.equal(registered.has(name), true, name);
});
