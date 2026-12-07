import type { ReactNode } from "react";

export type NavLinkProps = {
  href: string;
  className?: string;
  children: ReactNode;
  "aria-current"?: "page";
  "aria-label"?: string;
  onClick?: () => void;
};

/** Replace the default anchor when an app has its own link component. */
export type NavLinkRender = (props: NavLinkProps) => ReactNode;

export type SideNavItem = {
  id: string;
  label: string;
  href: string;
  /** Accessible name when it should differ from the visible label. */
  name?: string;
  icon?: ReactNode;
  badge?: ReactNode;
  current?: boolean;
};

export type SideNavGroup = {
  id: string;
  label: string;
  icon?: ReactNode;
  items: SideNavItem[];
  /** Folding group. A section label with its links always visible when false. */
  collapsible?: boolean;
  /** Push the group to the end of the menu. */
  pin?: "end";
};

export type SideNavEntry = SideNavItem | SideNavGroup;

export function isSideNavGroup(entry: SideNavEntry): entry is SideNavGroup {
  return "items" in entry;
}
