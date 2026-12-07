// Launch checklist (docs/tasks/task-launch-checklist-criteria.md, approved 2026-11-12). The steps and their checks
// are listed here, so adding a step is a reviewed change (criterion 13). Hand steps must match the step_key list
// in sql/migrations/20261112000007_launch_checklist.sql (tests/app/launch.test.ts checks).

export type AoFacts = {
  id: string;
  name: string;
  members: number;
  budget: boolean;
  budget_problem: { rows: number; file: string } | null;
  volunteer_hours: boolean;
  enrollment: boolean;
};

export type LaunchFacts = {
  today: string;
  organizations: { society: number; ao: number };
  roles: string[];
  calendar_year: { id: string; name: string } | null;
  fiscal_year: { id: string; name: string } | null;
  report_year: { year: number; opens_at: string | null; deadline_at: string | null } | null;
  aos: AoFacts[];
  volunteer_import: { rows_problem: number; file: string } | null;
  venues: number;
  onboarding_items: number;
  onboarding_groups: number;
  viewed_roles: string[];
  signin: { emails: number; invited: number; members_without_email: number; emails_without_membership: number };
};

export type Tick = { step_key: string; ticked_by: string; ticked_at: string; unticked_by: string | null; unticked_at: string | null; untick_reason: string | null };

export type AutoResult = { state: "done" | "not_done" | "attention"; detail: string };

type AutoStep = { key: string; label: string; href: string; kind: "auto"; check: (f: LaunchFacts) => AutoResult };
type HandStep = { key: string; label: string; href: string; kind: "hand"; hint?: string };
export type Step = AutoStep | HandStep;
export type Section = { id: string; title: string; steps: Step[] };

// Production has CASWJ and nine artistic organizations (start script, Dillon 2026-11-07).
export const EXPECTED_AOS = 9;
export const EXPECTED_ROLES = ["System administrator", "CASWJ staff", "AO leader", "Contributor", "Board reviewer"];
// Criterion 6: each role viewed at least once with View as (the administrator role cannot be viewed as).
export const VIEW_AS_ROLES = ["AO leader", "Contributor", "CASWJ staff", "Board reviewer"];

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const names = (aos: AoFacts[]) => aos.map((a) => a.name).join(", ");
const done = (detail: string): AutoResult => ({ state: "done", detail });
const notDone = (detail: string): AutoResult => ({ state: "not_done", detail });

// Per-organization steps: done when every AO has it; the detail names the ones still missing.
function perAo(f: LaunchFacts, has: (a: AoFacts) => boolean, what: string, needsPeriod: "calendar" | "fiscal" | null): AutoResult {
  if (needsPeriod === "calendar" && !f.calendar_year) return notDone("Add this calendar year on Reporting periods first.");
  if (needsPeriod === "fiscal" && !f.fiscal_year) return notDone("Add this fiscal year on Reporting periods first.");
  if (f.aos.length === 0) return notDone("No artistic organizations yet.");
  const missing = f.aos.filter((a) => !has(a));
  if (missing.length === 0) return done(`All ${f.aos.length} organizations ${what}.`);
  return notDone(`${f.aos.length - missing.length} of ${f.aos.length} organizations ${what}. Still to do: ${names(missing)}.`);
}

