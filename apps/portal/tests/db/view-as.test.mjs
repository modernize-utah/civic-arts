import assert from "node:assert/strict";
import test from "node:test";
import { procedureNames } from "../../../../packages/portal-data/src/procedures.ts";

test("view-as procedures are on the shared schema", () => {
  const registered = new Set(procedureNames());
  for (const name of ["start_view_as_role","start_view_as_person","stop_view_as"]) assert.equal(registered.has(name), true, name);
});
