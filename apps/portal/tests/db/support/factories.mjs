// Test data builders. cleanup() removes every tenant and user they made, together with everything that references
// them, so tests can share one database without seeing each other's rows. Names carry a random suffix to stay unique.
import { randomUUID } from "node:crypto";
import { getDb } from "../../../../../packages/db/src/index.ts";
import { slugifyOrganizationName } from "../../../../../packages/db/src/org-slug.ts";
import { slugifyPeriodName } from "../../../../../packages/db/src/period-slug.ts";
import { startViewAs } from "../../../../../packages/portal-data/src/view-as.ts";
import { purge } from "./purge.mjs";
import { seed } from "./seed.mjs";

const isoDay = (offsetDays = 0) => new Date(Date.now() + offsetDays * 86_400_000).toISOString().slice(0, 10);

export function factories(db = getDb()) {
  const tenants = [];
  const users = [];
  const suffix = () => randomUUID().slice(0, 8);

  return {
    db,
    isoDay,

    async tenant({ name = `Tenant ${suffix()}` } = {}) {
      const { theme } = await seed(db);
      const tenant = await db.orm.platform.Tenant.create({ name, slug: `t-${suffix()}`, themeId: theme.id });
      tenants.push(tenant.id);
      return tenant;
    },

    organization(tenant, { kind = "ao", name = `Org ${suffix()}`, active = true } = {}) {
      return db.orm.platform.Organization.create({
        tenantId: tenant.id,
        name,
        shortName: name.slice(0, 12),
        slug: `${slugifyOrganizationName(name)}-${suffix()}`,
        kind,
        active,
      });
    },

    /** A reporting period for the whole tenant, or for one organization. Defaults to last calendar year. */
    period(tenant, { kind = "calendar_year", organization = null, year = new Date().getFullYear() - 1 } = {}) {
      return db.orm.platform.ReportingPeriod.create({
        tenantId: tenant.id,
        organizationId: organization?.id ?? null,
        kind,
        name: `${kind} ${year} ${suffix()}`,
        slug: `${slugifyPeriodName(`${kind} ${year}`)}-${suffix()}`,
        startsOn: `${year}-01-01`,
        endsOn: `${year}-12-31`,
      });
    },

    async role(tenant, { code = `role-${suffix()}`, name = code, scope = "organization", permissions = [] } = {}) {
      const role = await db.orm.platform.Role.create({ tenantId: tenant.id, code, name, scope });
      for (const permissionKey of permissions) {
        await db.orm.platform.RolePermission.create({ roleId: role.id, permissionKey, allowed: true });
      }
      return role;
    },

    async user({ name = `Person ${suffix()}`, superAdmin = false } = {}) {
      const user = await db.orm.auth.User.create({ name, email: `${suffix()}@example.test`, isSuperAdmin: superAdmin });
      users.push(user.id);
      const [firstName, ...rest] = name.split(" ");
      await db.orm.platform.UserProfile.create({ userId: user.id, firstName, lastName: rest.join(" ") || firstName, displayName: name });
      return user;
    },

    tenantMembership(user, tenant, role) {
      return db.orm.platform.TenantMembership.create({ userId: user.id, tenantId: tenant.id, roleId: role.id });
    },

    /** An organization membership. Pass `endsOn` or `suspendedAt` for an expired or suspended one. */
    membership(user, organization, role, { startsOn = isoDay(-30), endsOn = null, suspendedAt = null } = {}) {
      return db.orm.platform.OrganizationMembership.create({
        tenantId: organization.tenantId,
        userId: user.id,
        organizationId: organization.id,
        roleId: role.id,
        startsOn,
        endsOn,
        suspendedAt,
      });
    },

    /** Starts a view-as session for an admin, read-only unless `writable` (development only in the app). */
    async viewAsRole(admin, role, organization, { writable = false } = {}) {
      const before = process.env.APP_ENV;
      process.env.APP_ENV = writable ? "development" : "production";
      try {
        await startViewAs(admin.id, { p_role: role.id, p_org: organization.id }, "role");
      } finally {
        if (before === undefined) delete process.env.APP_ENV;
        else process.env.APP_ENV = before;
      }
    },

    async cleanup() {
      await purge("auth", "user", users.splice(0));
      await purge("platform", "tenant", tenants.splice(0));
    },
  };
}
