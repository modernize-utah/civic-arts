import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { getDb } from "../../../../packages/db/src/index.ts";
import { ProcedureError, callProcedure, procedureNames } from "../../../../packages/portal-data/src/procedures.ts";

const db = getDb();

async function adminFixture() {
  const tenant = await db.orm.platform.Tenant.where((row) => row.slug.eq("civic-check")).first();
  const role = await db.orm.platform.Role.where((row) => row.code.eq("ADMIN")).first();
  assert.ok(tenant && role, "local civic-check tenant and ADMIN role are required");
  const id = randomUUID();
  const email = `procedure-${id.slice(0, 8)}@example.com`;
  await db.orm.auth.User.create({ id, name: "Procedure Admin", email });
  await db.orm.platform.TenantMembership.create({ userId: id, tenantId: tenant.id, roleId: role.id });
  return {
    id,
    async cleanup() {
      const groups = await db.orm.portal.PersonOnboardingGroup.where((row) => row.userId.eq(id)).all();
      for (const group of groups) await db.orm.portal.PersonOnboardingGroup.where((row) => row.id.eq(group.id)).delete();
      const completions = await db.orm.portal.OnboardingCompletion.where((row) => row.userId.eq(id)).all();
      for (const completion of completions) await db.orm.portal.OnboardingCompletion.where((row) => row.id.eq(completion.id)).delete();
      const owned = await db.orm.portal.OnboardingGroup.where((row) => row.tenantId.eq(tenant.id)).all();
      for (const group of owned.filter((row) => String(row.name).startsWith("Procedure group"))) {
        const links = await db.orm.portal.OnboardingGroupItem.where((row) => row.groupId.eq(group.id)).all();
        for (const link of links) await db.orm.portal.OnboardingGroupItem.where((row) => row.id.eq(link.id)).delete();
        await db.orm.portal.OnboardingGroup.where((row) => row.id.eq(group.id)).delete();
      }
      const items = await db.orm.portal.OnboardingItem.where((row) => row.tenantId.eq(tenant.id)).all();
      for (const item of items.filter((row) => String(row.name).startsWith("Procedure item"))) {
        await db.orm.portal.OnboardingItem.where((row) => row.id.eq(item.id)).delete();
      }
      const ticks = await db.orm.platform.LaunchTick.where((row) => row.tenantId.eq(tenant.id)).all();
      for (const tick of ticks.filter((row) => row.stepKey === "procedure-step")) {
        await db.orm.platform.LaunchTick.where((row) => row.id.eq(tick.id)).delete();
      }
      const sessions = await db.orm.platform.ViewAsSession.where((row) => row.adminId.eq(id)).all();
      for (const session of sessions) await db.orm.platform.ViewAsSession.where((row) => row.id.eq(session.id)).delete();
      const standIns = await db.orm.auth.User.where((row) => row.standInForId.eq(id)).all();
      for (const standIn of standIns) {
        const profiles = await db.orm.platform.UserProfile.where((row) => row.userId.eq(standIn.id)).all();
        for (const profile of profiles) await db.orm.platform.UserProfile.where((row) => row.id.eq(profile.id)).delete();
        await db.orm.auth.User.where((row) => row.id.eq(standIn.id)).delete();
      }
      const viewRoles = (await db.orm.platform.Role.where((row) => row.tenantId.eq(tenant.id)).all()).filter((role) => role.code.startsWith("view-"));
      for (const role of viewRoles) await db.orm.platform.Role.where((row) => row.id.eq(role.id)).delete();
      const viewOrgs = (await db.orm.platform.Organization.where((row) => row.tenantId.eq(tenant.id)).all()).filter((org) => String(org.name).startsWith("View Org "));
      for (const org of viewOrgs) {
        const memberships = await db.orm.platform.OrganizationMembership.where((row) => row.organizationId.eq(org.id)).all();
        for (const membership of memberships) await db.orm.platform.OrganizationMembership.where((row) => row.id.eq(membership.id)).delete();
        await db.orm.platform.Organization.where((row) => row.id.eq(org.id)).delete();
      }
      const orgs = await db.orm.platform.Organization.where((row) => row.tenantId.eq(tenant.id)).all();
      for (const org of orgs.filter((row) => row.shortName === "porg")) {
        await db.orm.platform.Organization.where((row) => row.id.eq(org.id)).delete();
      }
      await db.orm.platform.TenantMembership.where((row) => row.userId.eq(id)).delete();
      await db.orm.platform.UserProfile.where((row) => row.userId.eq(id)).delete();
      await db.orm.auth.User.where((row) => row.id.eq(id)).delete();
    },
  };
}

