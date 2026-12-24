// Ingest the CASWJ tenant JSON and create the tenant plus its catalogs.
// Named workbook people and hours live only in the gitignored caswj-tenant.json.
import { randomBytes, randomUUID, createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import pg from "pg";

const here = dirname(fileURLToPath(import.meta.url));
const TENANT_ID = "c5a10000-ca5a-4000-8000-000000000001";
const THEME_ID = "c5a10000-ca5a-4000-8000-000000000002";
const DEFAULT_THEME_ID = "44444444-4444-4444-8444-444444444441";
const LOCK_KEY = 84215045;

const args = new Set(process.argv.slice(2));
const ifMissing = args.has("--if-missing") || args.has("--production-once");

function uuidFrom(key) {
  const hex = createHash("sha1").update(`caswj-seed:${key}`).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

function palette(value) {
  return Array.isArray(value) ? JSON.stringify(value) : value;
}

function now() {
  return new Date().toISOString();
}

function slugify(name) {
  const slug = String(name)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return slug || "organization";
}

function isProduction() {
  return process.env.APP_ENV === "production" || process.env.VERCEL_ENV === "production";
}

function seedPath() {
  if (process.env.CASWJ_SEED_PATH) return resolve(process.env.CASWJ_SEED_PATH);
  const named = resolve(here, "caswj-tenant.json");
  const catalog = resolve(here, "caswj-tenant.catalog.json");
  if (isProduction() && process.env.SEED_ALLOW_REAL_NAMES !== "1") return catalog;
  if (existsSync(named)) return named;
  return catalog;
}

async function hashPassword(password) {
  const cryptoPath = resolve(here, "../../../apps/auth/node_modules/better-auth/dist/crypto/index.mjs");
  const { hashPassword: hash } = await import(pathToFileURL(cryptoPath).href);
  return hash(password);
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL is required.");

  const path = seedPath();
  if (!existsSync(path)) throw new Error(`Seed file not found: ${path}`);
  const payload = JSON.parse(readFileSync(path, "utf8"));
  const namedHours = (payload.timetrack?.timeEntries ?? []).length > 0;
  if (namedHours && isProduction() && process.env.SEED_ALLOW_REAL_NAMES !== "1") {
    throw new Error("Named CASWJ workbook rows are local-only unless SEED_ALLOW_REAL_NAMES=1.");
  }

  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    await client.query("select pg_advisory_lock($1)", [LOCK_KEY]);
    const existing = await client.query("select id from platform.tenant where id = $1", [TENANT_ID]);
    if (existing.rowCount) {
      console.log(`CASWJ tenant ${TENANT_ID} is already seeded.`);
      await promoteSeedSuperAdmins(client, payload);
      if (ifMissing) return;
      throw new Error(`CASWJ tenant ${TENANT_ID} already exists.`);
    }

    await client.query("begin");
    await replaceEmptySlugShell(client);
    await seedAll(client, payload);
    await client.query("commit");
    console.log(
      JSON.stringify({
        seeded: true,
        tenantId: TENANT_ID,
        source: path,
        namedHours,
        organizations: payload.platform.organizations.length,
        people: (payload.timetrack.people ?? []).length,
        timeEntries: (payload.timetrack.timeEntries ?? []).length,
      }),
    );
  } catch (error) {
    try {
      await client.query("rollback");
    } catch {
      // The connection may already be closed.
    }
    throw error;
  } finally {
    try {
      await client.query("select pg_advisory_unlock($1)", [LOCK_KEY]);
    } catch {
      // Ignore unlock failures after a dropped connection.
    }
    await client.end();
  }
}

async function replaceEmptySlugShell(client) {
  const shell = await client.query("select id, \"themeId\" from platform.tenant where slug = $1", ["caswj"]);
  if (!shell.rowCount) return;
  const tenantId = shell.rows[0].id;
  const counts = await client.query(
    `select
      (select count(*) from platform.organization where "tenantId" = $1) as orgs,
      (select count(*) from portal.metric where "tenantId" = $1) as metrics,
      (select count(*) from timetrack.project where "tenantId" = $1) as projects,
      (select count(*) from timetrack.user_time_entry where "tenantId" = $1) as entries`,
    [tenantId],
  );
  const row = counts.rows[0];
  if (Number(row.orgs) || Number(row.metrics) || Number(row.projects) || Number(row.entries)) {
    throw new Error(`Tenant slug caswj already exists as ${tenantId} and is not an empty shell.`);
  }
  await client.query(`delete from timetrack.user_time_entry where "tenantId" = $1`, [tenantId]);
  await client.query("delete from platform.tenant where id = $1", [tenantId]);
  await client.query("delete from platform.theme where id = $1 and \"tenantId\" is null", [shell.rows[0].themeId]);
  console.log(`Removed empty CASWJ shell ${tenantId}.`);
}

async function seedAll(client, payload) {
  const stamp = now();
  const idMap = new Map();
  const roleIds = new Map();

  await ensureDefaultTheme(client, payload.platform.defaultTheme, stamp);
  await insertTheme(client, payload.platform.theme, stamp);
  await insertTenant(client, payload.platform, stamp);
  await client.query(`update platform.theme set "tenantId" = $1 where id = $2`, [TENANT_ID, payload.platform.theme.id]);

  for (const permission of payload.platform.permissions) {
    await client.query(
      `insert into platform.permission (key, description) values ($1, $2)
       on conflict (key) do nothing`,
      [permission.key, permission.description],
    );
  }

  for (const role of payload.platform.roles) {
    const existing = await client.query(
      role.tenantScoped
        ? `select id from platform.role where "tenantId" = $1 and code = $2`
        : `select id from platform.role where "tenantId" is null and code = $1`,
      role.tenantScoped ? [TENANT_ID, role.code] : [role.code],
    );
    if (existing.rowCount) {
      roleIds.set(role.id, existing.rows[0].id);
      await client.query(
        `update platform.role set name=$2, description=$3, scope=$4, "isSystem"=$5, active=$6, level=$7, "updatedAt"=$8 where id=$1`,
        [existing.rows[0].id, role.name, role.description, role.scope, role.isSystem, role.active, role.level, stamp],
      );
      continue;
    }
    await client.query(
      `insert into platform.role
        (id, code, name, description, scope, "isSystem", active, level, "tenantId", "createdAt", "updatedAt")
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$10)`,
      [
        role.id,
        role.code,
        role.name,
        role.description,
        role.scope,
        role.isSystem,
        role.active,
        role.level,
        role.tenantScoped ? TENANT_ID : null,
        stamp,
      ],
    );
    roleIds.set(role.id, role.id);
  }

  for (const row of payload.platform.rolePermissions) {
    await client.query(
      `insert into platform.role_permission ("roleId", "permissionKey", allowed)
       values ($1,$2,$3)
       on conflict do nothing`,
      [roleIds.get(row.roleId) ?? row.roleId, row.permissionKey, row.allowed],
    );
  }

  for (const org of payload.platform.organizations) {
    await client.query(
      `insert into platform.organization (id, "tenantId", name, "shortName", slug, kind, active, "createdAt")
       values ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [org.id, TENANT_ID, org.name, org.shortName, org.slug || slugify(org.name), org.kind, org.active, stamp],
    );
  }

  const users = [...payload.platform.users, ...(payload.timetrack.people ?? [])];
  for (const user of users) {
    const actualId = await upsertUser(client, user, stamp);
    idMap.set(user.id, actualId);
    await upsertProfile(client, actualId, user.profile, stamp);
    await ensureAccount(client, actualId, user, stamp);
  }

  for (const row of payload.platform.allowedEmails) {
    await client.query(
      `insert into platform.allowed_email (id, email, "tenantId", "userId", "registeredAt")
       values ($1,$2,$3,$4,$5)
       on conflict ("tenantId", email) do nothing`,
      [randomUUID(), row.email, TENANT_ID, mapped(idMap, row.userId), stamp],
    );
  }

  const memberships = [...payload.platform.tenantMemberships, ...(payload.timetrack.tenantMemberships ?? [])];
  for (const row of memberships) {
    await client.query(
      `insert into platform.tenant_membership
        (id, "userId", "tenantId", "roleId", "rateType", "isActive", "joinedAt")
       values ($1,$2,$3,$4,$5,$6,$7)`,
      [randomUUID(), mapped(idMap, row.userId), TENANT_ID, roleIds.get(row.roleId) ?? row.roleId, row.rateType, row.isActive, stamp],
    );
  }

  const orgMemberships = [...payload.platform.organizationMemberships, ...(payload.timetrack.organizationMemberships ?? [])];
  for (const row of orgMemberships) {
    await client.query(
      `insert into platform.organization_membership
        (id, "tenantId", "userId", "organizationId", "roleId", "startsOn", "endsOn", "createdAt", "joinedAt", "updatedAt")
       values ($1,$2,$3,$4,$5,$6,$7,$8,$8,$8)`,
      [
        randomUUID(),
        TENANT_ID,
        mapped(idMap, row.userId),
        row.organizationId,
        roleIds.get(row.roleId) ?? row.roleId,
        row.startsOn,
        row.endsOn,
        stamp,
      ],
    );
  }

  const takenPeriodSlugs = new Set();
  for (const row of payload.platform.reportingPeriods) {
    const base = slugify(row.name) === "organization" ? "period" : slugify(row.name);
    let slug = base === "items" ? "items-2" : base;
    for (let n = 2; takenPeriodSlugs.has(slug); n += 1) slug = `${base}-${n}`;
    takenPeriodSlugs.add(slug);
    await client.query(
      `insert into platform.reporting_period
        (id, "tenantId", "organizationId", kind, name, slug, "startsOn", "endsOn", "createdAt", "updatedAt")
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$9)`,
      [randomUUID(), TENANT_ID, row.organizationId, row.kind, row.name, slug, row.startsOn, row.endsOn, stamp],
    );
  }

  for (const row of payload.platform.serviceScopes) {
    await client.query(
      `insert into platform.service_scope (key, description, kind) values ($1,$2,$3)
       on conflict (key) do nothing`,
      [row.key, row.description, row.kind],
    );
  }

  for (const row of payload.portal.positions) {
    await client.query(
      `insert into portal.position
        (id, "tenantId", name, "seesOnboarding", "boardSeat", active, "createdAt", "updatedAt")
       values ($1,$2,$3,$4,$5,$6,$7,$7)`,
      [row.id, TENANT_ID, row.name, row.seesOnboarding, row.boardSeat, row.active, stamp],
    );
  }
  for (const row of payload.portal.financePositions) {
    await client.query(`insert into portal.finance_position ("positionId") values ($1) on conflict do nothing`, [row.positionId]);
  }
  for (const row of payload.portal.onboardingItems) {
    await client.query(
      `insert into portal.onboarding_item
        (id, "tenantId", name, "everyYear", automatic, active, "createdAt", "updatedAt")
       values ($1,$2,$3,$4,$5,$6,$7,$7)`,
      [row.id, TENANT_ID, row.name, row.everyYear, row.automatic, row.active, stamp],
    );
  }
  for (const row of payload.portal.onboardingGroups) {
    await client.query(
      `insert into portal.onboarding_group
        (id, "tenantId", name, "chairVisible", active, "createdAt", "updatedAt")
       values ($1,$2,$3,$4,$5,$6,$6)`,
      [row.id, TENANT_ID, row.name, row.chairVisible, row.active, stamp],
    );
  }
  for (const row of payload.portal.onboardingGroupItems) {
    await client.query(
      `insert into portal.onboarding_group_item (id, "groupId", "itemId", position)
       values ($1,$2,$3,$4)`,
      [randomUUID(), row.groupId, row.itemId, row.position],
    );
  }

  const metricIds = new Map();
  for (const row of payload.portal.metrics) {
    const id = uuidFrom(`metric:${row.key}`);
    metricIds.set(row.key, id);
    await client.query(
      `insert into portal.metric
        (id, "tenantId", name, area, "reportedBy", source, frequency, status, entry, "currentVersion", "createdAt", "updatedAt")
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$11)`,
      [id, TENANT_ID, row.name, row.area, row.reportedBy, row.source, row.frequency, row.status, row.entry, row.currentVersion, stamp],
    );
  }
  for (const row of payload.portal.metricVersions) {
    await client.query(
      `insert into portal.metric_version
        (id, "metricId", version, definition, unit, calculated, formula, "periodType")
       values ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [uuidFrom(`metric-version:${row.metricKey}:${row.version}`), metricIds.get(row.metricKey), row.version, row.definition, row.unit, row.calculated, row.formula, row.periodType],
    );
  }
  for (const row of payload.portal.enrollmentMetrics) {
    await client.query(
      `insert into portal.enrollment_metric (role, "metricId") values ($1,$2) on conflict do nothing`,
      [row.role, metricIds.get(row.metricKey)],
    );
  }
  for (const row of payload.portal.itemMetrics) {
    await client.query(
      `insert into portal.item_metric (role, "metricId") values ($1,$2) on conflict do nothing`,
      [row.role, metricIds.get(row.metricKey)],
    );
  }
  for (const row of payload.portal.totalMetrics) {
    await client.query(
      `insert into portal.total_metric (role, "metricId") values ($1,$2) on conflict do nothing`,
      [row.role, metricIds.get(row.metricKey)],
    );
  }

  for (const row of payload.portal.budgetLines) {
    const existing = await client.query(`select id from portal.budget_line where name = $1 and category = $2`, [row.name, row.category]);
    if (existing.rowCount) continue;
    await client.query(
      `insert into portal.budget_line (id, category, "groupName", name, "matchNames", "isOther", sort, active)
       values ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [uuidFrom(`budget:${row.category}:${row.name}`), row.category, row.groupName, row.name, row.matchNames, row.isOther, row.sort, row.active],
    );
  }
  for (const row of payload.portal.volunteerTaskCategories) {
    await client.query(
      `insert into portal.volunteer_task_category (id, name, sort, active) values ($1,$2,$3,$4)
       on conflict (name) do nothing`,
      [uuidFrom(`portal-category:${row.name}`), row.name, row.sort, row.active],
    );
  }

  const yearIds = new Map();
  for (const row of payload.portal.reportYears) {
    const id = uuidFrom(`report-year:${row.year}`);
    yearIds.set(row.year, id);
    await client.query(
      `insert into portal.report_year
        (id, "tenantId", year, "opensAt", "deadlineAt", "boardReviewStartsOn", "boardReviewEndsOn", "boardMeetingOn", "finalizedOn", "createdOn", "updatedAt")
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [
        id,
        TENANT_ID,
        row.year,
        row.opensAt,
        row.deadlineAt,
        row.boardReviewStartsOn,
        row.boardReviewEndsOn,
        row.boardMeetingOn,
        row.finalizedOn,
        stamp.slice(0, 10),
        stamp,
      ],
    );
  }
  for (const row of payload.portal.reportQuestions) {
    await client.query(
      `insert into portal.report_question
        (id, "tenantId", "yearId", key, version, section, position, label, title, prompt, factors, "answerType", "maxEntries", required, shows)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
      [
        uuidFrom(`question:${row.year}:${row.key}:${row.version}`),
        TENANT_ID,
        yearIds.get(row.year),
        row.key,
        row.version,
        row.section,
        row.position,
        row.label,
        row.title,
        row.prompt,
        row.factors,
        row.answerType,
        row.maxEntries,
        row.required,
        row.shows,
      ],
    );
  }
  for (const row of payload.portal.rubricCriteria) {
    await client.query(
      `insert into portal.rubric_criterion
        (id, "tenantId", "yearId", key, score, position, title, prompt)
       values ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [uuidFrom(`rubric:${row.year}:${row.key}`), TENANT_ID, yearIds.get(row.year), row.key, row.score, row.position, row.title, row.prompt],
    );
  }

  const calendar = payload.portal.calendarSetting;
  await client.query(
    `insert into portal.calendar_setting
      (id, "tenantId", "googleSyncOn", "caswjEventsCalendarId", "marketingPlannerUrl", "updatedAt")
     values ($1,$2,$3,$4,$5,$6)`,
    [randomUUID(), TENANT_ID, calendar.googleSyncOn, calendar.caswjEventsCalendarId, calendar.marketingPlannerUrl, stamp],
  );
  const reminder = payload.portal.reminderSetting;
  await client.query(
    `insert into portal.reminder_setting
      (id, "tenantId", "emailsOn", "annualOn", "onboardingOn", "weeklyOn", "personalOn", "weeklyDay", "devTestList", "rowVersion", "updatedAt")
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,1,$10)`,
    [
      randomUUID(),
      TENANT_ID,
      reminder.emailsOn,
      reminder.annualOn,
      reminder.onboardingOn,
      reminder.weeklyOn,
      reminder.personalOn,
      reminder.weeklyDay,
      reminder.devTestList,
      stamp,
    ],
  );
  for (const row of payload.portal.fishboneBoards) {
    await client.query(
      `insert into portal.fishbone_board
        (id, "tenantId", slug, title, problem, seeded, locked, "createdAt", "updatedAt")
       values ($1,$2,$3,$4,'',$5,$6,$7,$7)`,
      [randomUUID(), TENANT_ID, row.slug, row.title, row.seeded, row.locked, stamp],
    );
  }

  for (const row of payload.timetrack.hourlyRates) {
    await client.query(
      `insert into timetrack.hourly_rate
        (id, "tenantId", type, name, "perHourRate", "isDefault", "isArchived")
       values ($1,$2,$3,$4,$5,$6,$7)`,
      [row.id, TENANT_ID, row.type, row.name, row.perHourRate, row.isDefault, row.isArchived],
    );
  }
  for (const row of payload.timetrack.emailTemplates) {
    await client.query(
      `insert into timetrack.email_template
        (id, "tenantId", purpose, name, subject, heading, preview, template, "isEnabled", version, "createdAt", "updatedAt")
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$11)`,
      [randomUUID(), TENANT_ID, row.purpose, row.name, row.subject, row.heading, row.preview, row.template, row.isEnabled, row.version, stamp],
    );
  }
  for (const row of payload.timetrack.taskCategories ?? []) {
    await client.query(`insert into timetrack.task_category (id, "tenantId", name) values ($1,$2,$3)`, [row.id, TENANT_ID, row.name]);
  }
  for (const row of payload.timetrack.tags ?? []) {
    await client.query(`insert into timetrack.tag (id, "tenantId", name, "isArchived") values ($1,$2,$3,false)`, [row.id, TENANT_ID, row.name]);
  }
  for (const row of payload.timetrack.projects ?? []) {
    await client.query(
      `insert into timetrack.project
        (id, "tenantId", title, "projectType", "startDate", "endDate", "isActive", "accessType", "ownerUserId", "organizationId")
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [
        row.id,
        TENANT_ID,
        row.title,
        row.projectType,
        row.startDate,
        row.endDate,
        row.isActive,
        row.accessType,
        mapped(idMap, row.ownerUserId),
        row.organizationId,
      ],
    );
  }
  for (const row of payload.timetrack.timeEntries ?? []) {
    await client.query(
      `insert into timetrack.user_time_entry
        (id, "tenantId", "userId", "enteredByUserId", "organizationId", "projectId", "taskCategoryId", "hourlyRateId",
         mode, "startedAt", "endedAt", "durationMinutes", "occurredOn", description, "hourlyRate", "inKindValue", "sourceRef", "createdAt")
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)`,
      [
        row.id,
        TENANT_ID,
        mapped(idMap, row.userId),
        mapped(idMap, row.enteredByUserId),
        row.organizationId,
        row.projectId,
        row.taskCategoryId,
        row.hourlyRateId,
        row.mode,
        row.startedAt,
        row.endedAt,
        row.durationMinutes,
        row.occurredOn,
        row.description,
        row.hourlyRate,
        row.inKindValue,
        row.sourceRef,
        row.createdAt,
      ],
    );
  }
  for (const row of payload.timetrack.timeEntryTags ?? []) {
    await client.query(
      `insert into timetrack.user_time_entry_tag ("userTimeEntryId", "tagId") values ($1,$2)`,
      [row.userTimeEntryId, row.tagId],
    );
  }
}

async function ensureDefaultTheme(client, theme, stamp) {
  const existing = await client.query("select id from platform.theme where id = $1", [theme.id ?? DEFAULT_THEME_ID]);
  if (existing.rowCount) return;
  await client.query(
    `insert into platform.theme
      (id, name, "tenantId", "primary", "primaryForeground", highlight, accent, success, surface, "surfaceForeground",
       foreground, "chartColor", "headingFont", "bodyFont", "categoricalPalette", "sequentialPalette", "divergingPalette")
     values ($1,$2,null,'#202848','#FFFFFF','#E8A030','#E85838','#2F6E63','#FFFFFF','#202848','#202848','#202848','HelveticaNeue','AvenirNext','default','default','default')`,
    [theme.id ?? DEFAULT_THEME_ID, theme.name ?? "Arts IS"],
  );
  void stamp;
}

async function insertTheme(client, theme, stamp) {
  await client.query(
    `insert into platform.theme
      (id, name, "tenantId", "primary", "primaryForeground", highlight, accent, success, surface, "surfaceForeground",
       foreground, "chartColor", "headingFont", "bodyFont", "categoricalPalette", "sequentialPalette", "divergingPalette")
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)`,
    [
      theme.id ?? THEME_ID,
      theme.name,
      null,
      theme.primary,
      theme.primaryForeground,
      theme.highlight,
      theme.accent,
      theme.success,
      theme.surface,
      theme.surfaceForeground,
      theme.foreground,
      theme.chartColor,
      theme.headingFont,
      theme.bodyFont,
      palette(theme.categoricalPalette),
      palette(theme.sequentialPalette),
      palette(theme.divergingPalette),
    ],
  );
  void stamp;
}

async function insertTenant(client, platform, stamp) {
  const tenant = platform.tenant;
  await client.query(
    `insert into platform.tenant
      (id, name, slug, "publicSlug", description, "websiteUrl", "parentWebsiteLink", "defaultRateType", "markUrl", "wordmarkUrl",
       "wordmarkOnLightUrl", "accentImageUrl", preferences, "themeId", "createdAt", "updatedAt")
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$15)`,
    [
      tenant.id,
      tenant.name,
      tenant.slug,
      tenant.publicSlug,
      tenant.description,
      tenant.websiteUrl,
      tenant.parentWebsiteLink ?? tenant.websiteUrl ?? null,
      tenant.defaultRateType,
      tenant.markUrl,
      tenant.wordmarkUrl,
      tenant.wordmarkOnLightUrl,
      tenant.accentImageUrl,
      tenant.preferences,
      platform.theme.id,
      stamp,
    ],
  );
}

async function promoteSeedSuperAdmins(client, payload) {
  const stamp = now();
  const users = [...(payload.platform?.users ?? []), ...(payload.timetrack?.people ?? [])];
  for (const user of users) {
    if (!user.isSuperAdmin || !user.email) continue;
    await client.query(`update auth."user" set "isSuperAdmin" = true, "updatedAt" = $2 where email = $1`, [user.email, stamp]);
  }
}

async function upsertUser(client, user, stamp) {
  const byEmail = await client.query(`select id from auth."user" where email = $1`, [user.email]);
  if (byEmail.rowCount) {
    if (user.isSuperAdmin) {
      await client.query(`update auth."user" set "isSuperAdmin" = true, "updatedAt" = $2 where id = $1`, [byEmail.rows[0].id, stamp]);
    }
    return byEmail.rows[0].id;
  }
  const byId = await client.query(`select id from auth."user" where id = $1`, [user.id]);
  if (byId.rowCount) {
    if (user.isSuperAdmin) {
      await client.query(`update auth."user" set "isSuperAdmin" = true, "updatedAt" = $2 where id = $1`, [byId.rows[0].id, stamp]);
    }
    return byId.rows[0].id;
  }
  await client.query(
    `insert into auth."user"
      (id, name, email, username, "emailVerified", "isSample", "isSuperAdmin", "mustChangePassword", "createdAt", "updatedAt")
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$9)`,
    [user.id, user.name || user.username, user.email, user.username, user.emailVerified, user.isSample, user.isSuperAdmin, user.mustChangePassword, stamp],
  );
  return user.id;
}

async function upsertProfile(client, userId, profile, stamp) {
  const existing = await client.query(`select id from platform.user_profile where "userId" = $1`, [userId]);
  if (existing.rowCount) return;
  await client.query(
    `insert into platform.user_profile
      (id, "userId", "firstName", "lastName", "displayName", "memberNumber", "zipCode", notes, timezone, "preferenceTheme", "createdAt", "updatedAt")
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$11)`,
    [
      randomUUID(),
      userId,
      profile.firstName ?? "",
      profile.lastName ?? "",
      profile.displayName ?? "",
      profile.memberNumber ?? null,
      profile.zipCode ?? null,
      profile.notes ?? null,
      profile.timezone ?? "America/Denver",
      profile.preferenceTheme ?? "system",
      stamp,
    ],
  );
}

async function ensureAccount(client, userId, user, stamp) {
  const existing = await client.query(`select id from auth.account where "userId" = $1 and "providerId" = 'credential'`, [userId]);
  if (existing.rowCount) return;
  const password = user.isSuperAdmin ? process.env.SEED_SUPERADMIN_PASSWORD?.trim() : null;
  const secret = password || randomBytes(18).toString("base64url");
  await client.query(
    `insert into auth.account (id, "accountId", "providerId", "userId", password, "createdAt", "updatedAt")
     values ($1,$2,'credential',$3,$4,$5,$5)`,
    [randomUUID(), userId, userId, await hashPassword(secret), stamp],
  );
}

function mapped(idMap, id) {
  return idMap.get(id) ?? id;
}

await main();
