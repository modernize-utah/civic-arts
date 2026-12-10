import { randomBytes } from "node:crypto";
import { and } from "@prisma/orm-postgres/orm-client";
import { aggregateHandlers } from "./aggregates";
import type { Actor, Handler, Row } from "./procedure-context";
import { ProcedureError, blank, context, integer, organizationFor, requireAdmin, requireReports, requireTenant, today } from "./procedure-context";

const textFields = new Set(["mission", "privacy", "ai"]);

async function saveOrgProfile(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const organization = await organizationFor(actor, String(args.p_org ?? ""));
  const field = String(args.p_field ?? "");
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
    : await actor.db.orm.platform.OrgProfile.create({ organizationId: organization.id, tenantId: organization.tenantId, ...(patch as object) } as never);
  return { version: version + 1, updated_at: saved?.updatedAt ?? new Date(), text, doc };
}

async function addOrgDocument(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const organization = await organizationFor(actor, String(args.p_org ?? ""));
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
  await organizationFor(actor, document.organizationId);
  await actor.db.orm.platform.OrgDocument.where((row) => row.id.eq(document.id)).update({ removedAt: new Date(), removedById: actor.actorId });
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
    return actor.db.orm.portal.ProgramItem.create({ tenantId: organization.tenantId, organizationId: organization.id, ...fields, createdById: actor.actorId });
  }
  return actor.db.orm.portal.ProgramItem.where((row) => row.id.eq(id)).update(fields);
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
  if (!batch || batch.status !== "previewed") throw new ProcedureError("conflict");
  await actor.db.orm.platform.ImportBatch.where((row) => row.id.eq(batch.id)).update({ status: "committed", finishedAt: new Date(), finishedById: actor.actorId });
  return { id: batch.id, added: batch.rowCount ?? 0 };
}

async function cancelContactImport(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const batch = await actor.db.orm.platform.ImportBatch.where((row) => row.id.eq(String(args.p_batch ?? ""))).first();
  if (!batch) throw new ProcedureError("not_found");
  await actor.db.orm.platform.ImportBatch.where((row) => row.id.eq(batch.id)).update({ status: "cancelled", finishedAt: new Date(), finishedById: actor.actorId });
  return null;
}

function empty(name: string): Handler {
  return async (actorId) => {
    await context(actorId);
    return name.endsWith("_on") || name.startsWith("sees_") || name.endsWith("_locked") ? false : [];
  };
}

