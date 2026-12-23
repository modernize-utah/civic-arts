import { and } from "@prisma/orm-postgres/orm-client";
import { catalogHandlers } from "./catalog";
import { checkinHandlers } from "./checkins";
import { reminderHandlers } from "./reminders";
import { reportHandlers } from "./reports";
import { serviceHandlers } from "./services";
import type { Database, Handler, Row } from "./procedure-context";
import { ProcedureError, blank, context, requireAdmin, requireTenant, sameInstant } from "./procedure-context";
import { activeView, startViewAs, stopViewAs } from "./view-as";

export { ProcedureError } from "./procedure-context";

const themes = new Set(["device", "light", "dark"]);

async function ensureProfile(db: Database, userId: string, actorId: string) {
  const existing = await db.orm.platform.UserProfile.where((row) => row.userId.eq(userId)).first();
  if (existing) return existing;
  const user = await db.orm.auth.User.where((row) => row.id.eq(userId)).first();
  if (!user) throw new ProcedureError("not_allowed", "42501");
  const parts = String(user.name || "Member")
    .trim()
    .split(/\s+/);
  return db.orm.platform.UserProfile.create({
    userId,
    firstName: parts[0] || "Member",
    lastName: parts.slice(1).join(" ") || "Member",
    displayName: user.name,
    updatedById: actorId,
  });
}

async function setProfile(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const person = String(args.p_person ?? "");
  if (!person || (person !== actor.actorId && !actor.isAdmin)) throw new ProcedureError("not_allowed", "42501");
  const current = await actor.db.orm.platform.UserProfile.where((row) => row.userId.eq(person)).first();
  const expected = args.p_expected;
  if ((current && expected && !sameInstant(current.updatedAt, expected)) || (!current && expected)) {
    throw new ProcedureError("conflict");
  }
  const values = {
    bio: blank(args.p_bio),
    dayJob: blank(args.p_day_job),
    whyArts: blank(args.p_why_arts),
    funFact: blank(args.p_fun_fact),
    updatedById: actor.actorId,
  };
  if (!current) {
    const created = await ensureProfile(actor.db, person, actor.actorId);
    const saved = await actor.db.orm.platform.UserProfile.where((row) => row.id.eq(created.id)).update(values);
    return saved?.updatedAt ?? created.updatedAt;
  }
  const unchanged =
    (current.bio ?? null) === values.bio &&
    (current.dayJob ?? null) === values.dayJob &&
    (current.whyArts ?? null) === values.whyArts &&
    (current.funFact ?? null) === values.funFact;
  if (unchanged) return current.updatedAt;
  const saved = await actor.db.orm.platform.UserProfile.where((row) => row.userId.eq(person)).update(values);
  return saved?.updatedAt ?? current.updatedAt;
}

async function setProfilePhoto(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const person = String(args.p_person ?? "");
  const path = String(args.p_path ?? "");
  if (!person || (person !== actor.actorId && !actor.isAdmin)) throw new ProcedureError("not_allowed", "42501");
  if (!path.startsWith(`${person}/`)) throw new ProcedureError("photo_missing_file");
  const current = await ensureProfile(actor.db, person, actor.actorId);
  const removed = [current.pendingPhotoPath, actor.isAdmin ? current.photoPath : null].filter((item): item is string => Boolean(item));
  const values = actor.isAdmin
    ? {
        photoPath: path,
        pendingPhotoPath: null,
        pendingStatus: null,
        declineReason: null,
        photoReviewedById: actor.actorId,
        photoReviewedAt: new Date(),
        updatedById: actor.actorId,
      }
    : {
        pendingPhotoPath: path,
        pendingStatus: "waiting",
        declineReason: null,
        updatedById: actor.actorId,
      };
  await actor.db.orm.platform.UserProfile.where((row) => row.userId.eq(person)).update(values);
  return removed;
}

