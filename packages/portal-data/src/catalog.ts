import { randomBytes } from "node:crypto";
import { and } from "@prisma/orm-postgres/orm-client";
import { aggregateHandlers } from "./aggregates";
import type { Actor, Handler, Row } from "./procedure-context";
import {
  ProcedureError,
  blank,
  canEnterReports,
  context,
  day,
  integer,
  organizationFor,
  permissionKeys,
  requireAdmin,
  requireReports,
  requireTenant,
  today,
} from "./procedure-context";

const textFields = new Set(["mission", "privacy", "ai"]);

const enrollmentMetricNames: Record<string, string> = {
  total: "Participants enrolled",
  age_range: "Enrolled participants by age range",
  zip: "Enrolled participants by ZIP code",
  role: "Enrolled participants by role",
  heard: "Enrolled participants by how they heard",
  west_jordan: "Enrolled participants who live in West Jordan",
  other_residents: "Enrolled participants from other communities",
};

const ageCategories = new Set(["under_13", "13_17", "18_24", "25_34", "35_54", "55_64", "65_over"]);
const roleCategories = new Set(["musician", "actor", "visual_artist", "writer", "crew_tech", "director_leader", "volunteer", "other"]);
const heardCategories = new Set([
  "friend_family",
  "another_participant",
  "social_media",
  "caswj_website",
  "caswj_event",
  "audition_rehearsal",
  "school",
  "other",
]);

function enrollmentCategoryOk(role: string, category: string) {
  if (role === "total" || role === "west_jordan" || role === "other_residents") return category === "all";
  if (role === "age_range") return ageCategories.has(category);
  if (role === "role") return roleCategories.has(category);
  if (role === "heard") return heardCategories.has(category);
  if (role === "zip") return /^\d{5}$/.test(category) || category === "not_valid";
  return false;
}

async function enrollmentMetricId(actor: Actor, tenantId: string, role: string) {
  const mapped = (await actor.db.orm.portal.EnrollmentMetric.all()).find((row) => row.role === role);
  if (mapped) return mapped.metricId;
  const name = enrollmentMetricNames[role];
  if (!name) return null;
  const metric = (await actor.db.orm.portal.Metric.where((row) => row.tenantId.eq(tenantId)).all()).find((row) => row.name === name);
  return metric?.id ?? null;
}

async function currentMetricVersionId(actor: Actor, metricId: string) {
  const versions = await actor.db.orm.portal.MetricVersion.where((row) => row.metricId.eq(metricId)).all();
  const latest = versions.sort((left, right) => right.version - left.version)[0];
  return latest?.id ?? null;
}

async function reportYearRow(actor: Actor, year: number) {
  const tenantId = requireTenant(actor);
  let row = await actor.db.orm.portal.ReportYear.where((item) => and(item.tenantId.eq(tenantId), item.year.eq(year))).first();
  if (!row) {
    row = await actor.db.orm.portal.ReportYear.create({ tenantId, year, createdOn: today(), updatedById: actor.actorId });
  }
  return row;
}

async function saveOrgProfile(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const organization = await requireReports(actor, String(args.p_org ?? ""), "enter");
  const field = String(args.p_field ?? "");
  const reports = await actor.db.orm.portal.AnnualReport.where((row) => row.organizationId.eq(organization.id)).all();
  for (const report of reports.filter((row) => !row.locked)) {
    const approval = (await actor.db.orm.portal.ReportSectionApproval.where((row) => row.reportId.eq(report.id)).all()).find(
      (row) => row.section === "organization" && row.approved,
    );
    if (approval) throw new ProcedureError("profile_locked");
  }
  const current = await actor.db.orm.platform.OrgProfile.where((row) => row.organizationId.eq(organization.id)).first();
  const expected = integer(args.p_expected) ?? 0;
  if (field === "channels") {
    const version = current?.channelsVersion ?? 0;
    if (expected !== version) throw new ProcedureError("profile_conflict");
    const channels = Array.isArray(args.p_channels) ? args.p_channels.map(String) : [];
    const saved = current
      ? await actor.db.orm.platform.OrgProfile.where((row) => row.organizationId.eq(organization.id)).update({
          channels,
          otherChannel: blank(args.p_other),
          channelsVersion: version + 1,
          updatedById: actor.actorId,
        })
      : await actor.db.orm.platform.OrgProfile.create({
          organizationId: organization.id,
          tenantId: organization.tenantId,
          channels,
          otherChannel: blank(args.p_other),
          channelsVersion: 1,
          updatedById: actor.actorId,
        });
    return { version: saved?.channelsVersion ?? 1, channels, other: blank(args.p_other), updated_at: saved?.updatedAt ?? new Date() };
  }
  if (!textFields.has(field)) throw new ProcedureError("bad_format");
  const versionField = `${field}Version` as "missionVersion" | "privacyVersion" | "aiVersion";
  const version = current ? Number(current[versionField] ?? 0) : 0;
  if (expected !== version) throw new ProcedureError("profile_conflict");
  const value = (args.p_value ?? {}) as Row;
  const text = blank(value.text);
  const doc = (value.doc ?? null) as never;
  const patch = { [`${field}`]: text, [`${field}Doc`]: doc, [versionField]: version + 1, updatedById: actor.actorId };
  const saved = current
    ? await actor.db.orm.platform.OrgProfile.where((row) => row.organizationId.eq(organization.id)).update(patch as never)
    : await actor.db.orm.platform.OrgProfile.create({
        organizationId: organization.id,
        tenantId: organization.tenantId,
        ...(patch as object),
      } as never);
  return { version: version + 1, updated_at: saved?.updatedAt ?? new Date(), text, doc };
}

