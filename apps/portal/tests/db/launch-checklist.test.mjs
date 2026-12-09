import assert from "node:assert/strict";
import test from "node:test";
import { procedureNames } from "../../../../packages/portal-data/src/procedures.ts";

test("launch-checklist procedures are on the shared schema", () => {
  const registered = new Set(procedureNames());
  for (const name of ["launch_facts","tick_launch_step","untick_launch_step"]) assert.equal(registered.has(name), true, name);
});