async function reviewProfilePhoto(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const person = String(args.p_person ?? "");
  const current = await actor.db.orm.platform.UserProfile.where((row) => row.userId.eq(person)).first();
  if (!current || current.pendingStatus !== "waiting") throw new ProcedureError("conflict");
  const removed: string[] = [];
  if (args.p_approve) {
    if (current.photoPath) removed.push(String(current.photoPath));
    await actor.db.orm.platform.UserProfile.where((row) => row.userId.eq(person)).update({
      photoPath: current.pendingPhotoPath,
      pendingPhotoPath: null,
      pendingStatus: null,
      declineReason: null,
      photoReviewedById: actor.actorId,
      photoReviewedAt: new Date(),
      updatedById: actor.actorId,
    });
  } else {
    await actor.db.orm.platform.UserProfile.where((row) => row.userId.eq(person)).update({
      pendingStatus: "declined",
      declineReason: blank(args.p_reason),
      photoReviewedById: actor.actorId,
      photoReviewedAt: new Date(),
      updatedById: actor.actorId,
    });
  }
  return removed;
}

async function removeProfilePhoto(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const person = String(args.p_person ?? "");
  if (!person || (person !== actor.actorId && !actor.isAdmin)) throw new ProcedureError("not_allowed", "42501");
  const current = await actor.db.orm.platform.UserProfile.where((row) => row.userId.eq(person)).first();
  if (!current) return [];
  await actor.db.orm.platform.UserProfile.where((row) => row.userId.eq(person)).update({
    photoPath: null,
    pendingPhotoPath: null,
    pendingStatus: null,
    declineReason: null,
    updatedById: actor.actorId,
  });
  return [current.photoPath, current.pendingPhotoPath].filter((item): item is string => Boolean(item));
}

async function cardOrganizations(actor: Awaited<ReturnType<typeof context>>, userId: string) {
  const memberships = await actor.db.orm.platform.OrganizationMembership.where((row) => row.userId.eq(userId)).all();
  const organizations: { id: string; name: string; short_name: string; slug: string; role: string }[] = [];
  const on = new Date().toISOString().slice(0, 10);
  for (const membership of memberships) {
    if (membership.suspendedAt) continue;
    const starts = String(membership.startsOn).slice(0, 10);
    const ends = membership.endsOn ? String(membership.endsOn).slice(0, 10) : null;
    if (starts > on || (ends && ends < on)) continue;
    const organization = await actor.db.orm.platform.Organization.where((row) => row.id.eq(membership.organizationId)).first();
    const role = await actor.db.orm.platform.Role.where((row) => row.id.eq(membership.roleId)).first();
    if (!organization?.active || !role) continue;
    organizations.push({ id: organization.id, name: String(organization.name), short_name: organization.shortName, slug: String(organization.slug), role: role.name });
  }
  return organizations;
}

async function profileListed(actor: Awaited<ReturnType<typeof context>>, userId: string) {
  const user = await actor.db.orm.auth.User.where((row) => row.id.eq(userId)).first();
  if (!user || user.standInForId) return false;
  const allowed = await actor.db.orm.platform.AllowedEmail.where((row) => row.userId.eq(userId)).all();
  if (!allowed.some((row) => !row.revokedAt)) return false;
  return (await cardOrganizations(actor, userId)).length > 0;
}

