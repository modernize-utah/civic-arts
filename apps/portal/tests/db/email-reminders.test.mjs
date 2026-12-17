// Email reminders (reminders.ts): administrators manage reminder settings and the key the reminder run uses.
import assert from "node:assert/strict";
import { describeAccess } from "./support/access.mjs";

describeAccess("email reminders", {
  names: ["save_reminder_settings", "admin_reminder", "finish_reminder", "new_reminder_run_key"],
  allowed: {
    as: "admin",
    call: "new_reminder_run_key",
    check: (key) => assert.ok(typeof key === "string" && key.length >= 24),
  },
  refused: { as: "enterer", call: "new_reminder_run_key" },
});
