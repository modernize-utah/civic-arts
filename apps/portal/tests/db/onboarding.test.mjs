import assert from "node:assert/strict";
import test from "node:test";
import { procedureNames } from "../../../../packages/portal-data/src/procedures.ts";

test("onboarding procedures are on the shared schema", () => {
  const registered = new Set(procedureNames());
  for (const name of ["save_onboarding_group","assign_onboarding_group","mark_onboarding_done","undo_onboarding"]) assert.equal(registered.has(name), true, name);
});
