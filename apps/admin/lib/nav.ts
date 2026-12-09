import { portalPath } from "@/lib/origins";

export type NavItem = { href: string; label: string };
export type NavGroup = { id: string; label: string; items: NavItem[] };
export type NavEntry = NavItem | NavGroup;

export const isGroup = (entry: NavEntry): entry is NavGroup => "items" in entry;

export const navItems: NavEntry[] = [
  { href: "/tenants", label: "Tenants" },
  {
    id: "directory",
    label: "Directory",
    items: [
      { href: "/organizations", label: "Organizations" },
      { href: "/people", label: "People" },
      { href: "/profiles", label: "Profiles" },
      { href: "/contacts", label: "Contacts" },
      { href: "/roles", label: "Roles" },
    ],
  },
  {
    id: "setup",
    label: "Setup",
    items: [
      { href: "/imports", label: "Imports" },
      { href: "/services", label: "Services" },
      { href: "/periods", label: "Reporting periods" },
      { href: "/venues", label: "Venues" },
      { href: "/launch", label: "Launch" },
      { href: "/view-as", label: "View as" },
    ],
  },
  { href: portalPath("/"), label: "Portal" },
];

export function isCurrent(pathname: string, href: string): boolean {
  if (href.startsWith("http")) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
