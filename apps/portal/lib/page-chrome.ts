import { isGroup, navItems, type NavItem } from "@/lib/nav";
import type { Crumb, PageChrome } from "@mc/ui";

const extra: Record<string, string> = {
  "/profiles": "Profile",
  "/my-reminders": "My reminders",
  "/reminders": "Reminders",
  "/help": "Help",
  "/releases": "Releases",
  "/feedback": "Feedback",
  "/oauth/confirm": "Sign in to a service",
};

function items(): NavItem[] {
  return navItems.flatMap((entry) => (isGroup(entry) ? entry.items : [entry]));
}

export function portalPageChrome(pathname: string, homeTitle: string): PageChrome {
  if (pathname === "/") {
    return { title: homeTitle, breadcrumbs: [{ href: "/", label: "Portal" }, { label: "Home" }] };
  }
  const match = items()
    .filter((item) => !item.href.startsWith("http"))
    .sort((a, b) => b.href.length - a.href.length)
    .find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
  const prefix = Object.keys(extra)
    .sort((a, b) => b.length - a.length)
    .find((href) => pathname === href || pathname.startsWith(`${href}/`));
  const label = match?.label ?? (prefix ? extra[prefix] : "Portal");
  const href = match?.href ?? prefix ?? "/";
  const crumbs: Crumb[] = [{ href: "/", label: "Portal" }, { href, label }];
  if (pathname !== href) crumbs.push({ label: "Details" });
  return { title: pathname === href ? label : extra[pathname] ?? label, breadcrumbs: crumbs };
}
