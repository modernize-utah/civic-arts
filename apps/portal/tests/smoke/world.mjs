// Builds the people and tenants the smoke tests sign in as, or removes them again.
//   node --import tsx tests/smoke/world.mjs setup     writes tests/smoke/.world.json
//   node --import tsx tests/smoke/world.mjs teardown  deletes everything listed in it
import { randomUUID } from "node:crypto";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { factories } from "../db/support/factories.mjs";
import { purge } from "../db/support/purge.mjs";
import { world } from "../db/support/access.mjs";

const file = new URL("./.world.json", import.meta.url);
const person = (user) => ({ id: user.id, name: user.name, email: user.email });

async function setup() {
  const f = factories();
  const w = await world(f);
  const db = f.db;

  // Two tenants with their own colors, and one person who belongs to both.
  const brandTenant = async (primary) => {
    const tenant = await f.tenant();
    const theme = await db.orm.platform.Theme.create({
      id: randomUUID(),
      name: `Smoke ${primary}`,
      primary,
      primaryForeground: "#FFFFFF",
      highlight: "#E8A030",
      accent: "#E85838",
      success: "#2F6E63",
      surface: "#FFFFFF",
      surfaceForeground: "#202848",
      foreground: "#202848",
      chartColor: primary,
      headingFont: "HelveticaNeue",
      bodyFont: "AvenirNext",
      categoricalPalette: "default",
      sequentialPalette: "default",
      divergingPalette: "default",
    });
    await db.orm.platform.Tenant.where((t) => t.id.eq(tenant.id)).update({ themeId: theme.id });
    const adminRole = await f.role(tenant, { code: "ADMIN", name: "Admin", scope: "tenant" });
    const organization = await f.organization(tenant);
    const orgRole = await f.role(tenant, { permissions: ["reports.enter"] });
    return { tenant, theme, adminRole, organization, orgRole, primary };
  };
  const first = await brandTenant("#7A1F5C");
  const second = await brandTenant("#1F5C7A");
  const both = await f.user({ name: "Brand Person" });
  for (const side of [first, second]) {
    await f.tenantMembership(both, side.tenant, side.adminRole);
    await f.membership(both, side.organization, side.orgRole);
  }

  const brand = (side) => ({ id: side.tenant.id, name: side.tenant.name, primary: side.primary, themeId: side.theme.id });
  const data = {
    tenantIds: [w.tenant.id, first.tenant.id, second.tenant.id],
    userIds: [w.admin, w.enterer, w.submitter, w.member, w.outsider, both].map((user) => user.id),
    themeIds: [first.theme.id, second.theme.id],
    home: { id: w.home.id, name: w.home.name },
    other: { id: w.other.id, name: w.other.name },
    admin: person(w.admin),
    submitter: person(w.submitter),
    both: person(both),
    first: brand(first),
    second: brand(second),
  };
  // The outsider's tenant is created inside world(); remove it with the rest.
  const away = await db.orm.platform.TenantMembership.where((m) => m.userId.eq(w.outsider.id)).first();
  if (away) data.tenantIds.push(away.tenantId);
  writeFileSync(file, JSON.stringify(data, null, 2));
}

async function teardown() {
  let data;
  try {
    data = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return;
  }
  await purge("auth", "user", data.userIds);
  await purge("platform", "tenant", data.tenantIds);
  await purge("platform", "theme", data.themeIds);
  rmSync(file, { force: true });
}

const command = process.argv[2];
if (command === "setup") await setup();
else if (command === "teardown") await teardown();
else throw new Error("Usage: world.mjs setup|teardown");
process.exit(0);
