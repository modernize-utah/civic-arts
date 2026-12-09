import assert from "node:assert/strict";
import test from "node:test";
import { procedureNames } from "../../../../packages/portal-data/src/procedures.ts";

test("monthly-checkins procedures are on the shared schema", () => {
  const registered = new Set(procedureNames());
  for (const name of ["save_checkin_answer","submit_checkin","reopen_checkin","add_checkin_photo"]) assert.equal(registered.has(name), true, name);
});