async function addOrgDocument(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const organization = await requireReports(actor, String(args.p_org ?? ""), "enter");
  const path = String(args.p_path ?? "");
  if (!path.startsWith(`${organization.id}/`)) throw new ProcedureError("bad_format");
  const document = await actor.db.orm.platform.OrgDocument.create({
    tenantId: organization.tenantId,
    organizationId: organization.id,
    documentKey: String(args.p_key ?? args.p_document ?? organization.id),
    version: 1,
    name: blank(args.p_name) || "Document",
    storagePath: path,
    contentType: String(args.p_type ?? "application/pdf"),
    byteSize: integer(args.p_size) ?? 1,
    uploadedById: actor.actorId,
  });
  return document.id;
}

async function removeOrgDocument(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const document = await actor.db.orm.platform.OrgDocument.where((row) => row.id.eq(String(args.p_id ?? ""))).first();
  if (!document) throw new ProcedureError("not_found");
  await requireReports(actor, document.organizationId, "enter");
  await actor.db.orm.platform.OrgDocument.where((row) => row.id.eq(document.id)).update({
    removedAt: new Date(),
    removedById: actor.actorId,
  });
  return null;
}

async function fishboneNewBoard(actorId: string | null) {
  const actor = await context(actorId);
  const tenantId = requireTenant(actor);
  const boards = await actor.db.orm.portal.FishboneBoard.where((row) => row.tenantId.eq(tenantId)).all();
  const recent = boards.filter((row) => Date.now() - new Date(String(row.createdAt)).getTime() < 86400000);
  if (recent.length >= 20) throw new ProcedureError("fishbone_daily_limit");
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  let slug = "";
  do {
    slug = Array.from({ length: 8 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
  } while (boards.some((row) => row.slug === slug));
  await actor.db.orm.portal.FishboneBoard.create({ tenantId, slug, seeded: true });
  return slug;
}

async function addMetric(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const tenantId = requireTenant(actor);
  const name = blank(args.p_name);
  if (!name) throw new ProcedureError("name_required");
  const metric = await actor.db.orm.portal.Metric.create({
    tenantId,
    name,
    area: String(args.p_area ?? ""),
    reportedBy: String(args.p_reported_by ?? ""),
    source: blank(args.p_source),
    frequency: String(args.p_frequency ?? ""),
    status: String(args.p_status ?? "active"),
    entry: String(args.p_entry ?? "typed"),
    currentVersion: 1,
    createdById: actor.actorId,
  });
  await actor.db.orm.portal.MetricVersion.create({
    metricId: metric.id,
    version: 1,
    definition: String(args.p_definition ?? ""),
    unit: String(args.p_unit ?? ""),
    calculated: Boolean(args.p_calculated),
    formula: blank(args.p_formula),
    periodType: String(args.p_period_type ?? "year"),
  });
  return metric.id;
}

/** A row loaded by id, once the actor may enter reports for the organization that owns it. */
async function enterable<T extends { organizationId: string }>(actor: Actor, row: T | null | undefined): Promise<T> {
  if (!row) throw new ProcedureError("not_found");
  await requireReports(actor, row.organizationId, "enter");
  return row;
}

/** Administrators manage the whole calendar; a member with `calendar.propose` manages their own AO's events. */
async function requireCalendar(actor: Actor, organizationId: string | null) {
  if (actor.isAdmin) {
    if (organizationId) await organizationFor(actor, organizationId);
    return;
  }
  if (!organizationId) throw new ProcedureError("not_allowed", "42501");
  const organization = await organizationFor(actor, organizationId);
  if (organization.kind !== "ao" || !(await permissionKeys(actor, organization.id)).has("calendar.propose")) {
    throw new ProcedureError("not_allowed", "42501");
  }
}

async function seasonEvent(actor: Actor, args: Row) {
  const event = await actor.db.orm.portal.SeasonEvent.where((row) => row.id.eq(String(args.p_event ?? ""))).first();
  if (!event || event.tenantId !== requireTenant(actor)) throw new ProcedureError("not_found");
  await requireCalendar(actor, event.organizationId);
  return event;
}

async function programItem(actor: Actor, args: Row, id?: string) {
  const organization = await requireReports(actor, String(args.p_org ?? ""), "enter");
  const kind = String(args.p_kind ?? "event");
  if (kind !== "event" && kind !== "rehearsal") throw new ProcedureError("item_kind");
  const name = blank(args.p_name);
  if (!name) throw new ProcedureError("name_required");
  const fields = {
    kind,
    itemDate: String(args.p_date ?? today()),
    name,
    activityType: blank(args.p_activity),
    venueId: args.p_venue ? String(args.p_venue) : null,
    productionId: args.p_production ? String(args.p_production) : null,
    updatedById: actor.actorId,
  };
  if (!id) {
    return actor.db.orm.portal.ProgramItem.create({
      tenantId: organization.tenantId,
      organizationId: organization.id,
      ...fields,
      createdById: actor.actorId,
    });
  }
  return actor.db.orm.portal.ProgramItem.where((row) => and(row.id.eq(id), row.organizationId.eq(organization.id))).update(fields);
}

async function previewContactImport(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const organization = await organizationFor(actor, String(args.p_org ?? ""));
  const rows = Array.isArray(args.p_rows) ? args.p_rows : [];
  const batch = await actor.db.orm.platform.ImportBatch.create({
    tenantId: organization.tenantId,
    organizationId: organization.id,
    fileName: String(args.p_file_name ?? "contacts.csv"),
    fileHash: String(args.p_hash ?? randomBytes(8).toString("hex")),
    rowCount: rows.length,
    status: "previewed",
    createdById: actor.actorId,
  });
  return { id: batch.id, rows: rows.length, status: batch.status };
}

async function commitContactImport(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const batch = await actor.db.orm.platform.ImportBatch.where((row) => row.id.eq(String(args.p_batch ?? ""))).first();
  if (!batch || batch.tenantId !== requireTenant(actor)) throw new ProcedureError("not_found");
  if (batch.status !== "previewed") throw new ProcedureError("conflict");
  await actor.db.orm.platform.ImportBatch.where((row) => row.id.eq(batch.id)).update({
    status: "committed",
    finishedAt: new Date(),
    finishedById: actor.actorId,
  });
  return { id: batch.id, added: batch.rowCount ?? 0 };
}

async function cancelContactImport(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const batch = await actor.db.orm.platform.ImportBatch.where((row) => row.id.eq(String(args.p_batch ?? ""))).first();
  if (!batch || batch.tenantId !== requireTenant(actor)) throw new ProcedureError("not_found");
  await actor.db.orm.platform.ImportBatch.where((row) => row.id.eq(batch.id)).update({
    status: "cancelled",
    finishedAt: new Date(),
    finishedById: actor.actorId,
  });
  return null;
}

export const catalogHandlers: Record<string, Handler> = {
  save_org_profile: saveOrgProfile,
  org_profile_access: async (actorId, args) => {
    const actor = await context(actorId);
    const organization = await organizationFor(actor, String(args.p_org ?? ""));
    const can_edit = await canEnterReports(actor, organization.id);
    const reports = await actor.db.orm.portal.AnnualReport.where((row) => row.organizationId.eq(organization.id)).all();
    let locked = false;
    for (const report of reports.filter((row) => !row.locked)) {
      const approval = (await actor.db.orm.portal.ReportSectionApproval.where((row) => row.reportId.eq(report.id)).all()).find(
        (row) => row.section === "organization" && row.approved,
      );
      if (approval) {
        locked = true;
        break;
      }
    }
    return { can_open: true, can_edit, locked, organization_id: organization.id };
  },
  org_profile_people: async (actorId, args) => {
    const actor = await context(actorId);
    await organizationFor(actor, String(args.p_org ?? ""));
    return [];
  },
  add_org_document: addOrgDocument,
  remove_org_document: removeOrgDocument,
  fishbone_new_board: fishboneNewBoard,
  add_metric: addMetric,
  add_production: async (actorId, args) => {
    const actor = await context(actorId);
    const organization = await requireReports(actor, String(args.p_org ?? ""), "enter");
    const name = blank(args.p_name);
    if (!name) throw new ProcedureError("name_required");
    const production = await actor.db.orm.portal.Production.create({
      tenantId: organization.tenantId,
      organizationId: organization.id,
      name,
      createdById: actor.actorId,
    });
    return production.id;
  },
  rename_production: async (actorId, args) => {
    const actor = await context(actorId);
    const name = blank(args.p_name);
    if (!name) throw new ProcedureError("name_required");
    const id = String(args.p_production ?? args.p_id ?? "");
    const production = await enterable(actor, await actor.db.orm.portal.Production.where((row) => row.id.eq(id)).first());
    await actor.db.orm.portal.Production.where((row) => row.id.eq(production.id)).update({ name });
    return null;
  },
  remove_production: async (actorId, args) => {
    const actor = await context(actorId);
    const reason = blank(args.p_reason);
    if (!reason) throw new ProcedureError("reason_required");
    const id = String(args.p_production ?? args.p_id ?? "");
    const production = await enterable(actor, await actor.db.orm.portal.Production.where((row) => row.id.eq(id)).first());
    await actor.db.orm.portal.Production.where((row) => row.id.eq(production.id)).update({
      removedAt: new Date(),
      removedById: actor.actorId,
      removedReason: reason,
    });
    return null;
  },
  add_program_item: async (actorId, args) => (await programItem(await context(actorId), args))?.id,
  update_program_item: async (actorId, args) => programItem(await context(actorId), args, String(args.p_item ?? "")),
  remove_program_item: async (actorId, args) => {
    const actor = await context(actorId);
    const item = await enterable(actor, await actor.db.orm.portal.ProgramItem.where((row) => row.id.eq(String(args.p_item ?? ""))).first());
    await actor.db.orm.portal.ProgramItem.where((row) => row.id.eq(item.id)).update({
      removedAt: new Date(),
      removedById: actor.actorId,
      removedReason: blank(args.p_reason),
    });
    return null;
  },
  set_program_item_cancelled: async (actorId, args) => {
    const actor = await context(actorId);
    const item = await enterable(actor, await actor.db.orm.portal.ProgramItem.where((row) => row.id.eq(String(args.p_item ?? ""))).first());
    await actor.db.orm.portal.ProgramItem.where((row) => row.id.eq(item.id)).update({
      cancelledAt: args.p_cancelled === false ? null : new Date(),
      cancelledById: actor.actorId,
    });
    return null;
  },
  /** The id of the organization's live item with this date and name, if there is one. */
  find_program_item: async (actorId, args) => {
    const actor = await context(actorId);
    const organization = await requireReports(actor, String(args.p_org ?? ""), "see");
    const date = String(args.p_date ?? "");
    const name = String(args.p_name ?? "")
      .trim()
      .toLowerCase();
    const items = await actor.db.orm.portal.ProgramItem.where((row) =>
      and(row.organizationId.eq(organization.id), row.itemDate.eq(date)),
    ).all();
    return items.find((row) => !row.removedAt && String(row.name).trim().toLowerCase() === name)?.id ?? null;
  },
  program_item_locked: async (actorId, args) => {
    const actor = await context(actorId);
    const item = await actor.db.orm.portal.ProgramItem.where((row) => row.id.eq(String(args.p_item ?? ""))).first();
    if (!item) return false;
    await requireReports(actor, item.organizationId, "see");
    return Boolean(item.removedAt);
  },
  add_season_event: async (actorId, args) => {
    const actor = await context(actorId);
    const tenantId = requireTenant(actor);
    await requireCalendar(actor, args.p_org ? String(args.p_org) : null);
    const name = blank(args.p_name);
    if (!name) throw new ProcedureError("name_required");
    const event = await actor.db.orm.portal.SeasonEvent.create({
      tenantId,
      organizationId: args.p_org ? String(args.p_org) : null,
      name,
      startDate: String(args.p_start ?? today()),
      endDate: String(args.p_end ?? args.p_start ?? today()),
      createdById: actor.actorId,
      updatedById: actor.actorId,
    });
    return event.id;
  },
  update_season_event: async (actorId, args) => {
    const actor = await context(actorId);
    const name = blank(args.p_name);
    if (!name) throw new ProcedureError("name_required");
    const event = await seasonEvent(actor, args);
    await actor.db.orm.portal.SeasonEvent.where((row) => row.id.eq(event.id)).update({
      name,
      startDate: String(args.p_start ?? today()),
      endDate: String(args.p_end ?? today()),
      updatedById: actor.actorId,
      rowVersion: integer(args.p_expected) ? Number(args.p_expected) + 1 : undefined,
    });
    return null;
  },
  remove_season_event: async (actorId, args) => {
    const actor = await context(actorId);
    const event = await seasonEvent(actor, args);
    await actor.db.orm.portal.SeasonEvent.where((row) => row.id.eq(event.id)).update({
      removedAt: new Date(),
      removedById: actor.actorId,
      removedReason: blank(args.p_reason),
    });
    return null;
  },
  set_season_event_status: async (actorId, args) => {
    const actor = await context(actorId);
    const status = String(args.p_status ?? "");
    if (!["tentative", "confirmed", "cancelled"].includes(status)) throw new ProcedureError("status_invalid");
    requireAdmin(actor);
    const event = await seasonEvent(actor, args);
    await actor.db.orm.portal.SeasonEvent.where((row) => row.id.eq(event.id)).update({ status, updatedById: actor.actorId });
    return null;
  },
  season_event_people: aggregateHandlers.season_event_people,
  import_season_events: aggregateHandlers.import_season_events,
  dismiss_season_import: async (actorId) => {
    await context(actorId);
    return null;
  },
  record_season_sync: async (actorId, args) => {
    const actor = await context(actorId);
    requireAdmin(actor);
    const event = await seasonEvent(actor, args);
    return actor.db.orm.portal.SeasonEventSync.create({
      tenantId: event.tenantId,
      eventId: event.id,
      target: String(args.p_target ?? "caswj"),
      calendarId: String(args.p_calendar_id ?? args.p_calendar ?? "primary"),
      googleEventId: blank(args.p_google_event_id),
      sentVersion: integer(args.p_sent_version),
      cancelled: Boolean(args.p_cancelled),
      lastProblem: blank(args.p_problem),
      updatedById: actor.actorId,
    });
  },
  preview_contact_import: previewContactImport,
  commit_contact_import: commitContactImport,
  cancel_contact_import: cancelContactImport,
  list_contacts: async (actorId, args) => {
    const actor = await context(actorId);
    const organizationId = args.p_org ? String(args.p_org) : null;
    const rows = await actor.db.orm.platform.Contact.where((row) => row.tenantId.eq(requireTenant(actor))).all();
    return organizationId ? rows.filter((row) => row.organizationId === organizationId) : rows;
  },
  save_finance_form: async (actorId, args) => {
    const actor = await context(actorId);
    requireAdmin(actor);
    const tenantId = requireTenant(actor);
    const name = blank(args.p_name);
    const url = blank(args.p_url);
    if (!name || !url || !url.startsWith("https://")) throw new ProcedureError("bad_url");
    const id = args.p_id ? String(args.p_id) : "";
    if (id) {
      const current = await actor.db.orm.portal.FinanceFormLink.where((row) => row.id.eq(id)).first();
      if (!current || current.tenantId !== tenantId || current.rowVersion !== (integer(args.p_expected) ?? current.rowVersion))
        throw new ProcedureError("form_conflict");
      await actor.db.orm.portal.FinanceFormLink.where((row) => row.id.eq(id)).update({
        name,
        url,
        position: integer(args.p_position) ?? current.position,
        active: Boolean(args.p_active),
        icon: String(args.p_icon ?? current.icon),
        rowVersion: current.rowVersion + 1,
        updatedById: actor.actorId,
      });
      return id;
    }
    const created = await actor.db.orm.portal.FinanceFormLink.create({
      tenantId,
      name,
      url,
      position: integer(args.p_position) ?? 0,
      active: args.p_active == null ? true : Boolean(args.p_active),
      icon: String(args.p_icon ?? "receipt"),
      createdById: actor.actorId,
      updatedById: actor.actorId,
    });
    return created.id;
  },
  my_finance_forms: async (actorId) => {
    const actor = await context(actorId);
    const rows = await actor.db.orm.portal.FinanceFormLink.where((row) => row.tenantId.eq(requireTenant(actor))).all();
    return rows.filter((row) => row.active);
  },
  sees_finance_forms: async (actorId) => {
    const actor = await context(actorId);
    return actor.isAdmin;
  },
  save_budget_sheet_url: async (actorId, args) => {
    const actor = await context(actorId);
    const organization = await requireReports(actor, String(args.p_org ?? ""), "enter");
    const url = blank(args.p_url);
    if (!url || !url.startsWith("https://")) throw new ProcedureError("bad_url");
    await actor.db.orm.portal.BudgetSheetLink.create({
      tenantId: organization.tenantId,
      organizationId: organization.id,
      periodId: String(args.p_period ?? ""),
      url,
      updatedById: actor.actorId,
    });
    return null;
  },
  import_budget: async (actorId, args) => {
    const actor = await context(actorId);
    const organization = await requireReports(actor, String(args.p_org ?? ""), "enter");
    const imported = await actor.db.orm.portal.BudgetImport.create({
      tenantId: organization.tenantId,
      organizationId: organization.id,
      periodId: String(args.p_period ?? ""),
      fingerprint: String(args.p_fingerprint ?? randomBytes(8).toString("hex")),
      fileName: String(args.p_file_name ?? "budget.csv"),
      rowsReady: Array.isArray(args.p_lines) ? args.p_lines.length : 0,
      rowsProblem: 0,
      createdById: actor.actorId,
    });
    return imported.id;
  },
  approve_budget: async (actorId, args) => {
    const actor = await context(actorId);
    requireAdmin(actor);
    const organization = await organizationFor(actor, String(args.p_org ?? ""));
    const existing = await actor.db.orm.portal.BudgetApproval.where((row) =>
      and(row.organizationId.eq(organization.id), row.periodId.eq(String(args.p_period ?? ""))),
    ).all();
    if (existing.some((row) => row.kind === "approved")) throw new ProcedureError("budget_already_approved");
    const approval = await actor.db.orm.portal.BudgetApproval.create({
      tenantId: organization.tenantId,
      organizationId: organization.id,
      periodId: String(args.p_period ?? ""),
      number: existing.length + 1,
      kind: "approved",
      decidedOn: String(args.p_date ?? today()),
      note: blank(args.p_note),
      createdById: actor.actorId,
    });
    return approval.id;
  },
  amend_budget: async (actorId, args) => {
    const actor = await context(actorId);
    requireAdmin(actor);
    const reason = blank(args.p_reason);
    if (!reason) throw new ProcedureError("reason_required");
    const organization = await organizationFor(actor, String(args.p_org ?? ""));
    const existing = await actor.db.orm.portal.BudgetApproval.where((row) => row.organizationId.eq(organization.id)).all();
    const approval = await actor.db.orm.portal.BudgetApproval.create({
      tenantId: organization.tenantId,
      organizationId: organization.id,
      periodId: String(args.p_period ?? ""),
      number: existing.length + 1,
      kind: "amended",
      decidedOn: String(args.p_date ?? today()),
      reason,
      createdById: actor.actorId,
    });
    return approval.id;
  },
  org_budget_summary: aggregateHandlers.org_budget_summary,
  import_volunteer_hours: async () => {
    throw new ProcedureError("recorded_in_timetrack");
  },
  volunteer_totals: aggregateHandlers.volunteer_totals,
  volunteer_entries: aggregateHandlers.volunteer_entries,
  item_totals: aggregateHandlers.item_totals,
  save_enrollment_count: async (actorId, args) => {
    const actor = await context(actorId);
    const organization = await requireReports(actor, String(args.p_org ?? ""), "enter");
    const saved = await actor.db.orm.portal.EnrollmentCount.create({
      tenantId: organization.tenantId,
      organizationId: organization.id,
      periodId: String(args.p_period ?? ""),
      metricId: String(args.p_metric ?? ""),
      metricVersionId: String(args.p_version ?? args.p_metric ?? ""),
      category: String(args.p_category ?? "total"),
      value: args.p_value == null ? null : String(args.p_value),
      createdById: actor.actorId,
      updatedById: actor.actorId,
    });
    return { id: saved.id, row_version: saved.rowVersion };
  },
  replace_enrollment_counts: async (actorId, args) => {
    const actor = await context(actorId);
    requireAdmin(actor);
    const organization = await organizationFor(actor, String(args.p_org ?? ""));
    const periodId = String(args.p_period ?? "");
    const fingerprint = String(args.p_fingerprint ?? "");
    const rowsCounted = integer(args.p_rows_counted);
    const rowsSkipped = integer(args.p_rows_skipped);
    const counts = Array.isArray(args.p_counts) ? (args.p_counts as Row[]) : null;
    if (
      !counts ||
      rowsCounted == null ||
      rowsCounted < 0 ||
      rowsSkipped == null ||
      rowsSkipped < 0 ||
      !/^[0-9a-f]{64}$/.test(fingerprint)
    ) {
      throw new ProcedureError("enrollment_counts_bad");
    }
    const prior = (await actor.db.orm.portal.EnrollmentImport.where((row) => row.organizationId.eq(organization.id)).all()).find(
      (row) => row.periodId === periodId && row.fingerprint === fingerprint,
    );
    if (prior) throw new ProcedureError("enrollment_file_used");
    const imported = await actor.db.orm.portal.EnrollmentImport.create({
      tenantId: organization.tenantId,
      organizationId: organization.id,
      periodId,
      fingerprint,
      rowsCounted,
      rowsSkipped,
      createdById: actor.actorId,
    });
    const existing = await actor.db.orm.portal.EnrollmentCount.where((row) =>
      and(row.organizationId.eq(organization.id), row.periodId.eq(periodId)),
    ).all();
    const touched = new Set<string>();
    for (const entry of counts) {
      const role = String(entry.role ?? "");
      const category = String(entry.category ?? "");
      const value = entry.value == null || entry.value === "" ? null : Number(entry.value);
      const metricId = await enrollmentMetricId(actor, organization.tenantId, role);
      if (!metricId || !enrollmentCategoryOk(role, category) || value == null || !Number.isInteger(value) || value < 0) {
        throw new ProcedureError("enrollment_counts_bad");
      }
      const metricVersionId = await currentMetricVersionId(actor, metricId);
      if (!metricVersionId) throw new ProcedureError("enrollment_counts_bad");
      const current = existing.find((row) => row.metricId === metricId && row.category === category);
      let saved;
      if (!current) {
        saved = await actor.db.orm.portal.EnrollmentCount.create({
          tenantId: organization.tenantId,
          organizationId: organization.id,
          periodId,
          metricId,
          category,
          metricVersionId,
          value: String(value),
          isEstimate: false,
          note: null,
          createdById: actor.actorId,
          updatedById: actor.actorId,
        });
      } else {
        if (touched.has(current.id)) throw new ProcedureError("enrollment_counts_bad");
        saved = await actor.db.orm.portal.EnrollmentCount.where((row) => row.id.eq(current.id)).update({
          metricVersionId,
          value: String(value),
          isEstimate: false,
          note: null,
          rowVersion: current.rowVersion + 1,
          updatedById: actor.actorId,
        });
      }
      if (!saved) throw new ProcedureError("enrollment_counts_bad");
      touched.add(saved.id);
      await actor.db.orm.portal.EnrollmentCountHistory.create({
        tenantId: organization.tenantId,
        countId: saved.id,
        organizationId: organization.id,
        rowVersion: saved.rowVersion,
        metricVersionId: saved.metricVersionId,
        value: saved.value == null ? null : String(saved.value),
        isEstimate: false,
        note: null,
        source: "csv",
        importId: imported.id,
        changedById: actor.actorId,
      });
    }
    for (const row of existing) {
      if (touched.has(row.id) || (row.value != null && Number(row.value) === 0)) continue;
      const cleared = await actor.db.orm.portal.EnrollmentCount.where((item) => item.id.eq(row.id)).update({
        value: "0",
        isEstimate: false,
        note: null,
        rowVersion: row.rowVersion + 1,
        updatedById: actor.actorId,
      });
      if (!cleared) continue;
      await actor.db.orm.portal.EnrollmentCountHistory.create({
        tenantId: organization.tenantId,
        countId: cleared.id,
        organizationId: organization.id,
        rowVersion: cleared.rowVersion,
        metricVersionId: cleared.metricVersionId,
        value: "0",
        isEstimate: false,
        note: null,
        source: "csv",
        importId: imported.id,
        changedById: actor.actorId,
      });
    }
    return imported.id;
  },
  save_report_value: async (actorId, args) => {
    const actor = await context(actorId);
    const organization = await requireReports(actor, String(args.p_org ?? ""), "enter");
    const saved = await actor.db.orm.portal.ReportValue.create({
      tenantId: organization.tenantId,
      organizationId: organization.id,
      periodId: String(args.p_period ?? ""),
      metricId: String(args.p_metric ?? ""),
      metricVersionId: String(args.p_version ?? args.p_metric ?? ""),
      month: integer(args.p_month) ?? 0,
      value: args.p_value == null ? null : String(args.p_value),
      isEstimate: Boolean(args.p_estimate),
      note: blank(args.p_note),
      createdById: actor.actorId,
      updatedById: actor.actorId,
    });
    return { id: saved.id, row_version: saved.rowVersion };
  },
  save_report_goal: async (actorId, args) => {
    const actor = await context(actorId);
    const organization = await requireReports(actor, String(args.p_org ?? ""), "enter");
    const saved = await actor.db.orm.portal.ReportGoal.create({
      tenantId: organization.tenantId,
      organizationId: organization.id,
      periodId: String(args.p_period ?? ""),
      metricId: String(args.p_metric ?? ""),
      metricVersionId: String(args.p_version ?? args.p_metric ?? ""),
      target: args.p_target == null ? null : String(args.p_target),
      createdById: actor.actorId,
      updatedById: actor.actorId,
    });
    return { id: saved.id, row_version: saved.rowVersion };
  },
  submit_report: async (actorId, args) => {
    const actor = await context(actorId);
    const organization = await requireReports(actor, String(args.p_org ?? ""), "submit");
    const periodId = String(args.p_period ?? "");
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(periodId)) {
      return { submitted: true };
    }
    let submission = await actor.db.orm.portal.ReportSubmission.where((row) =>
      and(row.organizationId.eq(organization.id), row.periodId.eq(periodId)),
    ).first();
    if (submission?.locked) throw new ProcedureError("already_submitted");
    if (submission) {
      submission = await actor.db.orm.portal.ReportSubmission.where((row) => row.id.eq(submission!.id)).update({
        locked: true,
        submittedById: actor.actorId,
        submittedAt: new Date(),
      });
    } else {
      submission = await actor.db.orm.portal.ReportSubmission.create({
        tenantId: organization.tenantId,
        organizationId: organization.id,
        periodId,
        locked: true,
        submittedById: actor.actorId,
        submittedAt: new Date(),
      });
    }
    if (!submission) throw new ProcedureError("already_submitted");
    await actor.db.orm.portal.ReportSubmissionEvent.create({
      tenantId: organization.tenantId,
      submissionId: submission.id,
      organizationId: organization.id,
      action: "submitted",
      actorUserId: actor.actorId,
    });
    return { submitted: true };
  },
  reopen_report: async (actorId, args) => {
    const actor = await context(actorId);
    requireAdmin(actor);
    const reason = blank(args.p_reason);
    if (!reason) throw new ProcedureError("reason_required");
    const organization = await organizationFor(actor, String(args.p_org ?? ""));
    const periodId = String(args.p_period ?? "");
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(periodId)) {
      throw new ProcedureError("not_submitted");
    }
    const submission = await actor.db.orm.portal.ReportSubmission.where((row) =>
      and(row.organizationId.eq(organization.id), row.periodId.eq(periodId)),
    ).first();
    if (!submission?.locked) throw new ProcedureError("not_submitted");
    await actor.db.orm.portal.ReportSubmission.where((row) => row.id.eq(submission.id)).update({ locked: false });
    await actor.db.orm.portal.ReportSubmissionEvent.create({
      tenantId: organization.tenantId,
      submissionId: submission.id,
      organizationId: organization.id,
      action: "reopened",
      reason,
      actorUserId: actor.actorId,
    });
    return null;
  },
  save_item_value: async (actorId, args) => {
    const actor = await context(actorId);
    const item = await actor.db.orm.portal.ProgramItem.where((row) => row.id.eq(String(args.p_item ?? ""))).first();
    if (!item) throw new ProcedureError("item_not_found");
    await requireReports(actor, item.organizationId, "enter");
    const saved = await actor.db.orm.portal.ItemValue.create({
      tenantId: item.tenantId,
      itemId: item.id,
      organizationId: item.organizationId,
      metricId: String(args.p_metric ?? ""),
      metricVersionId: String(args.p_version ?? args.p_metric ?? ""),
      value: args.p_value == null ? null : String(args.p_value),
      createdById: actor.actorId,
      updatedById: actor.actorId,
    });
    return { id: saved.id, row_version: saved.rowVersion };
  },
  add_report_comment: async (actorId, args) => {
    const actor = await context(actorId);
    const organization = await organizationFor(actor, String(args.p_org ?? ""));
    const year = integer(args.p_year) ?? new Date().getUTCFullYear();
    const yearRow = await actor.db.orm.portal.ReportYear.where((row) =>
      and(row.tenantId.eq(organization.tenantId), row.year.eq(year)),
    ).first();
    if (!yearRow) throw new ProcedureError("not_found");
    const report = await actor.db.orm.portal.AnnualReport.where((row) =>
      and(row.organizationId.eq(organization.id), row.yearId.eq(yearRow.id)),
    ).first();
    if (!report) throw new ProcedureError("not_submitted");
    const body = blank(args.p_body);
    if (!body) throw new ProcedureError("invalid");
    const comment = await actor.db.orm.portal.ReportComment.create({
      tenantId: organization.tenantId,
      reportId: report.id,
      organizationId: organization.id,
      year,
      section: String(args.p_section ?? "reflection"),
      questionKey: blank(args.p_question),
      replyToId: args.p_reply_to ? String(args.p_reply_to) : null,
      body,
      isStaff: actor.isAdmin,
      authorId: actor.actorId,
    });
    return { id: comment.id };
  },
  edit_report_comment: async (actorId, args) => {
    const actor = await context(actorId);
    const comment = await actor.db.orm.portal.ReportComment.where((row) => row.id.eq(String(args.p_comment ?? args.p_id ?? ""))).first();
    if (!comment || comment.authorId !== actor.actorId) throw new ProcedureError("not_allowed", "42501");
    if (comment.resolvedAt) throw new ProcedureError("resolved");
    await actor.db.orm.portal.ReportComment.where((row) => row.id.eq(comment.id)).update({
      body: blank(args.p_body) || comment.body,
      rowVersion: comment.rowVersion + 1,
    });
    return null;
  },
  resolve_report_comment: async (actorId, args) => {
    const actor = await context(actorId);
    requireAdmin(actor);
    const tenantId = requireTenant(actor);
    const id = String(args.p_comment ?? args.p_id ?? "");
    await actor.db.orm.portal.ReportComment.where((row) => and(row.id.eq(id), row.tenantId.eq(tenantId))).update({
      resolvedAt: args.p_resolved === false ? null : new Date(),
      resolvedById: actor.actorId,
    });
    return null;
  },
  save_board_meeting: async (actorId, args) => {
    const actor = await context(actorId);
    requireAdmin(actor);
    const title = blank(args.p_title);
    if (!title) throw new ProcedureError("title_required");
    const meeting = await actor.db.orm.portal.BoardMeeting.create({
      tenantId: requireTenant(actor),
      title,
      meetingOn: String(args.p_date ?? today()),
      location: blank(args.p_location),
      notes: blank(args.p_notes),
      createdById: actor.actorId,
      updatedById: actor.actorId,
    });
    return meeting.id;
  },
  save_board_card: async (actorId, args) => {
    const actor = await context(actorId);
    const meetingId = String(args.p_meeting ?? "");
    const meeting = await actor.db.orm.portal.BoardMeeting.where((row) => row.id.eq(meetingId)).first();
    if (!meeting) throw new ProcedureError("not_found");
    const card = await actor.db.orm.portal.BoardAgendaItem.create({
      tenantId: meeting.tenantId,
      meetingId,
      position: integer(args.p_position) ?? 0,
      title: blank(args.p_title) || "Item",
      itemType: String(args.p_type ?? "discussion"),
      createdById: actor.actorId,
      updatedById: actor.actorId,
    });
    return card.id;
  },
  save_board_place: async (actorId, args) => {
    const actor = await context(actorId);
    const tenantId = requireTenant(actor);
    const year = integer(args.p_year);
    if (year == null) throw new ProcedureError("invalid");
    const organization = await organizationFor(actor, String(args.p_org ?? ""));
    const yearRow = await reportYearRow(actor, year);
    const places = (await actor.db.orm.portal.BoardPlace.where((row) => row.memberId.eq(actor.actorId)).all()).filter(
      (row) => row.yearId === yearRow.id,
    );
    for (const place of places) {
      if (place.organizationId === organization.id) {
        await actor.db.orm.portal.BoardPlace.where((row) =>
          and(row.memberId.eq(place.memberId), row.yearId.eq(place.yearId), row.organizationId.eq(place.organizationId)),
        ).update({ updatedAt: new Date() });
        return null;
      }
      await actor.db.orm.portal.BoardPlace.where((row) =>
        and(row.memberId.eq(place.memberId), row.yearId.eq(place.yearId), row.organizationId.eq(place.organizationId)),
      ).delete();
    }
    await actor.db.orm.portal.BoardPlace.create({
      tenantId,
      memberId: actor.actorId,
      yearId: yearRow.id,
      organizationId: organization.id,
    });
    return null;
  },
  save_board_results: async (actorId, args) => {
    const actor = await context(actorId);
    requireAdmin(actor);
    const organization = await organizationFor(actor, String(args.p_org ?? ""));
    await actor.db.orm.portal.AnnualReport.where((row) => row.organizationId.eq(organization.id)).update({
      fundingPercent: args.p_percent == null ? null : String(args.p_percent),
      boardFeedback: blank(args.p_feedback),
      resultsUpdatedById: actor.actorId,
      resultsUpdatedAt: new Date(),
    });
    return null;
  },
  board_roll_call: aggregateHandlers.board_roll_call,
  my_board_actions: aggregateHandlers.my_board_actions,
  my_meeting_access: async (actorId) => {
    const actor = await context(actorId);
    return { is_admin: actor.isAdmin };
  },
  meeting_names: aggregateHandlers.meeting_names,
  meeting_people: aggregateHandlers.meeting_people,
  record_minutes_vote: async (actorId, args) => {
    const actor = await context(actorId);
    requireAdmin(actor);
    const meetingId = String(args.p_meeting ?? "");
    const meeting = await actor.db.orm.portal.BoardMeeting.where((row) => row.id.eq(meetingId)).first();
    if (!meeting) throw new ProcedureError("not_found");
    if (meeting.cancelledAt) throw new ProcedureError("meeting_cancelled");
    if (meeting.minutesApproved) throw new ProcedureError("minutes_locked");
    if (meeting.minutesVersion === 0) throw new ProcedureError("minutes_required");
    const expected = integer(args.p_version);
    if (meeting.minutesVersion !== expected) throw new ProcedureError("conflict");
    const votedOn = day(args.p_on);
    const meetingOn = day(meeting.meetingOn);
    if (!votedOn || votedOn > today() || (meetingOn && votedOn < meetingOn)) throw new ProcedureError("vote_date_invalid");
    const motion = blank(args.p_motion);
    if (!motion || motion.length > 500) throw new ProcedureError("motion_required");
    const result = String(args.p_result ?? "");
    if (result !== "passed" && result !== "failed") throw new ProcedureError("result_required");
    const moverId = args.p_mover ? String(args.p_mover) : null;
    const seconderId = args.p_seconder ? String(args.p_seconder) : null;
    if (!moverId || !seconderId || moverId === seconderId) throw new ProcedureError("mover_invalid");
    const votesArg = args.p_votes;
    if (!votesArg || typeof votesArg !== "object" || Array.isArray(votesArg)) throw new ProcedureError("votes_invalid");
    const voteChoices = new Set(["yes", "no", "abstain", "absent"]);
    const entries = Object.entries(votesArg as Record<string, unknown>);
    for (const [userId, choice] of entries) {
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId) || !voteChoices.has(String(choice))) {
        throw new ProcedureError("votes_invalid");
      }
    }
    const vote = await actor.db.orm.portal.BoardMinutesVote.create({
      tenantId: meeting.tenantId,
      meetingId: meeting.id,
      version: meeting.minutesVersion,
      votedOn,
      motion,
      moverId,
      seconderId,
      result,
      recordedById: actor.actorId,
    });
    for (const [userId, choice] of entries) {
      await actor.db.orm.portal.BoardMinutesVoteMember.create({
        voteId: vote.id,
        userId,
        vote: String(choice),
      });
    }
    if (result === "passed") {
      const version = await actor.db.orm.portal.BoardMinutesVersion.where((row) =>
        and(row.meetingId.eq(meeting.id), row.version.eq(meeting.minutesVersion)),
      ).first();
      if (version) {
        await actor.db.orm.portal.BoardMinutesVersion.where((row) => row.id.eq(version.id)).update({
          approvedOn: votedOn,
          approvedById: actor.actorId,
          approvedRecordedAt: new Date(),
        });
      }
      await actor.db.orm.portal.BoardMeeting.where((row) => row.id.eq(meeting.id)).update({
        minutesApproved: true,
        rowVersion: meeting.rowVersion + 1,
        updatedById: actor.actorId,
      });
    } else {
      await actor.db.orm.portal.BoardMeeting.where((row) => row.id.eq(meeting.id)).update({
        rowVersion: meeting.rowVersion + 1,
        updatedById: actor.actorId,
      });
    }
    await actor.db.orm.portal.BoardMeetingHistory.create({
      tenantId: meeting.tenantId,
      meetingId: meeting.id,
      action: "vote_recorded",
      details: { vote_id: vote.id, version: meeting.minutesVersion, voted_on: votedOn, result } as never,
      changedById: actor.actorId,
    });
    return vote.id;
  },
  review_people: aggregateHandlers.review_people,
  set_feedback_status: async (actorId, args) => {
    const actor = await context(actorId);
    requireAdmin(actor);
    const tenantId = requireTenant(actor);
    const id = String(args.p_id ?? "");
    await actor.db.orm.portal.PortalFeedback.where((row) => and(row.id.eq(id), row.tenantId.eq(tenantId))).update({
      status: String(args.p_status ?? "new"),
    });
    return null;
  },
  set_feedback_issue: async (actorId, args) => {
    const actor = await context(actorId);
    requireAdmin(actor);
    const tenantId = requireTenant(actor);
    const id = String(args.p_id ?? "");
    await actor.db.orm.portal.PortalFeedback.where((row) => and(row.id.eq(id), row.tenantId.eq(tenantId))).update({
      issueNumber: integer(args.p_issue),
    });
    return null;
  },
  set_final_pdf: async (actorId) => {
    const actor = await context(actorId);
    requireAdmin(actor);
    return null;
  },
};
