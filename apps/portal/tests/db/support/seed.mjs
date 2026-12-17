// The rows every DB test assumes exist: the default theme, the civic-check tenant, the system ADMIN role and the
// permission keys the code checks. Safe to run again; it only adds what is missing.
import { getDb } from "../../../../../packages/db/src/index.ts";

export const PERMISSIONS = {
  "reports.enter": "Enter report values",
  "reports.submit": "Submit reports",
  "finance.read": "Read finance pages",
  "calendar.propose": "Propose calendar events for an AO",
  "summary.combined": "Read the combined summary",
  "volunteers.names": "See volunteer names",
  "invite.code": "Send invite codes",
  "reset.code": "Send reset codes",
  "system.admin": "Administer the platform",
};

const THEME = {
  name: "Default",
  primary: "#202848",
  primaryForeground: "#FFFFFF",
  highlight: "#E8A030",
  accent: "#E85838",
  success: "#2F6E63",
  surface: "#FFFFFF",
  surfaceForeground: "#202848",
  foreground: "#202848",
  headingFont: "HelveticaNeue",
  bodyFont: "AvenirNext",
  categoricalPalette: "default",
  sequentialPalette: "default",
  divergingPalette: "default",
  chartColor: "#202848",
};

export async function seed(db = getDb()) {
  for (const [key, description] of Object.entries(PERMISSIONS)) {
    if (!(await db.orm.platform.Permission.where((row) => row.key.eq(key)).first())) {
      await db.orm.platform.Permission.create({ key, description });
    }
  }
  let theme = await db.orm.platform.Theme.where((row) => row.name.eq(THEME.name)).first();
  theme ??= await db.orm.platform.Theme.create(THEME);
  let tenant = await db.orm.platform.Tenant.where((row) => row.slug.eq("civic-check")).first();
  tenant ??= await db.orm.platform.Tenant.create({ name: "Civic Check", slug: "civic-check", themeId: theme.id });
  let admin = await db.orm.platform.Role.where((row) => row.code.eq("ADMIN")).first();
  admin ??= await db.orm.platform.Role.create({ code: "ADMIN", name: "Admin", isSystem: true, scope: "tenant" });
  return { theme, tenant, admin };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { tenant } = await seed();
  console.log(`seeded tenant ${tenant.slug}`);
  process.exit(0);
}
