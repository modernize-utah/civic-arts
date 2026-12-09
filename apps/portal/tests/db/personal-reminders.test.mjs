import assert from "node:assert/strict";
import test from "node:test";
import { procedureNames } from "../../../../packages/portal-data/src/procedures.ts";

test("personal-reminders procedures are on the shared schema", () => {
  const registered = new Set(procedureNames());
  for (const name of ["add_personal_reminder","change_personal_reminder","remove_personal_reminder","my_personal_reminders"]) assert.equal(registered.has(name), true, name);
});
