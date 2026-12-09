import assert from "node:assert/strict";
import test from "node:test";
import { procedureNames } from "../../../../packages/portal-data/src/procedures.ts";

test("email-reminders procedures are on the shared schema", () => {
  const registered = new Set(procedureNames());
  for (const name of ["save_reminder_settings","admin_reminder","finish_reminder","new_reminder_run_key"]) assert.equal(registered.has(name), true, name);
});