async function profileCards(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const person = args.p_person ? String(args.p_person) : null;
  const profiles = await actor.db.orm.platform.UserProfile.all();
  const rows: {
    person_id: string;
    display_name: string;
    is_sample: boolean;
    organizations: { id: string; name: string; short_name: string; slug: string; role: string }[];
    photo_path: string | null;
    bio: string | null;
    day_job: string | null;
    why_arts: string | null;
    fun_fact: string | null;
    pending_photo_path: string | null;
    pending_status: string | null;
    decline_reason: string | null;
    updated_at: Date | null;
  }[] = [];
  for (const profile of profiles) {
    if (person && profile.userId !== person) continue;
    const self = profile.userId === actor.actorId;
    const listed = await profileListed(actor, profile.userId);
    if (!self && !listed && !(actor.isAdmin && person)) continue;
    const user = await actor.db.orm.auth.User.where((row) => row.id.eq(profile.userId)).first();
    if (!user || (user.standInForId && !self)) continue;
    const visible = actor.isAdmin || self;
    rows.push({
      person_id: profile.userId,
      display_name: profile.displayName || user.name,
      is_sample: Boolean(user.isSample),
      organizations: await cardOrganizations(actor, profile.userId),
      photo_path: profile.photoPath,
      bio: profile.bio,
      day_job: profile.dayJob,
      why_arts: profile.whyArts,
      fun_fact: profile.funFact,
      pending_photo_path: visible ? profile.pendingPhotoPath : null,
      pending_status: visible ? profile.pendingStatus : null,
      decline_reason: visible ? profile.declineReason : null,
      updated_at: visible ? profile.updatedAt : null,
    });
  }
  return rows.sort((left, right) => left.display_name.localeCompare(right.display_name));
}

async function profilePhotosWaiting(actorId: string | null) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const profiles = (await actor.db.orm.platform.UserProfile.all()).filter((row) => row.pendingStatus === "waiting");
  const rows: { person_id: string; display_name: string; pending_photo_path: string | null; updated_at: Date }[] = [];
  for (const profile of profiles) {
    const user = await actor.db.orm.auth.User.where((row) => row.id.eq(profile.userId)).first();
    rows.push({
      person_id: profile.userId,
      display_name: profile.displayName || user?.name || "",
      pending_photo_path: profile.pendingPhotoPath,
      updated_at: profile.updatedAt,
    });
  }
  return rows;
}

async function removeDepartedProfiles(actorId: string | null) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const cutoff = new Date();
  cutoff.setUTCDate(cutoff.getUTCDate() - 30);
  const cutoffDay = cutoff.toISOString().slice(0, 10);
  const tenantId = requireTenant(actor);
  const memberships = await actor.db.orm.platform.OrganizationMembership.all();
  const tenantPeople = new Set(memberships.filter((row) => row.tenantId === tenantId).map((row) => String(row.userId)));
  const active = new Set(
    memberships.filter((row) => !row.endsOn || String(row.endsOn).slice(0, 10) >= cutoffDay).map((row) => String(row.userId)),
  );
  const profiles = await actor.db.orm.platform.UserProfile.all();
  const files: string[] = [];
  for (const profile of profiles) {
    const hasContent = profile.bio || profile.dayJob || profile.whyArts || profile.funFact || profile.photoPath || profile.pendingPhotoPath;
    if (!hasContent || !tenantPeople.has(String(profile.userId)) || active.has(String(profile.userId))) continue;
    if (profile.photoPath) files.push(String(profile.photoPath));
    if (profile.pendingPhotoPath) files.push(String(profile.pendingPhotoPath));
    await actor.db.orm.platform.UserProfile.where((row) => row.userId.eq(profile.userId)).update({
      bio: null,
      dayJob: null,
      whyArts: null,
      funFact: null,
      photoPath: null,
      pendingPhotoPath: null,
      pendingStatus: null,
      declineReason: null,
      updatedById: actor.actorId,
    });
  }
  return files;
}

async function setMyTheme(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  const theme = String(args.p_theme ?? "");
  if (!themes.has(theme)) throw new ProcedureError("invalid");
  await ensureProfile(actor.db, actor.actorId, actor.actorId);
  await actor.db.orm.platform.UserProfile.where((row) => row.userId.eq(actor.actorId)).update({ preferenceTheme: theme });
  return theme;
}

async function launchFacts(actorId: string | null) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const tenantId = requireTenant(actor);
  const ticks = await actor.db.orm.platform.LaunchTick.where((row) => row.tenantId.eq(tenantId)).all();
  return ticks.filter((row) => !row.untickedAt).map((row) => ({ key: row.stepKey, ticked_at: row.tickedAt }));
}