export const SECTIONS: Section[] = [
  {
    id: "setup",
    title: "Setup",
    steps: [
      {
        key: "organizations", label: "All ten organizations exist (CASWJ and nine artistic organizations)", href: "/organizations", kind: "auto",
        check: (f) => {
          const text = `${plural(f.organizations.society, "CASWJ organization")} and ${plural(f.organizations.ao, "artistic organization")}.`;
          return f.organizations.society >= 1 && f.organizations.ao >= EXPECTED_AOS ? done(text) : notDone(text);
        },
      },
      {
        key: "roles", label: "The five roles exist", href: "/roles", kind: "auto",
        check: (f) => {
          const missing = EXPECTED_ROLES.filter((r) => !f.roles.includes(r));
          return missing.length === 0 ? done("All five are active.") : notDone(`Missing or inactive: ${missing.join(", ")}.`);
        },
      },
      {
        key: "periods", label: "Reporting periods for this calendar year and this fiscal year", href: "/periods", kind: "auto",
        check: (f) => {
          const missing = [!f.calendar_year && "calendar year", !f.fiscal_year && "fiscal year"].filter(Boolean);
          return missing.length === 0
            ? done(`${f.calendar_year!.name} and ${f.fiscal_year!.name}.`)
            : notDone(`No period covers today for the ${missing.join(" or ")}.`);
        },
      },
      {
        key: "report_dates", label: "Annual report dates set (Opens and Deadline)", href: "/annual/years", kind: "auto",
        check: (f) => {
          if (!f.report_year) return notDone("No report year yet.");
          const ok = f.report_year.opens_at && f.report_year.deadline_at;
          return ok ? done(`${f.report_year.year} report: both dates set.`) : notDone(`${f.report_year.year} report: Opens or Deadline is missing.`);
        },
      },
    ],
  },
  {
    id: "imports",
    title: "Imports",
    steps: [
      {
        key: "leaders", label: "Leaders imported (people with memberships in each artistic organization)", href: "/people", kind: "auto",
        check: (f) => perAo(f, (a) => a.members > 0, "have members", null),
      },
      {
        key: "budgets", label: "Budget imported or Budget & Actuals sheet linked for this fiscal year", href: "/budgets", kind: "auto",
        check: (f) => {
          const problems = f.aos.filter((a) => a.budget_problem);
          if (problems.length > 0) {
            return { state: "attention", detail: problems.map((a) => `${a.name}: ${plural(a.budget_problem!.rows, "row")} with problems in ${a.budget_problem!.file}`).join("; ") + "." };
          }
          return perAo(f, (a) => a.budget, "have a budget or sheet link", "fiscal");
        },
      },
      {
        key: "volunteers", label: "Volunteer hours imported for this year", href: "/volunteers", kind: "auto",
        check: (f) => {
          if (!f.calendar_year) return notDone("Add this calendar year on Reporting periods first.");
          if (f.volunteer_import && f.volunteer_import.rows_problem > 0) {
            return { state: "attention", detail: `${plural(f.volunteer_import.rows_problem, "row")} with problems in the last import (${f.volunteer_import.file}).` };
          }
          if (!f.volunteer_import) return notDone(`No volunteer import for ${f.calendar_year.name} yet.`);
          const withHours = f.aos.filter((a) => a.volunteer_hours);
          return done(`Imported. Organizations with hours: ${withHours.length ? names(withHours) : "none"}.`);
        },
      },
      {
        key: "enrollment", label: "Enrollment counts entered for this year", href: "/reporting", kind: "auto",
        check: (f) => perAo(f, (a) => a.enrollment, "have enrollment counts", "calendar"),
      },
      {
        key: "venues", label: "Venues entered", href: "/venues", kind: "auto",
        check: (f) => (f.venues > 0 ? done(`${plural(f.venues, "venue")}.`) : notDone("No venues yet.")),
      },
      {
        key: "onboarding", label: "Onboarding items and groups set up", href: "/onboarding/setup", kind: "auto",
        check: (f) => {
          const text = `${plural(f.onboarding_items, "item")} and ${plural(f.onboarding_groups, "group")}.`;
          return f.onboarding_items > 0 && f.onboarding_groups > 0 ? done(text) : notDone(text);
        },
      },
    ],
  },
  {
    id: "testing",
    title: "Testing as administrator",
    steps: VIEW_AS_ROLES.map((role): Step => ({
      key: `view_as_${role.toLowerCase().replace(/\W+/g, "_")}`, label: `Viewed the portal as ${role} with View as`, href: "/view-as", kind: "auto",
      check: (f) => (f.viewed_roles.includes(role) ? done("Viewed at least once.") : notDone("Not viewed yet.")),
    })),
  },
  {
    id: "signin",
    title: "Sign-in list",
    steps: [
      {
        key: "signin_list", label: "Everyone with a membership can sign in, and everyone who can sign in has a membership", href: "/people", kind: "auto",
        check: (f) => {
          const s = f.signin;
          const text = `${plural(s.emails, "person", "people")} on the sign-in list. ${plural(s.members_without_email, "member")} without a sign-in email; ${plural(s.emails_without_membership, "sign-in email")} without a current membership.`;
          return s.members_without_email === 0 && s.emails_without_membership === 0 ? done(text) : notDone(text);
        },
      },
    ],
  },
  {
    id: "features",
    title: "Feature checks (look at each page yourself)",
    steps: [
      { key: "checkin_checked", label: "Monthly check-in", href: "/checkins", kind: "hand" },
      { key: "annual_checked", label: "Annual report", href: "/annual", kind: "hand" },
      { key: "budgets_checked", label: "Budgets", href: "/budgets", kind: "hand" },
      { key: "volunteers_checked", label: "Volunteer hours", href: "/volunteers", kind: "hand" },
      { key: "help_checked", label: "Help page", href: "/help", kind: "hand" },
      { key: "privacy_terms_checked", label: "Privacy and Terms, with the effective date set", href: "/privacy", kind: "hand" },
      { key: "phone_width_checked", label: "Phone width (the pages above on a phone)", href: "/", kind: "hand" },
    ],
  },
  {
    id: "before",
    title: "Before launch",
    steps: [
      { key: "database_export_saved", label: "First production database export saved (production setup guide, step 16)", href: "/releases", kind: "hand" },
      { key: "guides_current", label: "Help guides current for the released version", href: "/help", kind: "hand" },
    ],
  },
  {
    id: "announcement",
    title: "Announcement",
    steps: [
      { key: "welcome_email_approved", label: "Welcome email drafted and approved by Dillon", href: "/people", kind: "hand" },
      {
        key: "announcement_sent", label: "Announcement sent (Dillon sends it himself)", href: "/people", kind: "hand",
        hint: "Ticking this records today as the invited date for everyone on the sign-in list now. The portal sends no email.",
      },
    ],
  },
];

