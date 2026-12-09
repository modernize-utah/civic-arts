import assert from "node:assert/strict";
import test from "node:test";
import { procedureNames } from "../../../../packages/portal-data/src/procedures.ts";

test("enrollment-counts procedures are on the shared schema", () => {
  const registered = new Set(procedureNames());
  for (const name of ["save_enrollment_count","replace_enrollment_counts"]) assert.equal(registered.has(name), true, name);
});
