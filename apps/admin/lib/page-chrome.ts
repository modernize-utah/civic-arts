import { isGroup, navItems, type NavItem } from "@/lib/nav";
import type { Crumb, PageChrome } from "@mc/ui";

function items(): NavItem[] {
  return navItems.flatMap((entry) => (isGroup(entry) ? entry.items : [entry]));
}

export function adminPageChrome(pathname: string): PageChrome {
  if (pathname === "/") {
    return { title: "Admin", breadcrumbs: [{ href: "/", label: "Admin" }] };
  }
  if (pathname === "/tenants" || pathname.startsWith("/tenants/")) {
    const title = pathname === "/tenants/new" ? "Create a tenant" : pathname === "/tenants" ? "Tenants" : "Tenant";
    return {
      title,
      breadcrumbs: [
        { href: "/", label: "Admin" },
        { href: "/tenants", label: "Tenants" },
        ...(pathname === "/tenants" ? [] : [{ label: title }]),
      ],
    };
  }
  const match = items()
    .filter((item) => !item.href.startsWith("http"))
    .sort((a, b) => b.href.length - a.href.length)
    .find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
  const label = match?.label ?? "Admin";
  const href = match?.href ?? "/";
  const crumbs: Crumb[] = [{ href: "/", label: "Admin" }, { href, label }];
  if (pathname !== href) crumbs.push({ label: "Details" });
  return { title: label, breadcrumbs: crumbs };
}