test("profile answers, theme, launch, view-as, and onboarding write through the shared schema", async () => {
  const actor = await adminFixture();
  try {
    const saved = await callProcedure(actor.id, "set_profile", {
      p_person: actor.id,
      p_bio: "Paints",
      p_day_job: "Teacher",
      p_why_arts: "Community",
      p_fun_fact: "Viola",
    });
    assert.ok(saved);
    await assert.rejects(
      callProcedure(actor.id, "set_profile", { p_person: actor.id, p_bio: "Changed", p_expected: "2000-01-01T00:00:00.000Z" }),
      (error) => error instanceof ProcedureError && error.message === "conflict",
    );
    const cards = await callProcedure(actor.id, "profile_cards", { p_person: actor.id });
    assert.equal(cards[0].bio, "Paints");
    assert.equal(cards[0].day_job, "Teacher");

    assert.equal(await callProcedure(actor.id, "set_my_theme", { p_theme: "dark" }), "dark");
    const profile = await db.orm.platform.UserProfile.where((row) => row.userId.eq(actor.id)).first();
    assert.equal(profile.preferenceTheme, "dark");

    await callProcedure(actor.id, "tick_launch_step", { p_key: "procedure-step" });
    await assert.rejects(callProcedure(actor.id, "tick_launch_step", { p_key: "procedure-step" }), (error) => error.message === "already_ticked");
    const facts = await callProcedure(actor.id, "launch_facts", {});
    assert.ok(facts.some((row) => row.key === "procedure-step"));
    await callProcedure(actor.id, "untick_launch_step", { p_key: "procedure-step", p_reason: "Recheck" });

    const other = randomUUID();
    const tenantForView = await db.orm.platform.Tenant.where((row) => row.slug.eq("civic-check")).first();
    const viewOrg = await db.orm.platform.Organization.create({
      tenantId: tenantForView.id,
      name: `View Org ${other.slice(0, 8)}`,
      shortName: `v${other.slice(0, 6)}`,
      slug: `view-org-${other.slice(0, 8)}`,
      kind: "ao",
    });
    const viewRole = await db.orm.platform.Role.create({
      tenantId: tenantForView.id,
      code: `view-${other.slice(0, 8)}`,
      name: "Viewer",
      scope: "organization",
    });
    await db.orm.auth.User.create({ id: other, name: "Other Person", email: `other-${other.slice(0, 8)}@example.com` });
    await callProcedure(actor.id, "set_profile", { p_person: other, p_bio: "Acts" });
    await db.orm.platform.OrganizationMembership.create({
      tenantId: tenantForView.id,
      userId: other,
      organizationId: viewOrg.id,
      roleId: viewRole.id,
      startsOn: "2026-12-01",
    });
    await assert.rejects(callProcedure(actor.id, "start_view_as_person", { p_person: actor.id }), (error) => error.message === "self");
    const session = await callProcedure(actor.id, "start_view_as_person", { p_person: other });
    assert.equal(session.label, "Other Person");
    assert.equal(session.writable, false);
    const { loadAccess } = await import("../../../../packages/portal-data/src/directory.ts");
    const viewing = await loadAccess(actor.id);
    assert.equal(viewing.viewing.mode, "person");
    assert.equal(viewing.person_id, other);
    assert.equal(viewing.is_admin, false);
    assert.equal((await callProcedure(actor.id, "stop_view_as", { p_reason: "stopped" })).stopped, 1);
    const roleView = await callProcedure(actor.id, "start_view_as_role", { p_role: viewRole.id, p_org: viewOrg.id, p_position: null });
    assert.equal(roleView.label, `Viewer in ${viewOrg.shortName}`);
    const asRole = await loadAccess(actor.id);
    assert.equal(asRole.viewing.mode, "role");
    assert.equal(asRole.is_admin, false);
    assert.equal(asRole.memberships[0].role, "Viewer");
    if (!roleView.writable) {
      await assert.rejects(callProcedure(actor.id, "set_my_theme", { p_theme: "light" }), (error) => error.message === "view_as_read_only");
    }
    await callProcedure(actor.id, "stop_view_as", { p_reason: "stopped" });
    const otherCards = await callProcedure(actor.id, "profile_cards", { p_person: other });
    assert.equal(otherCards[0].organizations[0].short_name, viewOrg.shortName);
    assert.equal(otherCards[0].bio, "Acts");
    const viewSessions = await db.orm.platform.ViewAsSession.where((row) => row.adminId.eq(actor.id)).all();
    for (const session of viewSessions) await db.orm.platform.ViewAsSession.where((row) => row.id.eq(session.id)).delete();
    const otherMemberships = await db.orm.platform.OrganizationMembership.where((row) => row.userId.eq(other)).all();
    for (const membership of otherMemberships) await db.orm.platform.OrganizationMembership.where((row) => row.id.eq(membership.id)).delete();
    await db.orm.platform.UserProfile.where((row) => row.userId.eq(other)).delete();
    await db.orm.auth.User.where((row) => row.id.eq(other)).delete();
    await db.orm.platform.Role.where((row) => row.id.eq(viewRole.id)).delete();
    await db.orm.platform.Organization.where((row) => row.id.eq(viewOrg.id)).delete();

    const tenant = await db.orm.platform.Tenant.where((row) => row.slug.eq("civic-check")).first();
    const item = await db.orm.portal.OnboardingItem.create({ tenantId: tenant.id, name: "Procedure item" });
    const group = await callProcedure(actor.id, "save_onboarding_group", { p_name: "Procedure group", p_items: [item.id], p_active: true });
    assert.equal(group.name, "Procedure group");
    let org = await db.orm.platform.Organization.where((row) => row.tenantId.eq(group.tenantId)).first();
    if (!org) {
      org = await db.orm.platform.Organization.create({ tenantId: group.tenantId, name: "Procedure Org", shortName: "porg", slug: "procedure-org", kind: "group" });
    }
    {
      const assignment = await callProcedure(actor.id, "assign_onboarding_group", { p_person: actor.id, p_group: group.id, p_organization: org.id });
      const done = await callProcedure(actor.id, "mark_onboarding_done", { p_person: actor.id, p_item: item.id, p_done_on: "2026-12-09" });
      await callProcedure(actor.id, "undo_onboarding", { p_completion: done.id });
      await callProcedure(actor.id, "remove_onboarding_group", { p_assignment: assignment.id });
    }
    await assert.rejects(callProcedure(null, "set_profile", { p_person: actor.id, p_bio: "Nope" }), (error) => error.message === "not_allowed");
    assert.equal(await callProcedure(actor.id, "not_a_real_procedure", {}), undefined);
  } finally {
    await actor.cleanup();
  }
});

