import "server-only";
import { createClient } from "@/lib/data/client";
import type { Checklist, OnboardingGroup, OnboardingItem, PersonPosition, Position } from "./onboarding-format";

export * from "./onboarding-format";

// Task 5b: positions and onboarding checklists. The database decides who sees what.

export async function listChecklists(personId?: string): Promise<Checklist[]> {
  const db = await createClient();
  const { data } = await db.rpc("onboarding_overview", { p_person: personId ?? null });
  return (data ?? []) as Checklist[];
}

export async function listItems(): Promise<OnboardingItem[]> {
  const db = await createClient();
  const { data } = await db.from("onboarding_items").select("id, name, every_year, automatic, active, updated_at").order("name");
  return (data ?? []) as OnboardingItem[];
}

export async function listGroups(): Promise<OnboardingGroup[]> {
  const db = await createClient();
  const { data } = await db
    .from("onboarding_groups")
    .select("id, name, chair_visible, active, updated_at, onboarding_group_items(item_id, position)")
    .order("name");
  return (data ?? []).map((g) => {
    const { onboarding_group_items, ...rest } = g as unknown as OnboardingGroup & {
      onboarding_group_items: { item_id: string; position: number }[];
    };
    return {
      ...rest,
      items: [...onboarding_group_items].sort((a, b) => a.position - b.position).map((i) => i.item_id),
    };
  });
}

export async function listPositions(): Promise<Position[]> {
  const db = await createClient();
  const { data } = await db.from("positions").select("id, name, sees_onboarding, board_seat, active, updated_at").order("name");
  return (data ?? []) as Position[];
}

export async function personPositions(personId: string): Promise<PersonPosition[]> {
  const db = await createClient();
  const { data } = await db
    .from("person_positions")
    .select("id, organization_id, position_id, starts_on, ends_on, updated_at")
    .eq("person_id", personId)
    .order("starts_on", { ascending: false });
  return (data ?? []) as PersonPosition[];
}
