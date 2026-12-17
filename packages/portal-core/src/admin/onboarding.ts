import "server-only";
import { callProcedure, currentActorId } from "@mc/portal-data";
import { getDb } from "@mc/db";
import type { Checklist, OnboardingGroup, OnboardingItem, PersonPosition, Position } from "./onboarding-format";

export * from "./onboarding-format";

// Task 5b: positions and onboarding checklists. The database decides who sees what.

function asIso(value: Date | string) {
  return value instanceof Date ? value.toISOString() : String(value);
}

function asDay(value: Date | string) {
  return asIso(value).slice(0, 10);
}

export async function listChecklists(personId?: string): Promise<Checklist[]> {
  const data = await callProcedure(await currentActorId(), "onboarding_overview", { p_person: personId ?? null });
  return (data ?? []) as Checklist[];
}

export async function listItems(): Promise<OnboardingItem[]> {
  const rows = await getDb().orm.portal.OnboardingItem.all();
  return rows
    .map((row) => ({
      id: row.id,
      name: row.name,
      every_year: row.everyYear,
      automatic: row.automatic,
      active: row.active,
      updated_at: asIso(row.updatedAt),
    }))
    .sort((left, right) => left.name.localeCompare(right.name));
}

export async function listGroups(): Promise<OnboardingGroup[]> {
  const db = getDb();
  const [groups, items] = await Promise.all([
    db.orm.portal.OnboardingGroup.all(),
    db.orm.portal.OnboardingGroupItem.all(),
  ]);
  return groups
    .map((group) => ({
      id: group.id,
      name: group.name,
      chair_visible: group.chairVisible,
      active: group.active,
      updated_at: asIso(group.updatedAt),
      items: items
        .filter((item) => item.groupId === group.id)
        .sort((left, right) => left.position - right.position)
        .map((item) => item.itemId),
    }))
    .sort((left, right) => left.name.localeCompare(right.name));
}

export async function listPositions(): Promise<Position[]> {
  const rows = await getDb().orm.portal.Position.all();
  return rows
    .map((row) => ({
      id: row.id,
      name: row.name,
      sees_onboarding: row.seesOnboarding,
      board_seat: row.boardSeat,
      active: row.active,
      updated_at: asIso(row.updatedAt),
    }))
    .sort((left, right) => left.name.localeCompare(right.name));
}

export async function personPositions(personId: string): Promise<PersonPosition[]> {
  const rows = await getDb()
    .orm.portal.PersonPosition.where((row) => row.userId.eq(personId))
    .all();
  return rows
    .map((row) => ({
      id: row.id,
      organization_id: row.organizationId,
      position_id: row.positionId,
      starts_on: asDay(row.startsOn),
      ends_on: row.endsOn ? asDay(row.endsOn) : null,
      updated_at: asIso(row.updatedAt),
    }))
    .sort((left, right) => right.starts_on.localeCompare(left.starts_on));
}
