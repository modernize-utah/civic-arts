import assert from "node:assert/strict";
import test from "node:test";
import { procedureNames } from "../../../../packages/portal-data/src/procedures.ts";

test("events-rehearsals procedures are on the shared schema", () => {
  const registered = new Set(procedureNames());
  for (const name of ["add_program_item","set_program_item_cancelled","remove_program_item"]) assert.equal(registered.has(name), true, name);
});
