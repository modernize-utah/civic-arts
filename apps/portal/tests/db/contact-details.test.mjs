// Contact details and history (directory): people edit their own details; administrators edit anyone in the tenant.
import assert from "node:assert/strict";
import { test } from "node:test";
import { call, describeAccess, notAllowed } from "./support/access.mjs";

const access = describeAccess("contact details", {
  names: ["set_contact_details", "person_history"],
  allowed: {
    as: "member",
    call: "set_contact_details",
    args: (w) => ({ p_person: w.member.id, p_phone: "555-0100" }),
    check: async (personId, w) => {
      assert.equal(personId, w.member.id);
      const profile = await w.f.db.orm.platform.UserProfile.where((row) => row.userId.eq(w.member.id)).first();
      assert.equal(profile.phone, "555-0100");
    },
  },
  refused: { as: "member", call: "set_contact_details", args: (w) => ({ p_person: w.enterer.id, p_phone: "555-0199" }) },
});

test("contact details: an administrator edits someone in the tenant, but not someone in another tenant", async () => {
  const w = access.world();
  assert.equal(await call(w.admin.id, "set_contact_details", { p_person: w.enterer.id, p_phone: "555-0111" }), w.enterer.id);
  await assert.rejects(call(w.outsider.id, "set_contact_details", { p_person: w.enterer.id, p_phone: "555-0122" }), notAllowed);
});

test("contact details: only an administrator reads a person's history", async () => {
  const w = access.world();
  const history = await call(w.admin.id, "person_history", { pid: w.member.id });
  assert.ok(history.some((event) => event.table_name === "person_contact_details"));
  await assert.rejects(call(w.member.id, "person_history", { pid: w.member.id }), notAllowed);
});
