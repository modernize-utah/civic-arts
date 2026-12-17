"use client";

import { UserRoundIcon } from "lucide-react";
import { SectionNav } from "@/components/section-nav";

export type ProfileSection = "about";

const items = [{ id: "about" as const, label: "About you", icon: UserRoundIcon }];

export function ProfileNav({
  section,
  onSection,
}: {
  section: ProfileSection;
  onSection: (section: ProfileSection) => void;
}) {
  return <SectionNav<ProfileSection> items={items} value={section} onValueChange={onSection} label="Profile sections" />;
}
