// Personal reminders (reminders.ts): a reminder belongs to the person who made it; nobody else may change it.
import assert from "node:assert/strict";
import { call, describeAccess } from "./support/access.mjs";

describeAccess("personal reminders", {
  names: ["add_personal_reminder", "change_personal_reminder", "remove_personal_reminder", "my_personal_reminders"],
  allowed: {
    as: "member",
    call: "add_personal_reminder",
    args: () => ({ p_kind: "note", p_frequency: "monthly", p_note: "Send the newsletter" }),
    check: async (id, w) => assert.ok((await call(w.member.id, "my_personal_reminders")).some((row) => row.id === id)),
  },
  refused: { as: "enterer", call: "change_personal_reminder", args: (w) => ({ p_id: w.result, p_note: "Not yours" }), error: "not_found" },
});
