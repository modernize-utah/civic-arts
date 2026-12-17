// Task 5b shared types and plain helpers (no database access), usable in tests.

export type ItemStatus = "done" | "not_done" | "due" | "late";

export type ChecklistItem = {
  item_id: string;
  name: string;
  every_year: boolean;
  automatic: "portal_access" | null;
  sort_position: number | null;
  status: ItemStatus;
  done_on: string | null;
  completion_id: string | null;
  recorded_by: string | null;
};

export type GroupAssignment = { id: string; group_id: string; group: string; organization_id: string; organization: string };

export type Checklist = {
  person_id: string;
  display_name: string;
  is_sample: boolean;
  groups: GroupAssignment[];
  items: ChecklistItem[];
};

export type OnboardingItem = {
  id: string;
  name: string;
  every_year: boolean;
  automatic: string | null;
  active: boolean;
  updated_at: string;
};

export type OnboardingGroup = {
  id: string;
  name: string;
  chair_visible: boolean;
  active: boolean;
  updated_at: string;
  items: string[]; // item ids in order
};

export type Position = { id: string; name: string; sees_onboarding: boolean; board_seat: boolean; active: boolean; updated_at: string };

export type PersonPosition = {
  id: string;
  organization_id: string;
  position_id: string;
  starts_on: string;
  ends_on: string | null;
  updated_at: string;
};

// A held position is current from its start date through its end date (Utah calendar dates).
export function positionStatus(p: PersonPosition, today: string): "current" | "ended" | "upcoming" {
  if (p.ends_on && p.ends_on < today) return "ended";
  if (p.starts_on > today) return "upcoming";
  return "current";
}

// Today's date in Utah as YYYY-MM-DD, to match the database's app.today().
export function utahToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Denver", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function statusLabel(item: Pick<ChecklistItem, "status">, today: string): string {
  switch (item.status) {
    case "done":
      return "Done";
    case "due":
      return `Due for ${today.slice(0, 4)}, January to February`;
    case "late":
      return "Late";
    default:
      return "Not done";
  }
}

export const statusTone = { done: "good", due: "warn", late: "bad", not_done: "muted" } as const;

// Columns for the onboarding list: the chosen group's order first, then any other items on the
// shown checklists in their usual order.
export function columnOrder(checklists: Checklist[], group?: OnboardingGroup): { item_id: string; name: string; every_year: boolean }[] {
  const seen = new Map<string, { item_id: string; name: string; every_year: boolean; rank: number }>();
  for (const c of checklists) {
    for (const i of c.items) {
      const groupRank = group ? group.items.indexOf(i.item_id) : -1;
      const rank = groupRank >= 0 ? groupRank : 1000 + (i.sort_position ?? 500);
      const prev = seen.get(i.item_id);
      if (!prev || rank < prev.rank) seen.set(i.item_id, { item_id: i.item_id, name: i.name, every_year: i.every_year, rank });
    }
  }
  return [...seen.values()].sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name));
}