test("check-ins, services, reminders, and fishbone boards follow the shared-schema rules", async () => {
  const actor = await adminFixture();
  const tenant = await db.orm.platform.Tenant.where((row) => row.slug.eq("civic-check")).first();
  const organization = await db.orm.platform.Organization.create({ tenantId: tenant.id, name: "Procedure AO", shortName: "pao", slug: "procedure-ao", kind: "ao" });
  const created = [];
  try {
    for (const key of ["reports.enter", "reports.submit"]) {
      if (!(await db.orm.platform.Permission.where((row) => row.key.eq(key)).first())) {
        await db.orm.platform.Permission.create({ key, description: key });
      }
    }
    const role = await db.orm.platform.Role.create({ tenantId: tenant.id, code: `enter-${actor.id.slice(0, 8)}`, name: "Report editor" });
    created.push(role.id);
    for (const permissionKey of ["reports.enter", "reports.submit"]) {
      await db.orm.platform.RolePermission.create({ roleId: role.id, permissionKey, allowed: true });
    }
    await db.orm.platform.OrganizationMembership.create({
      tenantId: tenant.id,
      userId: actor.id,
      organizationId: organization.id,
      roleId: role.id,
      startsOn: "2026-12-01",
    });

    const saved = await callProcedure(actor.id, "save_checkin_answer", {
      p_org: organization.id, p_year: 2026, p_month: 12, p_question: "story", p_body: "Opening night", p_expected: 0,
    });
    assert.equal(saved.body, "Opening night");
    assert.equal(saved.row_version, 1);
    await assert.rejects(
      callProcedure(actor.id, "save_checkin_answer", {
        p_org: organization.id, p_year: 2026, p_month: 12, p_question: "story", p_body: "Changed", p_expected: 0,
      }),
      (error) => error.message === "checkin_conflict",
    );
    await assert.rejects(
      callProcedure(actor.id, "submit_checkin", { p_org: organization.id, p_year: 2026, p_month: 12, p_confirm_empty: false }),
      (error) => error.message === "empty_answers",
    );
    await callProcedure(actor.id, "submit_checkin", { p_org: organization.id, p_year: 2026, p_month: 12, p_confirm_empty: true });
    await assert.rejects(
      callProcedure(actor.id, "save_checkin_answer", {
        p_org: organization.id, p_year: 2026, p_month: 12, p_question: "story", p_body: "Late", p_expected: 1,
      }),
      (error) => error.message === "checkin_locked",
    );
    await callProcedure(actor.id, "reopen_checkin", { p_org: organization.id, p_year: 2026, p_month: 12, p_reason: "Fix the story" });

    const clientId = await callProcedure(actor.id, "save_service_client", { p_name: "Clocked In", p_public: true });
    await callProcedure(actor.id, "add_service_domain", { p_id: clientId, p_host: "clocked.example" });
    await assert.rejects(
      callProcedure(actor.id, "add_service_redirect", { p_id: clientId, p_uri: "http://clocked.example/callback" }),
      (error) => error.message === "bad_url",
    );
    await callProcedure(actor.id, "add_service_redirect", { p_id: clientId, p_uri: "https://clocked.example/callback" });
    await callProcedure(actor.id, "revoke_service_client", { p_id: clientId });

    const version = await callProcedure(actor.id, "save_reminder_settings", {
      p_expected: 1,
      p_values: { emails_on: true, annual_on: true, weekly_day: 1, dev_test_list: ["procedure@example.com"] },
    });
    assert.equal(version, 2);
    const slug = await callProcedure(actor.id, "fishbone_new_board", {});
    assert.equal(slug.length, 8);

    const year = await callProcedure(actor.id, "save_report_year", { p_year: 2026, p_opens_at: "2026-01-01T00:00:00.000Z", p_deadline_at: "2026-06-01T00:00:00.000Z" });
    assert.ok(year);
    await callProcedure(actor.id, "save_report_question", { p_year: 2026, p_key: "q01", p_section: "reflection", p_prompt: "What happened?", p_answer_type: "text" });
    const answer = await callProcedure(actor.id, "save_report_answer", {
      p_org: organization.id, p_year: 2026, p_key: "q01", p_value: { text: "A full season" }, p_expected: 0,
    });
    assert.equal(answer.text_value, "A full season");
    assert.ok(procedureNames().includes("save_checkin_answer"));
    assert.ok(procedureNames().includes("fishbone_new_board"));
  } finally {
    const boards = await db.orm.portal.FishboneBoard.where((row) => row.tenantId.eq(tenant.id)).all();
    for (const board of boards.filter((row) => row.slug.length === 8)) await db.orm.portal.FishboneBoard.where((row) => row.id.eq(board.id)).delete();
    const clients = await db.orm.platform.ServiceClient.where((row) => row.tenantId.eq(tenant.id)).all();
    for (const client of clients.filter((row) => row.name === "Clocked In")) {
      await db.orm.platform.ServiceDomain.where((row) => row.clientId.eq(client.id)).delete();
      await db.orm.platform.ServiceRedirectUri.where((row) => row.clientId.eq(client.id)).delete();
      await db.orm.platform.ServiceClient.where((row) => row.id.eq(client.id)).delete();
    }
    const reports = await db.orm.portal.AnnualReport.where((row) => row.organizationId.eq(organization.id)).all();
    for (const report of reports) {
      const answers = await db.orm.portal.ReportAnswer.where((row) => row.reportId.eq(report.id)).all();
      for (const answer of answers) {
        const history = await db.orm.portal.ReportAnswerHistory.where((row) => row.answerId.eq(answer.id)).all();
        for (const row of history) await db.orm.portal.ReportAnswerHistory.where((item) => item.id.eq(row.id)).delete();
        await db.orm.portal.ReportAnswer.where((row) => row.id.eq(answer.id)).delete();
      }
      const events = await db.orm.portal.AnnualReportEvent.where((row) => row.reportId.eq(report.id)).all();
      for (const event of events) await db.orm.portal.AnnualReportEvent.where((row) => row.id.eq(event.id)).delete();
      await db.orm.portal.AnnualReport.where((row) => row.id.eq(report.id)).delete();
    }
    const questions = await db.orm.portal.ReportQuestion.where((row) => row.key.eq("q01")).all();
    for (const question of questions) await db.orm.portal.ReportQuestion.where((row) => row.id.eq(question.id)).delete();
    const years = await db.orm.portal.ReportYear.where((row) => row.tenantId.eq(tenant.id)).all();
    for (const year of years.filter((row) => row.year === 2026)) {
      await db.orm.portal.ReportYear.where((row) => row.id.eq(year.id)).update({ updatedById: null });
      await db.orm.portal.ReportYear.where((row) => row.id.eq(year.id)).delete();
    }
    const checkins = await db.orm.portal.MonthlyCheckin.where((row) => row.organizationId.eq(organization.id)).all();
    for (const checkin of checkins) {
      const answers = await db.orm.portal.CheckinAnswer.where((row) => row.checkinId.eq(checkin.id)).all();
      for (const answer of answers) {
        const history = await db.orm.portal.CheckinAnswerHistory.where((row) => row.answerId.eq(answer.id)).all();
        for (const row of history) await db.orm.portal.CheckinAnswerHistory.where((item) => item.id.eq(row.id)).delete();
        await db.orm.portal.CheckinAnswer.where((row) => row.id.eq(answer.id)).delete();
      }
      const events = await db.orm.portal.CheckinEvent.where((row) => row.checkinId.eq(checkin.id)).all();
      for (const event of events) await db.orm.portal.CheckinEvent.where((row) => row.id.eq(event.id)).delete();
      await db.orm.portal.MonthlyCheckin.where((row) => row.id.eq(checkin.id)).delete();
    }
    await db.orm.platform.OrganizationMembership.where((row) => row.organizationId.eq(organization.id)).delete();
    for (const roleId of created) {
      await db.orm.platform.RolePermission.where((row) => row.roleId.eq(roleId)).delete();
      await db.orm.platform.Role.where((row) => row.id.eq(roleId)).delete();
    }
    await db.orm.platform.Organization.where((row) => row.id.eq(organization.id)).delete();
    const ticks = await db.orm.portal.ReminderTick.where((row) => row.tenantId.eq(tenant.id)).all();
    for (const tick of ticks) await db.orm.portal.ReminderTick.where((row) => row.id.eq(tick.id)).delete();
    const logs = await db.orm.portal.ReminderLog.where((row) => row.tenantId.eq(tenant.id)).all();
    for (const log of logs) await db.orm.portal.ReminderLog.where((row) => row.id.eq(log.id)).delete();
    await db.orm.portal.ReminderSetting.where((row) => row.tenantId.eq(tenant.id)).delete();
    await actor.cleanup();
  }
});