async function tickLaunchStep(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const tenantId = requireTenant(actor);
  const key = String(args.p_key ?? "");
  if (!key) throw new ProcedureError("invalid");
  const ticks = await actor.db.orm.platform.LaunchTick.where((row) => and(row.tenantId.eq(tenantId), row.stepKey.eq(key))).all();
  if (ticks.some((row) => !row.untickedAt)) throw new ProcedureError("already_ticked");
  await actor.db.orm.platform.LaunchTick.create({ tenantId, stepKey: key, tickedById: actor.actorId });
  return { key };
}

async function untickLaunchStep(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const tenantId = requireTenant(actor);
  const key = String(args.p_key ?? "");
  const reason = blank(args.p_reason);
  if (!reason) throw new ProcedureError("reason_required");
  const ticks = await actor.db.orm.platform.LaunchTick.where((row) => and(row.tenantId.eq(tenantId), row.stepKey.eq(key))).all();
  const open = ticks.find((row) => !row.untickedAt);
  if (!open) throw new ProcedureError("not_ticked");
  await actor.db.orm.platform.LaunchTick.where((row) => row.id.eq(open.id)).update({
    untickedById: actor.actorId,
    untickedAt: new Date(),
    untickReason: reason,
  });
  return { key };
}

async function saveOnboardingGroup(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const tenantId = requireTenant(actor);
  const name = blank(args.p_name);
  if (!name) throw new ProcedureError("invalid");
  const items = Array.isArray(args.p_items) ? args.p_items.map(String) : [];
  let group = args.p_group ? await actor.db.orm.portal.OnboardingGroup.where((row) => row.id.eq(String(args.p_group))).first() : null;
  if (group && group.tenantId !== tenantId) throw new ProcedureError("not_found");
  if (group && args.p_expected && !sameInstant(group.updatedAt, args.p_expected)) throw new ProcedureError("conflict");
  if (!group) {
    group = await actor.db.orm.portal.OnboardingGroup.create({
      tenantId,
      name,
      chairVisible: Boolean(args.p_chair_visible),
      active: args.p_active == null ? true : Boolean(args.p_active),
    });
  } else {
    const groupId = String(group.id);
    group = await actor.db.orm.portal.OnboardingGroup.where((row) => row.id.eq(groupId)).update({
      name,
      chairVisible: Boolean(args.p_chair_visible),
      active: Boolean(args.p_active),
    });
  }
  if (!group) throw new ProcedureError("conflict");
  const groupId = String(group.id);
  const existing = await actor.db.orm.portal.OnboardingGroupItem.where((row) => row.groupId.eq(groupId)).all();
  for (const item of existing) await actor.db.orm.portal.OnboardingGroupItem.where((row) => row.id.eq(item.id)).delete();
  for (const [index, itemId] of items.entries()) {
    await actor.db.orm.portal.OnboardingGroupItem.create({ groupId, itemId, position: index });
  }
  return group;
}

async function assignOnboardingGroup(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const tenantId = requireTenant(actor);
  return actor.db.orm.portal.PersonOnboardingGroup.create({
    tenantId,
    userId: String(args.p_person),
    groupId: String(args.p_group),
    organizationId: String(args.p_organization),
    addedById: actor.actorId,
  });
}

async function removeOnboardingGroup(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const row = await actor.db.orm.portal.PersonOnboardingGroup.where((item) => item.id.eq(String(args.p_assignment))).first();
  if (!row || row.tenantId !== requireTenant(actor)) throw new ProcedureError("conflict");
  await actor.db.orm.portal.PersonOnboardingGroup.where((item) => item.id.eq(row.id)).delete();
  return { id: row.id };
}