export const HAND_KEYS = SECTIONS.flatMap((s) => s.steps).filter((s) => s.kind === "hand").map((s) => s.key);

export type StepState =
  | { key: string; status: "auto_done" | "not_done" | "attention"; detail: string }
  | { key: string; status: "ticked"; tick: Tick }
  | { key: string; status: "not_done"; detail?: undefined };

// The open (not unticked) tick for each hand step.
export function openTicks(ticks: Tick[]): Map<string, Tick> {
  const open = new Map<string, Tick>();
  for (const t of ticks) if (!t.unticked_at) open.set(t.step_key, t);
  return open;
}

export function stepState(step: Step, facts: LaunchFacts, open: Map<string, Tick>): StepState {
  if (step.kind === "auto") {
    const r = step.check(facts);
    return { key: step.key, status: r.state === "done" ? "auto_done" : r.state, detail: r.detail };
  }
  const t = open.get(step.key);
  return t ? { key: step.key, status: "ticked", tick: t } : { key: step.key, status: "not_done" };
}

export const isDone = (s: StepState) => s.status === "auto_done" || s.status === "ticked";

// Criterion 2: "N of M done" per section and overall, plus what is left.
export function summarize(facts: LaunchFacts, ticks: Tick[]) {
  const open = openTicks(ticks);
  const sections = SECTIONS.map((sec) => {
    const states = sec.steps.map((st) => stepState(st, facts, open));
    return { section: sec, states, done: states.filter(isDone).length, total: states.length };
  });
  const total = sections.reduce((n, s) => n + s.total, 0);
  const doneCount = sections.reduce((n, s) => n + s.done, 0);
  const left = sections.flatMap((s) => s.section.steps.filter((_, i) => !isDone(s.states[i])).map((st) => st.label));
  return { sections, total, done: doneCount, left };
}
