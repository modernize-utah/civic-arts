// Turns raw history rows into plain sentences for the Person screen.

export type HistoryRow = {
  id: number;
  occurred_at: string;
  action: "insert" | "update" | "delete";
  table_name: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  actor_name: string | null;
};

export type Names = {
  roles: Record<string, string>;
  orgs: Record<string, string>;
  positions?: Record<string, string>;
  groups?: Record<string, string>;
  items?: Record<string, string>;
};

const nameOf = (list: Record<string, string> | undefined, id: unknown, fallback: string) =>
  list?.[String(id)] ?? fallback;

// A calendar date (2026-11-01) as "Nov 1, 2026". Used everywhere a date is shown.
export const formatDay = (v: unknown) =>
  typeof v === "string"
    ? new Date(`${v.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      })
    : "";

function membershipLabel(row: Record<string, unknown> | null, names: Names) {
  if (!row) return "a membership";
  const role = names.roles[String(row.role_id)] ?? "a role";
  const org = names.orgs[String(row.organization_id)] ?? "an organization";
  return `${role}, ${org}`;
}

export function describe(e: HistoryRow, names: Names): string[] {
  const b = e.before ?? {};
  const a = e.after ?? {};
  const changed = (k: string) => e.action === "update" && JSON.stringify(b[k]) !== JSON.stringify(a[k]);

  if (e.table_name === "people") {
    if (e.action === "insert") return [`Registered as ${a.display_name}`];
    if (e.action === "delete") return ["Person record removed"];
    const out: string[] = [];
    if (changed("display_name")) out.push(`Name changed from ${b.display_name} to ${a.display_name}`);
    if (changed("email")) out.push(`Email changed from ${b.email} to ${a.email}`);
    if (changed("city_of_residence"))
      out.push(`City changed from ${b.city_of_residence ?? "blank"} to ${a.city_of_residence ?? "blank"}`);
    if (changed("auth_user_id")) out.push(a.auth_user_id ? "Signed in for the first time" : "Sign-in account removed");
    return out;
  }

  if (e.table_name === "allowed_emails") {
    if (e.action === "insert") return ["Portal access granted"];
    if (e.action === "delete") return ["Portal access removed"];
    if (changed("revoked_at")) return [a.revoked_at ? "Portal access revoked" : "Portal access restored"];
    return [];
  }

  if (e.table_name === "memberships") {
    if (e.action === "insert") return [`Added as ${membershipLabel(a, names)}, starting ${formatDay(a.starts_on)}`];
    if (e.action === "delete") return [`Membership removed: ${membershipLabel(b, names)}`];
    const out: string[] = [];
    if (changed("role_id"))
      out.push(
        `Role changed from ${names.roles[String(b.role_id)] ?? "a role"} to ${names.roles[String(a.role_id)] ?? "a role"}, ${names.orgs[String(a.organization_id)] ?? ""}`.replace(/, $/, ""),
      );
    if (changed("ends_on"))
      out.push(a.ends_on ? `${membershipLabel(a, names)} ends ${formatDay(a.ends_on)}` : `End date removed: ${membershipLabel(a, names)}`);
    if (changed("suspended_at"))
      out.push(
        a.suspended_at
          ? `Suspended: ${membershipLabel(a, names)}${a.suspension_reason ? ` (${a.suspension_reason})` : ""}`
          : `Reactivated: ${membershipLabel(a, names)}`,
      );
    if (changed("starts_on")) out.push(`Start date changed to ${formatDay(a.starts_on)}`);
    return out;
  }

  if (e.table_name === "person_positions") {
    const row = e.action === "delete" ? b : a;
    const label = `${nameOf(names.positions, row.position_id, "a position")}, ${nameOf(names.orgs, row.organization_id, "an organization")}`;
    if (e.action === "insert") return [`Position added: ${label}, starting ${formatDay(a.starts_on)}`];
    if (e.action === "delete") return [`Position removed: ${label}`];
    const out: string[] = [];
    if (changed("ends_on")) out.push(a.ends_on ? `Position ${label} ends ${formatDay(a.ends_on)}` : `End date removed: position ${label}`);
    if (changed("starts_on")) out.push(`Position ${label} now starts ${formatDay(a.starts_on)}`);
    return out;
  }

  // Contact details: say which fields changed, not the values (history is read more widely than the details).
  if (e.table_name === "person_contact_details") {
    const fields = [
      ["phone", "phone"],
      ["mailing_address", "mailing address"],
      ["other_email", "other email"],
    ].filter(([k]) => (e.action === "insert" ? a[k] != null : changed(k)));
    return fields.length ? [`Contact details changed: ${fields.map(([, l]) => l).join(", ")}`] : [];
  }

  if (e.table_name === "person_profiles") {
    const out: string[] = [];
    const answers = [["bio", "bio"], ["day_job", "day job"], ["why_arts", "why I support the arts"], ["fun_fact", "fun fact"]]
      .filter(([k]) => (e.action === "insert" ? a[k] != null : changed(k)));
    if (answers.length) out.push(`Profile changed: ${answers.map(([, l]) => l).join(", ")}`);
    if (changed("pending_status") && a.pending_status === "waiting") out.push("New profile photo waiting for approval");
    if (changed("pending_status") && a.pending_status === "declined") out.push("Profile photo declined");
    if (changed("photo_path")) out.push(a.photo_path ? "Profile photo approved" : "Profile photo removed");
    else if (changed("pending_photo_path") && !a.pending_photo_path && b.pending_status !== "waiting") out.push("Profile photo removed");
    return out;
  }

  if (e.table_name === "person_onboarding_groups") {
    const row = e.action === "delete" ? b : a;
    const label = `${nameOf(names.groups, row.group_id, "a group")}, ${nameOf(names.orgs, row.organization_id, "an organization")}`;
    if (e.action === "insert") return [`Onboarding group added: ${label}`];
    if (e.action === "delete") return [`Onboarding group removed: ${label}`];
    return [];
  }

  if (e.table_name === "person_onboarding_items") {
    const row = e.action === "delete" ? b : a;
    const item = nameOf(names.items, row.item_id, "an item");
    if (e.action === "insert") return [`Added to onboarding checklist: ${item}`];
    if (e.action === "delete") return [`Taken off onboarding checklist: ${item}`];
    return [];
  }

  if (e.table_name === "onboarding_completions") {
    const item = nameOf(names.items, a.item_id ?? b.item_id, "an item");
    if (e.action === "insert") return [`Onboarding: ${item} done on ${formatDay(a.done_on)}`];
    if (changed("undone_at") && a.undone_at) return [`Onboarding check undone: ${item} (was ${formatDay(a.done_on)})`];
    return [];
  }
  return [];
}

export function byWhom(e: HistoryRow): string {
  return e.actor_name ? `by ${e.actor_name}` : "by the system";
}

export function when(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/Denver",
  });
}

// History lines for the Person page. Giving or removing an onboarding group adds or takes off many
// items in one save; those show as one line instead of one per item.
export function historyEntries(rows: HistoryRow[], names: Names): { key: string; text: string; e: HistoryRow }[] {
  const out: { key: string; text: string; e: HistoryRow }[] = [];
  for (let i = 0; i < rows.length; i++) {
    const e = rows[i];
    if (e.table_name === "person_onboarding_items" && e.action !== "update") {
      let j = i;
      while (
        j + 1 < rows.length &&
        rows[j + 1].table_name === e.table_name &&
        rows[j + 1].action === e.action &&
        rows[j + 1].occurred_at === e.occurred_at &&
        rows[j + 1].actor_name === e.actor_name
      )
        j++;
      if (j > i) {
        const n = j - i + 1;
        out.push({
          key: `${e.id}-batch`,
          text: e.action === "insert" ? `Added to onboarding checklist: ${n} items` : `Taken off onboarding checklist: ${n} items`,
          e,
        });
        i = j;
        continue;
      }
    }
    describe(e, names).forEach((text, k) => out.push({ key: `${e.id}-${k}`, text, e }));
  }
  return out;
}