export const catalogHandlers: Record<string, Handler> = {
  save_org_profile: saveOrgProfile,
  org_profile_access: async (actorId, args) => {
    const actor = await context(actorId);
    const organization = await organizationFor(actor, String(args.p_org ?? ""));
    return { can_edit: actor.isAdmin, organization_id: organization.id };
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
    const production = await actor.db.orm.portal.Production.create({ tenantId: organization.tenantId, organizationId: organization.id, name, createdById: actor.actorId });
    return production.id;
  },
  rename_production: async (actorId, args) => {
    const actor = await context(actorId);
    const name = blank(args.p_name);
    if (!name) throw new ProcedureError("name_required");
    await actor.db.orm.portal.Production.where((row) => row.id.eq(String(args.p_production ?? ""))).update({ name });
    return null;
  },
  remove_production: async (actorId, args) => {
    const actor = await context(actorId);
    const reason = blank(args.p_reason);
    if (!reason) throw new ProcedureError("reason_required");
    await actor.db.orm.portal.Production.where((row) => row.id.eq(String(args.p_production ?? ""))).update({ removedAt: new Date(), removedById: actor.actorId, removedReason: reason });
    return null;
  },
  add_program_item: async (actorId, args) => (await programItem(await context(actorId), args))?.id,
  update_program_item: async (actorId, args) => programItem(await context(actorId), args, String(args.p_item ?? "")),
  remove_program_item: async (actorId, args) => {
    const actor = await context(actorId);
    await actor.db.orm.portal.ProgramItem.where((row) => row.id.eq(String(args.p_item ?? ""))).update({ removedAt: new Date(), removedById: actor.actorId, removedReason: blank(args.p_reason) });
    return null;
  },
  set_program_item_cancelled: async (actorId, args) => {
    const actor = await context(actorId);
    await actor.db.orm.portal.ProgramItem.where((row) => row.id.eq(String(args.p_item ?? ""))).update({
      cancelledAt: args.p_cancelled === false ? null : new Date(),
      cancelledById: actor.actorId,
    });
    return null;
  },
  find_program_item: async (actorId, args) => {
    const actor = await context(actorId);
    return actor.db.orm.portal.ProgramItem.where((row) => row.id.eq(String(args.p_item ?? ""))).first();
  },
  program_item_locked: async (actorId, args) => {
    const actor = await context(actorId);
    const item = await actor.db.orm.portal.ProgramItem.where((row) => row.id.eq(String(args.p_item ?? ""))).first();
    return Boolean(item?.removedAt);
  },
  add_season_event: async (actorId, args) => {
    const actor = await context(actorId);
    const tenantId = requireTenant(actor);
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
    await actor.db.orm.portal.SeasonEvent.where((row) => row.id.eq(String(args.p_event ?? ""))).update({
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
    await actor.db.orm.portal.SeasonEvent.where((row) => row.id.eq(String(args.p_event ?? ""))).update({ removedAt: new Date(), removedById: actor.actorId, removedReason: blank(args.p_reason) });
    return null;
  },
  set_season_event_status: async (actorId, args) => {
    const actor = await context(actorId);
    const status = String(args.p_status ?? "");
    if (!["tentative", "confirmed", "cancelled"].includes(status)) throw new ProcedureError("status_invalid");
    await actor.db.orm.portal.SeasonEvent.where((row) => row.id.eq(String(args.p_event ?? ""))).update({ status, updatedById: actor.actorId });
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
    const event = await actor.db.orm.portal.SeasonEvent.where((row) => row.id.eq(String(args.p_event ?? ""))).first();
    if (!event) throw new ProcedureError("not_found");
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
      if (!current || current.rowVersion !== (integer(args.p_expected) ?? current.rowVersion)) throw new ProcedureError("form_conflict");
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
    const existing = await actor.db.orm.portal.BudgetApproval.where((row) => and(row.organizationId.eq(organization.id), row.periodId.eq(String(args.p_period ?? "")))).all();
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
    throw new ProcedureError("recorded_in_voluntime");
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
  replace_enrollment_counts: async (actorId) => {
    await context(actorId);
    return null;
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
    await requireReports(actor, String(args.p_org ?? ""), "submit");
    return { submitted: true };
  },
  reopen_report: async (actorId, args) => {
    const actor = await context(actorId);
    requireAdmin(actor);
    if (!blank(args.p_reason)) throw new ProcedureError("reason_required");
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
    const yearRow = await actor.db.orm.portal.ReportYear.where((row) => and(row.tenantId.eq(organization.tenantId), row.year.eq(year))).first();
    if (!yearRow) throw new ProcedureError("not_found");
    const report = await actor.db.orm.portal.AnnualReport.where((row) => and(row.organizationId.eq(organization.id), row.yearId.eq(yearRow.id))).first();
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
    await actor.db.orm.portal.ReportComment.where((row) => row.id.eq(comment.id)).update({ body: blank(args.p_body) || comment.body, rowVersion: comment.rowVersion + 1 });
    return null;
  },
  resolve_report_comment: async (actorId, args) => {
    const actor = await context(actorId);
    requireAdmin(actor);
    await actor.db.orm.portal.ReportComment.where((row) => row.id.eq(String(args.p_comment ?? args.p_id ?? ""))).update({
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
  save_board_place: async (actorId) => {
    await context(actorId);
    return null;
  },
  save_board_results: async (actorId, args) => {
    const actor = await context(actorId);
    requireAdmin(actor);
    await actor.db.orm.portal.AnnualReport.where((row) => row.organizationId.eq(String(args.p_org ?? ""))).update({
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
  record_minutes_vote: async (actorId) => {
    await context(actorId);
    return null;
  },
  review_people: aggregateHandlers.review_people,
  set_feedback_status: async (actorId, args) => {
    const actor = await context(actorId);
    requireAdmin(actor);
    await actor.db.orm.portal.PortalFeedback.where((row) => row.id.eq(String(args.p_id ?? ""))).update({ status: String(args.p_status ?? "new") });
    return null;
  },
  set_feedback_issue: async (actorId, args) => {
    const actor = await context(actorId);
    requireAdmin(actor);
    await actor.db.orm.portal.PortalFeedback.where((row) => row.id.eq(String(args.p_id ?? ""))).update({ issueNumber: integer(args.p_issue) });
    return null;
  },
  set_final_pdf: async (actorId) => {
    const actor = await context(actorId);
    requireAdmin(actor);
    return null;
  },
};