async function markOnboardingDone(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const tenantId = requireTenant(actor);
  const doneOn = String(args.p_done_on || new Date().toISOString().slice(0, 10));
  return actor.db.orm.portal.OnboardingCompletion.create({
    tenantId,
    userId: String(args.p_person),
    itemId: String(args.p_item),
    doneOn,
    recordedById: actor.actorId,
  });
}

async function undoOnboarding(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const row = await actor.db.orm.portal.OnboardingCompletion.where((item) => item.id.eq(String(args.p_completion))).first();
  if (!row || row.undoneAt || row.tenantId !== requireTenant(actor)) throw new ProcedureError("conflict");
  return actor.db.orm.portal.OnboardingCompletion.where((item) => item.id.eq(row.id)).update({
    undoneAt: new Date(),
    undoneById: actor.actorId,
  });
}

async function onboardingOverview(actorId: string | null, args: Row) {
  const actor = await context(actorId);
  requireAdmin(actor);
  const tenantId = requireTenant(actor);
  const person = args.p_person ? String(args.p_person) : null;
  const groups = (await actor.db.orm.portal.PersonOnboardingGroup.where((row) => row.tenantId.eq(tenantId)).all()).filter(
    (row) => !person || row.userId === person,
  );
  const completions = (await actor.db.orm.portal.OnboardingCompletion.where((row) => row.tenantId.eq(tenantId)).all()).filter(
    (row) => !row.undoneAt && (!person || row.userId === person),
  );
  return { groups, completions };
}

const handlers: Record<string, Handler> = {
  ...checkinHandlers,
  ...serviceHandlers,
  ...reminderHandlers,
  ...reportHandlers,
  ...catalogHandlers,
  set_profile: setProfile,
  set_profile_photo: setProfilePhoto,
  review_profile_photo: reviewProfilePhoto,
  remove_profile_photo: removeProfilePhoto,
  remove_departed_profiles: removeDepartedProfiles,
  profile_cards: profileCards,
  profile_photos_waiting: (actorId) => profilePhotosWaiting(actorId),
  set_my_theme: setMyTheme,
  launch_facts: (actorId) => launchFacts(actorId),
  tick_launch_step: tickLaunchStep,
  untick_launch_step: untickLaunchStep,
  start_view_as_role: (actorId, args) => startViewAs(actorId, args, "role"),
  start_view_as_person: (actorId, args) => startViewAs(actorId, args, "person"),
  stop_view_as: stopViewAs,
  save_onboarding_group: saveOnboardingGroup,
  assign_onboarding_group: assignOnboardingGroup,
  remove_onboarding_group: removeOnboardingGroup,
  mark_onboarding_done: markOnboardingDone,
  undo_onboarding: undoOnboarding,
  onboarding_overview: onboardingOverview,
};

export function procedureNames() {
  return Object.keys(handlers);
}

const writePrefixes = [
  "save_",
  "set_",
  "import_",
  "remove_",
  "tick_",
  "untick_",
  "assign_",
  "mark_",
  "undo_",
  "add_",
  "update_",
  "rename_",
  "dismiss_",
  "record_",
  "preview_",
  "commit_",
  "cancel_",
  "approve_",
  "amend_",
  "replace_",
  "submit_",
  "reopen_",
  "edit_",
  "resolve_",
  "finalize_",
  "unlock_",
  "revoke_",
  "exchange_",
  "refresh_",
  "new_",
  "integration_claim",
  "integration_finish",
  "retry_",
  "finish_",
  "change_",
  "admin_",
  "reminder_test",
  "reminder_run",
  "create_",
  "fishbone_",
];

function writesData(name: string) {
  return name === "review_profile_photo" || writePrefixes.some((prefix) => name.startsWith(prefix));
}

export async function callProcedure(actorId: string | null, name: string, args: Row = {}) {
  const handler = handlers[name];
  if (!handler) return undefined;
  if (actorId && writesData(name)) {
    const view = await activeView(actorId);
    if (view && !view.writable) throw new ProcedureError("view_as_read_only", "42501");
  }
  return handler(actorId, args);
}
