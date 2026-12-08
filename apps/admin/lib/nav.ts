import { portalPath } from "@/lib/origins";

export type NavItem = { href: string; label: string };

export const navItems: NavItem[] = [
  { href: "/tenants", label: "Tenants" },
  { href: "/organizations", label: "Organizations" },
  { href: "/people", label: "People" },
  { href: "/profiles", label: "Profiles" },
  { href: "/contacts", label: "Contacts" },
  { href: "/roles", label: "Roles" },
  { href: "/imports", label: "Imports" },
  { href: "/services", label: "Services" },
  { href: "/periods", label: "Reporting periods" },
  { href: "/venues", label: "Venues" },
  { href: "/launch", label: "Launch" },
  { href: "/view-as", label: "View as" },
  { href: portalPath("/"), label: "Portal" },
];

export function isCurrent(pathname: string, href: string): boolean {
  if (href.startsWith("http")) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
