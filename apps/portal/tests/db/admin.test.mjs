// Directory procedures (packages/portal-data/src/directory/rpcs.ts): only a tenant administrator registers people,
// edits roles and assigns memberships, and only inside their own tenant.
import assert from "node:assert/strict";
import { test } from "node:test";
import { call, describeAccess, notAllowed } from "./support/access.mjs";

const access = describeAccess("directory", {
  names: ["my_access", "register_person", "save_role", "bulk_assign"],
  allowed: {
    as: "admin",
    call: "save_role",
    args: () => ({ p_name: "Ushers", p_scope: "ao", p_permissions: ["reports.enter"], p_active: true }),
    check: async (roleId, w) => {
      const role = await w.f.db.orm.platform.Role.where((row) => row.id.eq(roleId)).first();
      assert.equal(role.tenantId, w.tenant.id);
      const grants = await w.f.db.orm.platform.RolePermission.where((row) => row.roleId.eq(roleId)).all();
      assert.deepEqual(grants.map((grant) => grant.permissionKey), ["reports.enter"]);
    },
  },
  refused: {
    as: "enterer",
    call: "bulk_assign",
    args: (w) => ({ p_people: [w.enterer.id], p_organization: w.home.id, p_role: w.roles.submitRole.id }),
  },
});

test("directory: another tenant's administrator cannot edit this tenant's roles", async () => {
  const w = access.world();
  await assert.rejects(
    call(w.outsider.id, "save_role", { p_role: w.roles.enterRole.id, p_name: "Taken", p_scope: "ao", p_permissions: ["system.admin"], p_active: true }),
    notAllowed,
  );
  const grants = await w.f.db.orm.platform.RolePermission.where((row) => row.roleId.eq(w.roles.enterRole.id)).all();
  assert.deepEqual(grants.map((grant) => grant.permissionKey).sort(), ["calendar.propose", "reports.enter"]);
});

test("directory: an administrator cannot assign people into another tenant's organization", async () => {
  const w = access.world();
  const result = await call(w.outsider.id, "bulk_assign", { p_people: [w.outsider.id], p_organization: w.home.id, p_role: w.roles.enterRole.id });
  assert.deepEqual(result.added, []);
});

test("directory: my_access reports administrator rights", async () => {
  const w = access.world();
  assert.equal((await call(w.admin.id, "my_access")).is_admin, true);
  assert.equal((await call(w.enterer.id, "my_access")).is_admin, false);
});
