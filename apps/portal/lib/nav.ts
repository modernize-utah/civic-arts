import { adminPath } from "@/lib/origins";

export type NavItem = {
  href: string;
  label: string;
  // Shown only to people who can use the page. The page and the database check again.
  onlyIf?: "onboarding" | "admin" | "reports" | "finance" | "finance_forms" | "summary" | "checkins" | "annual" | "staff_review" | "board" | "meetings" | "calendar";
};

// Step 15 (NAV-08, option C): a folding group of menu links. It always starts closed; it shows when the person
// can use at least one of its links. Written as data so other menu items can be folded the same way later.
export type NavGroup = { id: string; label: string; items: NavItem[] };
export type NavEntry = NavItem | NavGroup;

export const isGroup = (e: NavEntry): e is NavGroup => "items" in e;

// Every link in the menu, groups opened up (for the Help page coverage and tests).
export const navLinks = (entries: NavEntry[] = navItems): NavItem[] => entries.flatMap((e) => (isGroup(e) ? e.items : [e]));

// Phase 1 sections, plus approved Phase 2 pages. Later phases add items here once approved.
export const navItems: NavEntry[] = [
  { href: "/", label: "Home" },
  { href: adminPath("/organizations"), label: "Organizations" },
  { href: adminPath("/people"), label: "People" },
  { href: adminPath("/profiles"), label: "Profiles" },
  { href: adminPath("/contacts"), label: "Contacts" },
  // Step 14: the season calendar, for administrators, CASWJ staff and AO leaders.
  { href: "/calendar", label: "Calendar", onlyIf: "calendar" },
  { href: "/reporting", label: "Reporting", onlyIf: "reports" },
  // Step 15: Budgets and the finance Google Forms together under Finance.
  {
    id: "finance",
    label: "Finance",
    items: [
      { href: "/budgets", label: "Budgets", onlyIf: "finance" },
      { href: "/finance-forms", label: "Finance forms", onlyIf: "finance_forms" },
    ],
  },
  { href: "/volunteers", label: "Volunteer hours", onlyIf: "reports" },
  { href: "/checkins", label: "Monthly check-in", onlyIf: "checkins" },
  { href: "/annual", label: "Annual report", onlyIf: "annual" },
  { href: "/review", label: "Staff review", onlyIf: "staff_review" },
  { href: "/board", label: "Board review", onlyIf: "board" },
  { href: "/summary", label: "Annual summary", onlyIf: "summary" },
  { href: "/metrics", label: "Metrics" },
  { href: "/onboarding", label: "Onboarding", onlyIf: "onboarding" },
  { href: adminPath("/roles"), label: "Roles" },
  { href: adminPath("/imports"), label: "Imports", onlyIf: "admin" },
  { href: adminPath("/services"), label: "Services", onlyIf: "admin" },
  { href: adminPath("/periods"), label: "Reporting periods", onlyIf: "admin" },
  { href: adminPath("/venues"), label: "Venues", onlyIf: "admin" },
  { href: adminPath("/launch"), label: "Launch", onlyIf: "admin" },
  // Email reminders Part 1: everyone sees their own reminder emails; administrators see all and the settings.
  { href: "/reminders", label: "Reminders" },
  // Email reminders Part 2: everyone sets their own reminders.
  { href: "/my-reminders", label: "My reminders" },
  { href: "/feedback", label: "Feedback" },
  { href: "/help", label: "Help" },
  { href: "/releases", label: "Releases" },
  // Task 5.1 criterion 27: board seat holders, managers, and administrators. Owners of action items without a seat
  // open /meetings directly.
  { href: "/meetings", label: "Board meetings", onlyIf: "meetings" },
];

export function isCurrent(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

// The main menu's collapsed choice, kept in a cookie so the page draws it right away
// (Dillon 2026-11-10: remembered per device).
export const SIDEBAR_COOKIE = "caswj_sidebar";
