import assert from "node:assert/strict";
import test from "node:test";
import { procedureNames } from "../../../../packages/portal-data/src/procedures.ts";

test("fishbone procedures are on the shared schema", () => {
  const registered = new Set(procedureNames());
  for (const name of ["fishbone_new_board"]) assert.equal(registered.has(name), true, name);
});