test("volunteer totals read Time Track time entries and refuse a file import", async () => {
  const actor = await adminFixture();
  const tenant = await db.orm.platform.Tenant.where((row) => row.slug.eq("civic-check")).first();
  const organization = await db.orm.platform.Organization.create({
    tenantId: tenant.id,
    name: `Volunteer Org ${actor.id.slice(0, 8)}`,
    shortName: `vh${actor.id.slice(0, 6)}`,
    slug: `volunteer-org-${actor.id.slice(0, 8)}`,
    kind: "ao",
  });
  const category = await db.orm.timetrack.TaskCategory.create({ tenantId: tenant.id, name: `Rehearsal ${actor.id.slice(0, 8)}` });
  const project = await db.orm.timetrack.Project.create({
    tenantId: tenant.id,
    organizationId: organization.id,
    ownerUserId: actor.id,
    title: `Show ${actor.id.slice(0, 8)}`,
    accessType: "Organization",
  });
  const paid = await db.orm.timetrack.HourlyRate.create({
    tenantId: tenant.id,
    type: "Professional",
    name: `Staff ${actor.id.slice(0, 8)}`,
    perHourRate: 20,
  });
  const volunteer = await db.orm.timetrack.UserTimeEntry.create({
    tenantId: tenant.id,
    userId: actor.id,
    enteredByUserId: actor.id,
    organizationId: organization.id,
    mode: "Duration",
    durationMinutes: 90,
    occurredOn: "2026-06-15",
    projectId: project.id,
    taskCategoryId: category.id,
  });
  const staff = await db.orm.timetrack.UserTimeEntry.create({
    tenantId: tenant.id,
    userId: actor.id,
    enteredByUserId: actor.id,
    organizationId: organization.id,
    mode: "Duration",
    durationMinutes: 60,
    occurredOn: "2026-06-15",
    hourlyRateId: paid.id,
    hourlyRate: 20,
  });
  const group = await db.orm.timetrack.CollectiveTimeEntry.create({
    tenantId: tenant.id,
    recordedByUserId: actor.id,
    organizationId: organization.id,
    startedAt: new Date("2026-06-16T18:00:00.000Z"),
    endedAt: new Date("2026-06-16T18:30:00.000Z"),
    participantCount: 4,
    projectId: project.id,
    taskCategoryId: category.id,
  });
  try {
    const totals = await callProcedure(actor.id, "volunteer_totals", {
      p_org: organization.id,
      p_from: "2026-01-01",
      p_to: "2026-12-31",
    });
    assert.equal(totals.imported, true);
    assert.equal(totals.hours, 2);
    assert.equal(totals.entries, 2);
    assert.equal(totals.unique_volunteers, 1);
    assert.equal(totals.by_category[0].name, `Rehearsal ${actor.id.slice(0, 8)}`);
    const entries = await callProcedure(actor.id, "volunteer_entries", {
      p_org: organization.id,
      p_from: "2026-01-01",
      p_to: "2026-12-31",
    });
    assert.equal(entries.length, 2);
    await assert.rejects(callProcedure(actor.id, "import_volunteer_hours", {}), (error) => error.message === "recorded_in_timetrack");
  } finally {
    await db.orm.timetrack.UserTimeEntry.where((row) => row.id.eq(volunteer.id)).delete();
    await db.orm.timetrack.UserTimeEntry.where((row) => row.id.eq(staff.id)).delete();
    await db.orm.timetrack.CollectiveTimeEntry.where((row) => row.id.eq(group.id)).delete();
    await db.orm.timetrack.Project.where((row) => row.id.eq(project.id)).delete();
    await db.orm.timetrack.TaskCategory.where((row) => row.id.eq(category.id)).delete();
    await db.orm.timetrack.HourlyRate.where((row) => row.id.eq(paid.id)).delete();
    await db.orm.platform.Organization.where((row) => row.id.eq(organization.id)).delete();
    await actor.cleanup();
  }
});
