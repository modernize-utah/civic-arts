// Organization profiles and documents (catalog.ts): people who may enter an organization's reports edit its
// profile; everyone in the tenant may read it.
import assert from "node:assert/strict";
import { test } from "node:test";
import { call, describeAccess } from "./support/access.mjs";

const channels = (organization) => ({ p_org: organization.id, p_field: "channels", p_channels: ["newsletter"], p_expected: 0 });

const access = describeAccess("organization profiles", {
  names: ["save_org_profile", "org_profile_access", "add_org_document", "remove_org_document"],
  allowed: {
    as: "enterer",
    call: "save_org_profile",
    args: (w) => channels(w.home),
    check: (saved) => assert.deepEqual([saved.version, saved.channels], [1, ["newsletter"]]),
  },
  refused: { as: "enterer", call: "save_org_profile", args: (w) => channels(w.other) },
});

test("organization profiles: anyone in the tenant reads access, but only administrators may edit there", async () => {
  const w = access.world();
  const member = await call(w.member.id, "org_profile_access", { p_org: w.home.id });
  const admin = await call(w.admin.id, "org_profile_access", { p_org: w.home.id });
  const enterer = await call(w.enterer.id, "org_profile_access", { p_org: w.home.id });
  assert.equal(member.can_open, true);
  assert.equal(member.can_edit, false);
  assert.equal(admin.can_open, true);
  assert.equal(admin.can_edit, true);
  assert.equal(enterer.can_edit, true);
});
