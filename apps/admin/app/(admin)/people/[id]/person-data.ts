import { getAccess } from "@/lib/data/client";
import { getContactDetails, getPerson, listOrgs, listRoles, namesFrom, personHistory } from "@mc/portal-core/admin/data";
import { historyEntries } from "@mc/portal-core/admin/history";
import { listChecklists, listGroups, listItems, listPositions, personPositions, utahToday } from "@mc/portal-core/admin/onboarding";

export const statusTone = { active: "good", suspended: "warn", upcoming: "muted", ended: "muted" } as const;
export const accessTone = { active: "good", not_signed_in: "muted", none: "muted", revoked: "bad" } as const;

/** Everything the person page and its sections read, loaded in one round of parallel queries. */
export async function loadPersonPage(id: string) {
  const [access, person, orgs, roles, history, positions, held, checklists, groups, items, contact] = await Promise.all([
    getAccess(),
    getPerson(id),
    listOrgs(),
    listRoles(),
    personHistory(id),
    listPositions(),
    personPositions(id),
    listChecklists(id),
    listGroups(),
    listItems(),
    getContactDetails(id),
  ]);
  if (!person) return null;
  const isAdmin = Boolean(access?.is_admin);
  // Contact details: the person and administrators change them; AO leaders and CASWJ staff only read them.
  const isSelf = Boolean(access?.person_id) && access?.person_id === person.id;
  const editsContact = isAdmin || isSelf;
  const today = utahToday();
  const checklist = checklists[0];
  const orgName = Object.fromEntries(orgs.map((o) => [o.id, o.short_name]));
  const positionName = Object.fromEntries(positions.map((p) => [p.id, p.name]));
  const names = {
    ...namesFrom(orgs, roles),
    positions: positionName,
    groups: Object.fromEntries(groups.map((g) => [g.id, g.name])),
    items: Object.fromEntries(items.map((i) => [i.id, i.name])),
  };
  const notOnList = items.filter((i) => i.active && !i.automatic && !checklist?.items.some((x) => x.item_id === i.id));
  const entries = historyEntries(history, names);
  return { access, person, orgs, roles, history, positions, held, checklists, groups, items, contact, isAdmin, isSelf, editsContact, today, checklist, orgName, positionName, names, notOnList, entries };
}

export type PersonPageData = NonNullable<Awaited<ReturnType<typeof loadPersonPage>>>;
