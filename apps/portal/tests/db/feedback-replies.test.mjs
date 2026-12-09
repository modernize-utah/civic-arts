import assert from "node:assert/strict";
import test from "node:test";
import { procedureNames } from "../../../../packages/portal-data/src/procedures.ts";

test("feedback-replies procedures are on the shared schema", () => {
  const registered = new Set(procedureNames());
  for (const name of ["set_feedback_status"]) assert.equal(registered.has(name), true, name);
});
