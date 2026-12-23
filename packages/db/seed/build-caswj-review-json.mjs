// One-off builder for the CASWJ tenant review JSON. Not the seed script.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const portalRoot = "/Users/jasonbaddley/code/caswj-portal";
const outPath = resolve(here, "caswj-tenant.json");

const TENANT_ID = "c5a10000-ca5a-4000-8000-000000000001";
const THEME_ID = "c5a10000-ca5a-4000-8000-000000000002";
const DILLON_ID = "00000000-0000-4000-8200-000000000001";
const JASON_ID = "c5a10000-ca5a-4000-8000-000000000010";
const ADMIN_ROLE_ID = "22222222-2222-4222-8222-222222222222";
const VOLUNTEER_ROLE_ID = "22222222-2222-4222-8222-222222222224";
const WORKBOOK_PATH = "/Users/jasonbaddley/code/clocked-in-private/2026 Volunteer Hours.xlsx";
const UNNAMED_ID = "c5a10000-ca5a-4000-8000-000000000011";
const CLOCKIFY_ID = "c5a10000-ca5a-4000-8000-000000000012";
const DEFAULT_RATE_ID = "c5a10000-ca5a-4000-8000-000000000020";

function uuidFrom(key) {
  const hex = createHash("sha1").update(`caswj-seed:${key}`).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

function isoDate(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return date.toISOString().slice(0, 10);
}

function isoDateTime(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return date.toISOString();
}

function slugName(value) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.+|\.+$/g, "")
    .replace(/\.{2,}/g, ".");
}

function localEmail(username) {
  return `${username}+caswj@clocked-in.local`;
}

function money(value) {
  return Math.round(Number(`${Number(value)}e2`)) / 100;
}

function inKindFromMinutes(durationMinutes, hourlyRate) {
  return Math.round((durationMinutes * Math.round(Number(`${hourlyRate}e2`))) / 60) / 100;
}

function onDate(occurredOn, clock) {
  if (!clock) return null;
  const day = occurredOn instanceof Date ? occurredOn : new Date(occurredOn);
  const time = clock instanceof Date ? clock : new Date(clock);
  return new Date(
    Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), time.getUTCHours(), time.getUTCMinutes(), 0, 0),
  ).toISOString();
}

const workbookOrgName = {
  "literary arts society": "Literary Arts Society of West Jordan",
  "visual arts society": "Visual Arts Society of West Jordan",
};

function readPortal(rel) {
  return readFileSync(resolve(portalRoot, rel), "utf8");
}

function sqlString(value) {
  if (value === "null" || value === "null::smallint") return null;
  if (value === "true") return true;
  if (value === "false") return false;
  if (/^-?\d+$/.test(value)) return Number(value);
  if (value.startsWith("'") && value.endsWith("'")) return value.slice(1, -1).replaceAll("''", "'");
  return value;
}

function splitSqlList(text) {
  const items = [];
  let current = "";
  let quote = false;
  let depth = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quote) {
      current += ch;
      if (ch === "'" && text[i + 1] === "'") {
        current += text[++i];
      } else if (ch === "'") {
        quote = false;
      }
      continue;
    }
    if (ch === "'") {
      quote = true;
      current += ch;
      continue;
    }
    if (ch === "(" || ch === "[") depth += 1;
    if (ch === ")" || ch === "]") depth -= 1;
    if (ch === "," && depth === 0) {
      items.push(current.trim());
      current = "";
      continue;
    }
    current += ch;
  }
  if (current.trim()) items.push(current.trim());
  return items;
}

function parseSqlTuples(block) {
  const tuples = [];
  let i = 0;
  while (i < block.length) {
    const start = block.indexOf("(", i);
    if (start < 0) break;
    let depth = 0;
    let quote = false;
    let end = start;
    for (; end < block.length; end += 1) {
      const ch = block[end];
      if (quote) {
        if (ch === "'" && block[end + 1] === "'") end += 1;
        else if (ch === "'") quote = false;
        continue;
      }
      if (ch === "'") quote = true;
      else if (ch === "(") depth += 1;
      else if (ch === ")") {
        depth -= 1;
        if (depth === 0) break;
      }
    }
    tuples.push(splitSqlList(block.slice(start + 1, end)).map(sqlString));
    i = end + 1;
  }
  return tuples;
}

function parsePgTextArray(value) {
  if (value == null) return [];
  if (Array.isArray(value)) return value;
  const text = String(value);
  if (text === "array[]::text[]" || text === "{}") return [];
  const inner = text.replace(/^array\[/, "").replace(/\]$/, "").replace(/^\{/, "").replace(/\}$/, "");
  if (!inner.trim()) return [];
  return splitSqlList(inner).map((item) => {
    const value = sqlString(item);
    if (typeof value === "string" && value.startsWith('"') && value.endsWith('"')) {
      return value.slice(1, -1).replaceAll('\\"', '"');
    }
    return value;
  });
}

function metricKey(name) {
  return name
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replaceAll(/^-|-$/g, "");
}

function metricEntry(name, frequency) {
  if (
    [
      "Participants who live in West Jordan",
      "Participants from other communities",
      "CASWJ funding request",
      "Website site visits",
      "Website unique visitors",
      "Website unique visitors, yearly",
    ].includes(name)
  ) {
    return "typed";
  }
  if (["per_event", "per_rehearsal", "enrollment"].includes(frequency)) return "events";
  if (
    ["Activities", "Rehearsals held", "Fully free activities", "Uses of each named venue", "Days of activity at a location"].includes(
      name,
    ) ||
    name.endsWith(", period total")
  ) {
    return "events";
  }
  if (
    [
      "Volunteer hours",
      "Total earned income",
      "Total public support",
      "Total private support",
      "Total operating expenses",
      "In-kind donations",
    ].includes(name)
  ) {
    return "import";
  }
  return "calculated";
}

const questionsSql = readPortal("supabase/migrations/20261110000002_annual_reports.sql");
const questionsBlock = questionsSql.slice(
  questionsSql.indexOf("cross join (values") + "cross join (values".length,
  questionsSql.indexOf(") as q(key, section, position, label, title, prompt, factors, answer_type, max_entries, shows)"),
);
const reportQuestions = parseSqlTuples(questionsBlock).map((row) => ({
  year: 2026,
  key: row[0],
  version: 1,
  section: row[1],
  position: row[2],
  label: row[3],
  title: row[4],
  prompt: row[5],
  factors: parsePgTextArray(row[6]),
  answerType: row[7],
  maxEntries: row[8],
  required: true,
  shows: row[9],
}));

const rubricSql = readPortal("supabase/migrations/20261111000001_review_board_final.sql");
const rubricBlock = rubricSql.slice(
  rubricSql.indexOf("from (values") + "from (values".length,
  rubricSql.indexOf(") as k(key, score, position, title, prompt)"),
);
const rubricCriteria = parseSqlTuples(rubricBlock).map((row) => ({
  year: 2026,
  key: row[0],
  score: row[1],
  position: row[2],
  title: row[3],
  prompt: row[4],
}));

const budgetSql = readPortal("supabase/migrations/20261106000005_budgets.sql");
const budgetBlock = budgetSql.slice(
  budgetSql.indexOf("insert into public.budget_lines") ,
  budgetSql.indexOf("create trigger budget_lines_audit"),
);
const budgetValues = budgetBlock.slice(budgetBlock.indexOf("values") + "values".length);
const budgetLines = parseSqlTuples(budgetValues).map((row) => ({
  category: row[0],
  groupName: row[1],
  name: row[2],
  matchNames: parsePgTextArray(row[3]),
  isOther: row[4],
  sort: row[5],
  active: true,
}));

const volunteerSql = readPortal("supabase/migrations/20261106000006_volunteer_hours.sql");
const volunteerBlock = volunteerSql.slice(
  volunteerSql.indexOf("insert into public.volunteer_task_categories"),
  volunteerSql.indexOf("create trigger volunteer_task_categories_audit"),
);
const volunteerTaskCategories = parseSqlTuples(volunteerBlock.slice(volunteerBlock.indexOf("values") + "values".length)).map(
  (row) => ({
    name: row[0],
    sort: row[1],
    active: true,
  }),
);

const metrics = [];
const metricVersions = [];

function addMetric(row, version) {
  const key = metricKey(row.name);
  metrics.push({
    key,
    name: row.name,
    area: row.area,
    reportedBy: row.reportedBy,
    source: row.source,
    frequency: row.frequency,
    status: row.status,
    entry: row.entry ?? metricEntry(row.name, row.frequency),
    currentVersion: version.version ?? 1,
  });
  metricVersions.push({
    metricKey: key,
    version: version.version ?? 1,
    definition: version.definition,
    unit: version.unit,
    calculated: version.calculated,
    formula: version.formula,
    periodType: version.periodType,
    originalEffectiveOn: version.effectiveOn ?? null,
    originalReason: version.reason ?? null,
  });
}

const catalogV1 = [
  ["Activities", "programs", "each_ao", "Events list (Task 2.4)", "per_period", "confirmed", "Number of activities. Each session counts once, even within a series: a 12-week class is 12 activities.", "count", true, "Count of the organization's events and sessions in the period.", "calendar_year"],
  ["Rehearsals held", "programs", "each_ao", "Rehearsal records (Task 2.4)", "per_period", "confirmed", "Number of rehearsals or recurring artistic sessions held. Open: confirm what counts as a rehearsal for organizations without rehearsals.", "count", true, "Count of rehearsal records in the period.", "calendar_year"],
  ["Participants present at a rehearsal", "programs", "each_ao", "Rehearsal participation records", "per_rehearsal", "confirmed", "Number of participants present at one rehearsal. A count only; no names.", "count", false, null, "any"],
  ["Participants called to a rehearsal", "programs", "each_ao", "Rehearsal participation records", "per_rehearsal", "confirmed", "Number of participants expected or enrolled for one rehearsal. Open: expected or enrolled, confirm which.", "count", false, null, "any"],
  ["Rehearsal participation rate", "programs", "each_ao", "Calculated", "per_rehearsal", "confirmed", "Share of expected participants who were present.", "percent", true, "Participants present divided by participants expected; N/A when none were expected.", "any"],
  ["Attendance per event", "attendance", "each_ao", "[AO] Event Attendance sheet", "per_event", "confirmed", "Every attendee counted every time they come, including repeat visitors across a series. No de-duplication. Use the best available data (ticket counts, sign-ins, good-faith estimates).", "count", false, null, "calendar_year"],
  ["West Jordan residents at the event", "attendance", "each_ao", "[AO] Event Attendance sheet", "per_event", "confirmed", "Number of attendees at the event who live in West Jordan.", "count", false, null, "calendar_year"],
  ["Non-West Jordan residents at the event", "attendance", "each_ao", "[AO] Event Attendance sheet", "per_event", "confirmed", "Number of attendees at the event who live outside West Jordan.", "count", false, null, "calendar_year"],
  ["Residency unknown at the event", "attendance", "each_ao", "Calculated", "per_event", "confirmed", "Attendees whose city of residence is not known. Shown as unknown, never guessed.", "count", true, "Attendance minus West Jordan residents minus non-West Jordan residents.", "calendar_year"],
  ["Venue capacity for the event", "attendance", "each_ao", "Venue list or the AO", "per_event", "confirmed", "Seating or attendance capacity of the venue as set up for the event.", "count", false, null, "any"],
  ["Capacity utilization", "attendance", "each_ao", "Calculated", "per_event", "confirmed", "How full the venue was for the event.", "percent", true, "Attendance divided by venue capacity, per event; N/A when capacity is missing.", "calendar_year"],
  ["Fully free activities", "attendance", "each_ao", "Events list (Task 2.4)", "per_period", "confirmed", "Number of activities that were completely free to attend.", "count", true, "Count of the period's events marked free.", "calendar_year"],
  ["Free or discounted tickets used", "attendance", "each_ao", "Ticketing reports or sign-in", "per_event", "confirmed", "Number of people who actually used a free or discounted ticket. Only actual use counts, not how many comps or discounts were offered.", "count", false, null, "calendar_year"],
  ["Participants who live in West Jordan", "participation", "each_ao", "Participant City of Residence sheet", "per_period", "confirmed", "Unique participants in the organization during the period who live in West Jordan. A count only.", "count", false, null, "calendar_year"],
  ["Participants from other communities", "participation", "each_ao", "Participant City of Residence sheet", "per_period", "confirmed", "Unique participants in the organization during the period who live outside West Jordan. A count only.", "count", false, null, "calendar_year"],
  ["Total participants", "participation", "each_ao", "Calculated", "per_period", "confirmed", "Unique participants in the organization during the period.", "count", true, "Participants who live in West Jordan plus participants from other communities.", "calendar_year"],
  ["Percent of participants from West Jordan", "participation", "each_ao", "Calculated", "per_period", "confirmed", "Share of the period's participants who live in West Jordan.", "percent", true, "Participants who live in West Jordan divided by total participants; N/A when there are none.", "calendar_year"],
  ["Volunteer hours", "volunteers", "each_ao", "Clockify through the Volunteer Hours sheet (Task 2.7)", "monthly", "confirmed", "Hours of volunteer service given to the organization, recorded through the year rather than reconstructed at the end.", "hours", false, null, "calendar_year"],
  ["Unique volunteers", "volunteers", "each_ao", "Calculated from the volunteer log", "per_period", "confirmed", "Number of different volunteers who logged time in the period.", "count", true, "Count of distinct volunteers in the volunteer log for the period.", "calendar_year"],
  ["Volunteer entries", "volunteers", "each_ao", "Calculated from the volunteer log", "per_period", "confirmed", "Number of volunteer time entries in the period.", "count", true, "Count of volunteer log entries for the period.", "calendar_year"],
  ["In-kind value of volunteer time", "volunteers", "each_ao", "Calculated", "per_period", "open", "Value of volunteer time. Open: confirm where each year's Utah volunteer rate comes from and when a professional rate applies.", "dollars", true, "Hours times the hourly rate: the year's Utah volunteer rate, or an approved professional billing rate for that volunteer.", "calendar_year"],
  ["Total earned income", "finance", "each_ao", "Budget & Actuals sheet (Task 2.6)", "per_period", "confirmed", "Ticket sales, participant fees or tuition, merchandise and concessions, cast DVD and T-shirt sales, and other earned income.", "dollars", false, null, "fiscal_year"],
  ["Total public support", "finance", "each_ao", "Budget & Actuals sheet (Task 2.6)", "per_period", "confirmed", "CASWJ funding, city, state, county, and other public support.", "dollars", false, null, "fiscal_year"],
  ["Total private support", "finance", "each_ao", "Budget & Actuals sheet (Task 2.6)", "per_period", "confirmed", "Business and corporate donations or grants, business and individual donations, fundraising events, and other private support.", "dollars", false, null, "fiscal_year"],
  ["Total operating revenue", "finance", "each_ao", "Calculated", "per_period", "confirmed", "All operating revenue. Excludes in-kind.", "dollars", true, "Total earned income plus total public support plus total private support.", "fiscal_year"],
  ["Total operating expenses", "finance", "each_ao", "Budget & Actuals sheet (Task 2.6)", "per_period", "confirmed", "All operating expenses on the Budget Template. Excludes in-kind.", "dollars", false, null, "fiscal_year"],
  ["In-kind donations", "finance", "each_ao", "Budget & Actuals sheet (Task 2.6)", "per_period", "confirmed", "In-kind services and goods, kept apart from revenue and expenses.", "dollars", false, null, "fiscal_year"],
  ["CASWJ funding request", "finance", "each_ao", "Proposed budget", "per_period", "confirmed", "Amount the organization requests from CASWJ in its proposed budget for the fiscal year.", "dollars", false, null, "fiscal_year"],
  ["Funding request growth", "finance", "each_ao", "Calculated", "per_period", "confirmed", "Change in the CASWJ funding request from the previous fiscal year.", "percent", true, "This year's request minus last year's, divided by last year's; N/A (new) when last year's request was zero or missing.", "fiscal_year"],
  ["Contributed revenue", "finance", "each_ao", "CASWJ KPI MASTER", "per_period", "open", "Revenue given to the organization. Open: confirm which budget lines count as contributed.", "dollars", true, "Open: to be confirmed by Dillon.", "any"],
  ["Self-generated revenue", "finance", "each_ao", "CASWJ KPI MASTER", "per_period", "open", "Revenue the organization raises itself. Open: confirm the formula (contributed plus earned, or another).", "dollars", true, "Open: to be confirmed by Dillon.", "any"],
  ["Days of activity at a location", "locations", "each_ao", "UA&M Project Activity Location sheet", "per_period", "confirmed", "Number of days of activity at one street location, for the Utah Arts & Museums grant. No home addresses; Utah only.", "count", false, null, "fiscal_year"],
  ["Uses of each named venue", "venues", "each_ao", "Events list (Task 2.4)", "per_period", "open", "Number of uses of each named venue by type (event, audition, exhibit). Open: confirm the venue list.", "count", true, "Count of the period's events at each venue, by use type.", "calendar_year"],
  ["Leadership compliance status", "compliance", "each_ao", "Onboarding checklists", "per_period", "confirmed", "Complete only when every key volunteer and committee member has every required compliance item; In progress when one or more items remain; Incomplete otherwise.", "status", true, "From the onboarding checklists of the organization's key volunteers and committee members.", "calendar_year"],
  ["Website site visits", "website", "caswj", "Wix reports", "monthly", "confirmed", "Visits to wjarts.org in the month, from Wix reports. The Wix report name is to be confirmed from an export.", "count", false, null, "calendar_year"],
  ["Website unique visitors", "website", "caswj", "Wix reports", "monthly", "confirmed", "Unique visitors to wjarts.org in the month, from Wix reports. The Wix report name is to be confirmed from an export.", "count", false, null, "calendar_year"],
];

for (const row of catalogV1) {
  addMetric(
    { name: row[0], area: row[1], reportedBy: row[2], source: row[3], frequency: row[4], status: row[5] },
    { definition: row[6], unit: row[7], calculated: row[8], formula: row[9], periodType: row[10] },
  );
}

const laterMetrics = [
  ["Tickets sold", "attendance", "each_ao", "Ticketing reports", "per_event", "confirmed", "Tickets paid for at any price, discounted tickets included.", "count", false, null, "calendar_year"],
  ["Complimentary tickets", "attendance", "each_ao", "Ticketing reports", "per_event", "confirmed", "Tickets given at no charge, Insider seats included.", "count", false, null, "calendar_year"],
  ["Tickets issued", "attendance", "each_ao", "Calculated", "per_event", "confirmed", "Every ticket created for the event, paid or complimentary.", "count", true, "Tickets sold plus complimentary tickets; N/A when either is missing.", "calendar_year"],
  ["Tickets checked in", "attendance", "each_ao", "Ticketing check-in or door count", "per_event", "confirmed", "Tickets scanned or marked at the door. Attendance stays a separate number, since it includes walk-ins without tickets.", "count", false, null, "calendar_year"],
  ["Participants enrolled for a rehearsal", "programs", "each_ao", "Rehearsal participation records", "per_rehearsal", "confirmed", "Performers and crew enrolled in the production or group the rehearsal belongs to. A count only; no names.", "count", false, null, "any"],
  ["Participants enrolled", "participation", "each_ao", "Participant enrollment form", "enrollment", "confirmed", "People enrolled in the organization's programs for the calendar year through the Program Participant Enrollment form, each person counted once. A count only.", "count", false, null, "calendar_year"],
  ["Enrolled participants by age range", "participation", "each_ao", "Participant enrollment form", "enrollment", "confirmed", "Enrolled participants in each age range on the form (Under 13, 13 to 17, 18 to 24, 25 to 34, 35 to 54, 55 to 64, 65 and over). Never crossed with ZIP code. A count only.", "count", false, null, "calendar_year"],
  ["Enrolled participants by ZIP code", "participation", "each_ao", "Participant enrollment form", "enrollment", "confirmed", "Enrolled participants by the ZIP code they gave on the form. Never crossed with age range. A count only.", "count", false, null, "calendar_year"],
  ["Enrolled participants by role", "participation", "each_ao", "Participant enrollment form", "enrollment", "confirmed", "Enrolled participants who chose each role on the form. People may choose several, so these can add up to more than the total. A count only.", "count", false, null, "calendar_year"],
  ["Enrolled participants by how they heard", "participation", "each_ao", "Participant enrollment form", "enrollment", "confirmed", 'Enrolled participants who chose each answer to "How did you hear about your program or CASWJ?". People may choose several or none. A count only.', "count", false, null, "calendar_year"],
  ["Enrolled participants who live in West Jordan", "participation", "each_ao", "Participant enrollment form", "enrollment", "confirmed", 'Enrolled participants who marked "I am a resident of West Jordan City" on the form. A count only.', "count", false, null, "calendar_year"],
  ["Enrolled participants from other communities", "participation", "each_ao", "Participant enrollment form", "enrollment", "confirmed", 'Enrolled participants who did not mark "I am a resident of West Jordan City" on the form. A count only.', "count", false, null, "calendar_year"],
];

for (const row of laterMetrics) {
  addMetric(
    { name: row[0], area: row[1], reportedBy: row[2], source: row[3], frequency: row[4], status: row[5] },
    { definition: row[6], unit: row[7], calculated: row[8], formula: row[9], periodType: row[10] },
  );
}

const totals = [
  ["Attendance, period total", "attendance", "each_ao", "Events list (Task 2.4)", "per_period", "confirmed", "events", "Everyone counted at the period's activities, added up from each event's attendance. Auditions and cancelled or removed events are not included. Not the same as tickets sold.", true, "Sum of Attendance per event over the period's activities; events without it entered are listed as not entered."],
  ["West Jordan residents at events, period total", "attendance", "each_ao", "Events list (Task 2.4)", "per_period", "confirmed", "events", "Attendees who live in West Jordan, added up over the period's activities.", true, "Sum of West Jordan residents at the event over the period's activities."],
  ["Non-West Jordan residents at events, period total", "attendance", "each_ao", "Events list (Task 2.4)", "per_period", "confirmed", "events", "Attendees who live outside West Jordan, added up over the period's activities.", true, "Sum of Non-West Jordan residents at the event over the period's activities."],
  ["Residency unknown at events, period total", "attendance", "each_ao", "Events list (Task 2.4)", "per_period", "confirmed", "events", "Attendees whose city of residence is not known, added up over the period's activities. Never guessed.", true, "Sum of Residency unknown at the event over the period's activities (events with attendance and both residency counts entered)."],
  ["Free or discounted tickets used, period total", "attendance", "each_ao", "Events list (Task 2.4)", "per_period", "confirmed", "events", "People who actually used a free or discounted ticket, added up over the period's activities.", true, "Sum of Free or discounted tickets used over the period's activities."],
  ["Tickets sold, period total", "attendance", "each_ao", "Events list (Task 2.4)", "per_period", "confirmed", "events", "Tickets paid for at any price, added up over the period's activities. Not attendance.", true, "Sum of Tickets sold over the period's activities."],
  ["Complimentary tickets, period total", "attendance", "each_ao", "Events list (Task 2.4)", "per_period", "confirmed", "events", "Tickets given at no charge, Insider seats included, added up over the period's activities.", true, "Sum of Complimentary tickets over the period's activities."],
  ["Tickets issued, period total", "attendance", "each_ao", "Events list (Task 2.4)", "per_period", "confirmed", "events", "Every ticket created, paid or complimentary, added up over the period's activities.", true, "Sum of Tickets issued (sold plus complimentary) over the period's activities with both entered."],
  ["Tickets checked in, period total", "attendance", "each_ao", "Events list (Task 2.4)", "per_period", "confirmed", "events", "Tickets scanned or marked at the door, added up over the period's activities. Not attendance.", true, "Sum of Tickets checked in over the period's activities."],
  ["Website site visits, yearly", "website", "caswj", "Calculated from the monthly Wix figures", "per_period", "confirmed", "calculated", "Visits to wjarts.org in the calendar year: the twelve monthly figures added up.", true, "Sum of Website site visits for January to December; incomplete while any month is not entered."],
  ["Website unique visitors, yearly", "website", "caswj", "Wix reports (yearly)", "per_period", "confirmed", "typed", "Unique visitors to wjarts.org in the calendar year, typed from Wix's yearly report. Not added up from months, since the same visitor comes back in different months.", false, null],
];

for (const row of totals) {
  addMetric(
    { name: row[0], area: row[1], reportedBy: row[2], source: row[3], frequency: row[4], status: row[5], entry: row[6] },
    { definition: row[7], unit: "count", calculated: row[8], formula: row[9], periodType: "calendar_year" },
  );
}

const version2 = [
  ["Participants called to a rehearsal", "Performers and crew called to that rehearsal. A count only; no names.", "count", false, null, "any"],
  ["Participants present at a rehearsal", "Performers and crew present at one rehearsal (cast, musicians, singers, stage crew, tech, student helpers); not directors or staff. A count only; no names.", "count", false, null, "any"],
  ["Rehearsal participation rate", "Share of those called to the rehearsal who were present.", "percent", true, "Participants present divided by participants called; N/A when none were called.", "any"],
  ["Rehearsals held", "Number of rehearsals held: full-group rehearsals, sectionals and small groups, tech and dress rehearsals, and classes or workshops for the group's own members. A class open to the public is a Class event instead.", "count", true, "Count of rehearsal records in the period, not counting cancelled or removed ones.", "calendar_year"],
];
for (const row of version2) {
  const key = metricKey(row[0]);
  const metric = metrics.find((item) => item.key === key);
  metric.currentVersion = 2;
  metricVersions.push({
    metricKey: key,
    version: 2,
    definition: row[1],
    unit: row[2],
    calculated: row[3],
    formula: row[4],
    periodType: row[5],
    originalEffectiveOn: "2026-01-01",
    originalReason: "Dillon's rehearsal and ticket answers, 2026-11-06",
  });
}

const { emailTemplateDefaults } = await import(
  pathToFileURL("/Users/jasonbaddley/code/master-community/apps/timetrack/emails/defaults.ts").href
);
const emailTemplates = emailTemplateDefaults.map((row) => ({
  purpose: row.for,
  name: row.name,
  subject: row.subject,
  heading: row.heading,
  preview: row.preview,
  template: row.html,
  isEnabled: true,
  version: 1,
}));

const societyRole = (id, code, name, description, scope) => ({
  id,
  code,
  name,
  description,
  scope,
  isSystem: false,
  active: true,
  level: "any",
  tenantScoped: true,
});

const payload = {
  review: {
    purpose:
      "Review packet for the master CASWJ tenant seed. Values below include the 2026-12-17 review decisions. The seed script that ingests it has not been written yet.",
    decisions: {
      tenantId: "Use the proposed seed id c5a10000-ca5a-4000-8000-000000000001.",
      superadmins: "Jason Baddley <jasonbaddley@gmail.com> and Dillon Workman <executivedirector@wjarts.org>.",
      optionalSample: "Do not include fictional example.com sample people or contacts.",
      workbook: "Include workbook organizations, projects, categories, people, tags, and hours.",
      roleScope: "Keep original portal scopes society and ao.",
      globalPermissions: "Keep invite.code and reset.code as global permissions.",
    },
    tenantKey: "caswj",
    sources: [
      {
        path: "/Users/jasonbaddley/code/caswj-portal/supabase/production/start.sql",
        usedFor: "Production organizations, roles, founding administrator, reporting periods, and 2026 report-year dates.",
      },
      {
        path: "/Users/jasonbaddley/code/caswj-portal/supabase/migrations/*.sql",
        usedFor:
          "Catalog rows that originally shipped inside portal migrations: permissions, positions, onboarding, metrics, budget lines, volunteer categories, report questions, rubric, service scopes, calendar and reminder settings.",
      },
      {
        path: "/Users/jasonbaddley/code/caswj-portal/supabase/seed.sql",
        usedFor: "Dev sample people and contacts. Excluded from this seed after review.",
      },
      {
        path: "/Users/jasonbaddley/code/clocked-in/scripts/caswj-workbook.ts and seed-caswj.ts",
        usedFor: "Original Time Track CASWJ tenant name, theme, labels, volunteer rate, and founding Time Track users.",
      },
      {
        path: WORKBOOK_PATH,
        usedFor: "Named 2026 volunteer workbook: groups, projects, categories, people, tags, and hour rows.",
      },
      {
        path: "/Users/jasonbaddley/code/master-community/apps/timetrack/emails/defaults.ts",
        usedFor: "Default Time Track email templates created when a tenant is first opened.",
      },
      {
        path: "local database platform.tenant slug=caswj",
        usedFor: "Current local tenant shell already created through admin: description, website, and brand file paths.",
      },
    ],
    mappingNotes: [
      "Original portal tables had no tenantId. Every tenant-owned row below is meant to belong to the CASWJ tenant.",
      "Original portal people are now auth.User plus platform.UserProfile. Memberships now point at userId.",
      "Current Role rows require code, isSystem, and level. Portal role codes below are proposed mappings; original portal roles had names only.",
      "Portal roles keep the original scopes: society for CASWJ-wide roles and ao for AO roles.",
      "Workbook group names Literary Arts Society and Visual Arts Society map onto the portal organization names Literary Arts Society of West Jordan and Visual Arts Society of West Jordan.",
      "This file includes real volunteer names, emails, and zip codes from the 2026 workbook. Keep it local.",
      "contacts.import was removed in the original portal and is omitted here.",
      "MetricVersion in the current schema has no effectiveOn or reason. Those original values are kept as originalEffectiveOn and originalReason for review.",
      "Participants expected at a rehearsal was renamed Participants called to a rehearsal; version 2 is the current meaning.",
      "The original 2026 question list starts financial_planning at p02. There is no p01 in the original seed.",
      "Finance form links were never seeded; administrators added the five production forms on screen. Names and icons are listed as proposedOptional.",
      "Passwords are omitted. Time Track seed required SEED_SUPERADMIN_PASSWORD and printed a one-time dworkman password.",
    ],
    openDecisions: [],
    excludedFromInitialSeed: [
      "Sample people, contacts, import batches, and onboarding completions from caswj-portal/supabase/seed.sql.",
      "Venues, venue setups, calendar partners, finance form URLs, org profiles, annual report answers, meetings, and reminder ticks. Original portal did not seed these.",
      "Release history, feedback, audit events, and operational records.",
      "Passwords, API keys, webhook secrets, and reminder run keys.",
    ],
    currentLocalDatabase: {
      caswjTenantAlreadyExists: true,
      caswjTenantId: "20dd8361-2b39-45bf-99de-3f1bbce11062",
      caswjOrganizations: 0,
      portalCatalogRows: "empty (metrics, positions, and related catalogs are not present)",
      note: "A CASWJ tenant shell already exists locally. The seed will create the proposed seed id instead of reusing that shell.",
    },
    counts: {},
  },
  platform: {
    theme: {
      id: THEME_ID,
      name: "CASWJ",
      tenantOwned: true,
      primary: "#001836",
      primaryForeground: "#FFFFFF",
      highlight: "#D4AC59",
      accent: "#FF5E9F",
      success: "#4EBFAE",
      surface: "#FFFFFF",
      surfaceForeground: "#001836",
      foreground: "#001836",
      chartColor: "#001836",
      headingFont: "HelveticaNeue",
      bodyFont: "AvenirNext",
      categoricalPalette: ["#001836", "#D4AC59", "#4EBFAE", "#FF5E9F", "#738091", "#EAD6AC"],
      sequentialPalette: ["#E8EEF4", "#9AADC2", "#4A6580", "#001836", "#000D1A"],
      divergingPalette: ["#FF5E9F", "#FF9EC4", "#FFD6E6", "#FFFFFF", "#B8E8DE", "#4EBFAE", "#001836"],
    },
    defaultTheme: {
      id: "44444444-4444-4444-8444-444444444441",
      name: "Arts IS",
      tenantOwned: false,
      note: "Platform default theme. Needed before any tenant can be created. Current local row is named Civic Arts.",
    },
    tenant: {
      id: TENANT_ID,
      name: "Cultural Arts Society of West Jordan",
      slug: "caswj",
      publicSlug: null,
      description: "Artistic organizations of the Cultural Arts Society of West Jordan.",
      websiteUrl: "https://wjarts.org",
      parentWebsiteLink: "https://wjarts.org",
      defaultRateType: "Volunteer",
      markUrl: "/brand/caswj_flame_badge_100.png",
      wordmarkUrl: "/brand/caswj_text_white_transparent.svg",
      wordmarkOnLightUrl: "/brand/caswj_text_blue_transparent.svg",
      accentImageUrl: null,
      preferences: {
        allowTimeEntryEditing: true,
        allowVolunteersToAddVolunteers: false,
        entityLabels: {
          tenant: "Tenant",
          project: "Project / Event",
          organization: "Group",
          taskCategory: "Task Category",
        },
        feedbackNotifyUserIds: [],
        emailSettings: {
          LoggedTime: "immediate",
          UnclassifiedEntry: "immediate",
          FeedbackReceived: true,
          FeedbackNotify: true,
          FeedbackCompleted: true,
          AccessRequestReceived: true,
          AccessRequestDecided: true,
          NeedSubmitted: true,
          NeedDecided: true,
          VolunteerMessage: true,
        },
        portalOrigin: "https://portal.wjarts.org",
        portalDirectoryCron: null,
        portalSignIn: false,
        portalDirectorySync: false,
      },
    },
    permissions: [
      { key: "system.admin", description: "Full administration of the portal" },
      { key: "people.read", description: "View people and memberships in the organization" },
      { key: "contacts.read", description: "View contacts in the organization" },
      { key: "audit.read", description: "View change history for the organization" },
      { key: "orgs.read_all", description: "Read people, contacts, and history in every organization (CASWJ memberships only)" },
      { key: "reports.enter", description: "See and enter report numbers for the organization (CASWJ memberships: every organization)" },
      { key: "reports.submit", description: "Submit the organization's report numbers for a period, which locks them" },
      { key: "finance.read", description: "See the organization's budget and actual figures (CASWJ memberships: every organization)" },
      { key: "volunteers.names", description: "See adult volunteer names and emails on volunteer hour entries (CASWJ memberships: every organization)" },
      { key: "summary.combined", description: "See the combined CASWJ annual summary, read only (CASWJ memberships only)" },
      { key: "reports.board_read", description: "Read submitted check-ins and, during board review, annual reports (CASWJ memberships only)" },
      { key: "people.contact", description: "See phone, mailing address, and other email of people in the organization (CASWJ memberships: every organization)" },
      { key: "calendar.propose", description: "See the season calendar and propose Tentative events for the organization" },
      { key: "invite.code", description: "Send invite codes" },
      { key: "reset.code", description: "Send reset codes" },
    ],
    roles: [
      {
        id: ADMIN_ROLE_ID,
        code: "ADMIN",
        name: "Admin",
        description: "Tenant administrator for Time Track and tenant membership.",
        scope: "tenant",
        isSystem: true,
        active: true,
        level: "any",
        tenantScoped: false,
      },
      {
        id: VOLUNTEER_ROLE_ID,
        code: "VOLUNTEER",
        name: "Volunteer",
        description: "Default Time Track member role.",
        scope: "tenant",
        isSystem: true,
        active: true,
        level: "any",
        tenantScoped: false,
      },
      societyRole("00000000-0000-4000-8100-000000000001", "SYSTEM_ADMIN", "System administrator", "Full administration.", "society"),
      societyRole("00000000-0000-4000-8100-000000000002", "CASWJ_STAFF", "CASWJ staff", "Reads every organization.", "society"),
      societyRole("00000000-0000-4000-8100-000000000003", "AO_LEADER", "AO leader", "Leads one artistic organization.", "ao"),
      societyRole("00000000-0000-4000-8100-000000000004", "CONTRIBUTOR", "Contributor", "Contributes to one artistic organization.", "ao"),
      societyRole("00000000-0000-4000-8100-000000000005", "BOARD_REVIEWER", "Board reviewer", "Reads and scores the annual reports.", "society"),
    ],
    rolePermissions: [
      { roleId: "00000000-0000-4000-8100-000000000001", permissionKey: "system.admin", allowed: true },
      { roleId: "00000000-0000-4000-8100-000000000002", permissionKey: "orgs.read_all", allowed: true },
      { roleId: "00000000-0000-4000-8100-000000000002", permissionKey: "reports.enter", allowed: true },
      { roleId: "00000000-0000-4000-8100-000000000002", permissionKey: "finance.read", allowed: true },
      { roleId: "00000000-0000-4000-8100-000000000002", permissionKey: "volunteers.names", allowed: true },
      { roleId: "00000000-0000-4000-8100-000000000002", permissionKey: "people.contact", allowed: true },
      { roleId: "00000000-0000-4000-8100-000000000003", permissionKey: "people.read", allowed: true },
      { roleId: "00000000-0000-4000-8100-000000000003", permissionKey: "contacts.read", allowed: true },
      { roleId: "00000000-0000-4000-8100-000000000003", permissionKey: "audit.read", allowed: true },
      { roleId: "00000000-0000-4000-8100-000000000003", permissionKey: "reports.enter", allowed: true },
      { roleId: "00000000-0000-4000-8100-000000000003", permissionKey: "reports.submit", allowed: true },
      { roleId: "00000000-0000-4000-8100-000000000003", permissionKey: "finance.read", allowed: true },
      { roleId: "00000000-0000-4000-8100-000000000003", permissionKey: "volunteers.names", allowed: true },
      { roleId: "00000000-0000-4000-8100-000000000003", permissionKey: "people.contact", allowed: true },
      { roleId: "00000000-0000-4000-8100-000000000003", permissionKey: "calendar.propose", allowed: true },
      { roleId: "00000000-0000-4000-8100-000000000004", permissionKey: "people.read", allowed: true },
      { roleId: "00000000-0000-4000-8100-000000000004", permissionKey: "contacts.read", allowed: true },
      { roleId: "00000000-0000-4000-8100-000000000004", permissionKey: "reports.enter", allowed: true },
      { roleId: "00000000-0000-4000-8100-000000000005", permissionKey: "summary.combined", allowed: true },
      { roleId: "00000000-0000-4000-8100-000000000005", permissionKey: "reports.board_read", allowed: true },
    ],
    organizations: [
      {
        id: "00000000-0000-4000-8000-000000000001",
        name: "Cultural Arts Society of West Jordan",
        shortName: "CASWJ",
        kind: "society",
        active: true,
      },
      { id: "00000000-0000-4000-8000-000000000002", name: "Jordan River Chamber Orchestra", shortName: "Jordan River Chamber Orchestra", kind: "ao", active: true },
      { id: "00000000-0000-4000-8000-000000000003", name: "Literary Arts Society of West Jordan", shortName: "Literary Arts Society of West Jordan", kind: "ao", active: true },
      { id: "00000000-0000-4000-8000-000000000004", name: "Sugar Factory Playhouse", shortName: "Sugar Factory Playhouse", kind: "ao", active: true },
      { id: "00000000-0000-4000-8000-000000000005", name: "Visual Arts Society of West Jordan", shortName: "Visual Arts Society of West Jordan", kind: "ao", active: true },
      { id: "00000000-0000-4000-8000-000000000006", name: "West Jordan Community Band", shortName: "West Jordan Community Band", kind: "ao", active: true },
      { id: "00000000-0000-4000-8000-000000000007", name: "West Jordan Jazz Band", shortName: "West Jordan Jazz Band", kind: "ao", active: true },
      { id: "00000000-0000-4000-8000-000000000008", name: "West Jordan Symphony", shortName: "West Jordan Symphony", kind: "ao", active: true },
      { id: "00000000-0000-4000-8000-000000000009", name: "West Jordan Winds", shortName: "West Jordan Winds", kind: "ao", active: true },
      { id: "00000000-0000-4000-8000-000000000010", name: "West Jordan Youth Theatre", shortName: "West Jordan Youth Theatre", kind: "ao", active: true },
    ],
    users: [
      {
        id: DILLON_ID,
        name: "Dillon Workman",
        email: "executivedirector@wjarts.org",
        username: "dworkman",
        emailVerified: true,
        isSample: false,
        isSuperAdmin: true,
        mustChangePassword: true,
        source: "review 2026-12-17: superadmin; portal production email",
        profile: {
          firstName: "Dillon",
          lastName: "Workman",
          displayName: "Dillon Workman",
          timezone: "America/Denver",
          preferenceTheme: "system",
        },
      },
      {
        id: JASON_ID,
        name: "Jason Baddley",
        email: "jasonbaddley@gmail.com",
        username: "jbaddley",
        emailVerified: true,
        isSample: false,
        isSuperAdmin: true,
        mustChangePassword: false,
        source: "review 2026-12-17: superadmin",
        profile: {
          firstName: "Jason",
          lastName: "Baddley",
          displayName: "Jason Baddley",
          timezone: "America/Denver",
          preferenceTheme: "system",
        },
      },
    ],
    allowedEmails: [
      { email: "executivedirector@wjarts.org", userId: DILLON_ID },
      { email: "jasonbaddley@gmail.com", userId: JASON_ID },
    ],
    tenantMemberships: [
      { userId: DILLON_ID, roleId: ADMIN_ROLE_ID, rateType: "Volunteer", isActive: true },
      { userId: JASON_ID, roleId: ADMIN_ROLE_ID, rateType: "Volunteer", isActive: true },
    ],
    organizationMemberships: [
      {
        userId: DILLON_ID,
        organizationId: "00000000-0000-4000-8000-000000000001",
        roleId: "00000000-0000-4000-8100-000000000001",
        startsOn: "2026-01-01",
        endsOn: null,
      },
    ],
    reportingPeriods: [
      { kind: "calendar_year", name: "2025", startsOn: "2025-01-01", endsOn: "2025-12-31", organizationId: null },
      { kind: "calendar_year", name: "2026", startsOn: "2026-01-01", endsOn: "2026-12-31", organizationId: null },
      { kind: "fiscal_year", name: "FY 2024-2025", startsOn: "2024-07-01", endsOn: "2025-06-30", organizationId: null },
      { kind: "fiscal_year", name: "FY 2025-2026", startsOn: "2025-07-01", endsOn: "2026-06-30", organizationId: null },
      { kind: "fiscal_year", name: "FY 2026-2027", startsOn: "2026-07-01", endsOn: "2027-06-30", organizationId: null },
    ],
    serviceScopes: [
      { key: "openid", description: "Sign in and receive a stable person id", kind: "sign_in" },
      { key: "profile", description: "Name on the sign-in token", kind: "sign_in" },
      { key: "email", description: "Email on the sign-in token", kind: "sign_in" },
      { key: "memberships", description: "Active memberships and positions on the sign-in token", kind: "sign_in" },
      { key: "people.read", description: "Read people", kind: "read" },
      { key: "organizations.read", description: "Read organizations", kind: "read" },
      { key: "roles.read", description: "Read portal roles", kind: "read" },
      { key: "memberships.read", description: "Read memberships", kind: "read" },
      { key: "positions.read", description: "Read position holdings", kind: "read" },
    ],
  },
  portal: {
    positions: [
      { id: "00000000-0000-4000-8500-000000000001", name: "Chair", seesOnboarding: true, boardSeat: false, active: true },
      { id: "00000000-0000-4000-8500-000000000002", name: "Vice Chair", seesOnboarding: true, boardSeat: false, active: true },
      { id: "00000000-0000-4000-8500-000000000003", name: "Secretary", seesOnboarding: false, boardSeat: true, active: true },
      { id: "00000000-0000-4000-8500-000000000004", name: "Treasurer", seesOnboarding: false, boardSeat: true, active: true },
      { id: "00000000-0000-4000-8500-000000000005", name: "Marketing/Communications", seesOnboarding: false, boardSeat: false, active: true },
      { id: "00000000-0000-4000-8500-000000000006", name: "Social Media", seesOnboarding: false, boardSeat: false, active: true },
      { id: "00000000-0000-4000-8500-000000000007", name: "Fundraising Representative", seesOnboarding: false, boardSeat: false, active: true },
      { id: "00000000-0000-4000-8500-000000000008", name: "Director", seesOnboarding: false, boardSeat: false, active: true },
      { id: "00000000-0000-4000-8500-000000000009", name: "Producer", seesOnboarding: false, boardSeat: false, active: true },
      { id: "00000000-0000-4000-8500-000000000010", name: "24-hour contact", seesOnboarding: false, boardSeat: false, active: true },
      { id: "00000000-0000-4000-8500-000000000011", name: "President", seesOnboarding: false, boardSeat: true, active: true },
      { id: "00000000-0000-4000-8500-000000000012", name: "Vice President", seesOnboarding: false, boardSeat: true, active: true },
      { id: "00000000-0000-4000-8500-000000000013", name: "Board Member", seesOnboarding: false, boardSeat: true, active: true },
    ],
    financePositions: [{ positionId: "00000000-0000-4000-8500-000000000004" }],
    onboardingItems: [
      { id: "00000000-0000-4000-8600-000000000001", name: "Time Track access", everyYear: false, automatic: null, active: true },
      { id: "00000000-0000-4000-8600-000000000002", name: "wjarts.org email", everyYear: false, automatic: null, active: true },
      { id: "00000000-0000-4000-8600-000000000003", name: "Added to ops chat", everyYear: false, automatic: null, active: true },
      { id: "00000000-0000-4000-8600-000000000004", name: "Added to announcements chat", everyYear: false, automatic: null, active: true },
      { id: "00000000-0000-4000-8600-000000000005", name: "Added to internal newsletter", everyYear: false, automatic: null, active: true },
      { id: "00000000-0000-4000-8600-000000000006", name: "Background check consent", everyYear: false, automatic: null, active: true },
      { id: "00000000-0000-4000-8600-000000000007", name: "Code of conduct and ethics policy signed", everyYear: true, automatic: null, active: true },
      { id: "00000000-0000-4000-8600-000000000008", name: "Conflict of interest form signed", everyYear: true, automatic: null, active: true },
      { id: "00000000-0000-4000-8600-000000000009", name: "Attended CASWJ orientation", everyYear: false, automatic: null, active: true },
      { id: "00000000-0000-4000-8600-000000000010", name: "Participant enrollment form", everyYear: false, automatic: null, active: true },
      { id: "00000000-0000-4000-8600-000000000011", name: "Committee Member Enrollment & CASWJ Email Request form", everyYear: false, automatic: null, active: true },
      { id: "00000000-0000-4000-8600-000000000012", name: "Portal access granted", everyYear: false, automatic: "portal_access", active: true },
    ],
    onboardingGroups: [
      { id: "00000000-0000-4000-8700-000000000001", name: "Admin", chairVisible: false, active: true },
      { id: "00000000-0000-4000-8700-000000000002", name: "Staff", chairVisible: false, active: true },
      { id: "00000000-0000-4000-8700-000000000003", name: "Board member", chairVisible: false, active: true },
      { id: "00000000-0000-4000-8700-000000000004", name: "AO committee member", chairVisible: true, active: true },
      { id: "00000000-0000-4000-8700-000000000005", name: "Key volunteer", chairVisible: true, active: true },
      { id: "00000000-0000-4000-8700-000000000006", name: "Volunteer", chairVisible: true, active: true },
    ],
    onboardingGroupItems: [
      { groupId: "00000000-0000-4000-8700-000000000001", itemIds: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12] },
      { groupId: "00000000-0000-4000-8700-000000000002", itemIds: [1, 2, 3, 4, 5, 6, 7, 8, 10, 12] },
      { groupId: "00000000-0000-4000-8700-000000000003", itemIds: [1, 2, 5, 6, 7, 8, 9, 10, 12] },
      { groupId: "00000000-0000-4000-8700-000000000004", itemIds: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] },
      { groupId: "00000000-0000-4000-8700-000000000005", itemIds: [1, 4, 5, 6, 7, 8, 10, 12] },
      { groupId: "00000000-0000-4000-8700-000000000006", itemIds: [1, 5, 10] },
    ].flatMap((group) =>
      group.itemIds.map((item, index) => ({
        groupId: group.groupId,
        itemId: `00000000-0000-4000-8600-${String(item).padStart(12, "0")}`,
        position: index + 1,
      })),
    ),
    metrics,
    metricVersions,
    enrollmentMetrics: [
      { role: "total", metricKey: "participants-enrolled" },
      { role: "age_range", metricKey: "enrolled-participants-by-age-range" },
      { role: "zip", metricKey: "enrolled-participants-by-zip-code" },
      { role: "role", metricKey: "enrolled-participants-by-role" },
      { role: "heard", metricKey: "enrolled-participants-by-how-they-heard" },
      { role: "west_jordan", metricKey: "enrolled-participants-who-live-in-west-jordan" },
      { role: "other_residents", metricKey: "enrolled-participants-from-other-communities" },
    ],
    itemMetrics: [
      { role: "attendance", metricKey: "attendance-per-event" },
      { role: "west_jordan", metricKey: "west-jordan-residents-at-the-event" },
      { role: "other_residents", metricKey: "non-west-jordan-residents-at-the-event" },
      { role: "capacity", metricKey: "venue-capacity-for-the-event" },
      { role: "free_used", metricKey: "free-or-discounted-tickets-used" },
      { role: "sold", metricKey: "tickets-sold" },
      { role: "complimentary", metricKey: "complimentary-tickets" },
      { role: "checked_in", metricKey: "tickets-checked-in" },
    ],
    totalMetrics: [
      { role: "activities", metricKey: "activities" },
      { role: "free_activities", metricKey: "fully-free-activities" },
      { role: "rehearsals", metricKey: "rehearsals-held" },
      { role: "attendance", metricKey: "attendance-period-total" },
      { role: "west_jordan", metricKey: "west-jordan-residents-at-events-period-total" },
      { role: "other_residents", metricKey: "non-west-jordan-residents-at-events-period-total" },
      { role: "unknown", metricKey: "residency-unknown-at-events-period-total" },
      { role: "free_used", metricKey: "free-or-discounted-tickets-used-period-total" },
      { role: "sold", metricKey: "tickets-sold-period-total" },
      { role: "complimentary", metricKey: "complimentary-tickets-period-total" },
      { role: "issued", metricKey: "tickets-issued-period-total" },
      { role: "checked_in", metricKey: "tickets-checked-in-period-total" },
      { role: "site_visits_year", metricKey: "website-site-visits-yearly" },
    ],
    budgetLines,
    volunteerTaskCategories,
    reportYears: [
      {
        year: 2026,
        opensAt: "2026-11-16T00:00:00-07:00",
        deadlineAt: "2027-01-31T23:59:00-07:00",
        boardReviewStartsOn: "2027-02-06",
        boardReviewEndsOn: "2027-02-27",
        boardMeetingOn: "2027-02-13",
        finalizedOn: "2027-02-28",
      },
    ],
    reportQuestions,
    rubricCriteria,
    calendarSetting: {
      googleSyncOn: false,
      caswjEventsCalendarId: null,
      marketingPlannerUrl: null,
    },
    reminderSetting: {
      emailsOn: false,
      checkinOn: true,
      annualOn: true,
      onboardingOn: true,
      weeklyOn: true,
      personalOn: true,
      checkinDaysBefore: 7,
      checkinDueToday: true,
      checkinDaysAfter: 3,
      weeklyDay: 1,
      devTestList: [],
    },
    fishboneBoards: [{ slug: "main", title: "", seeded: true, locked: false }],
    financeFormLinks: {
      seededInOriginal: false,
      proposedOptional: [
        { name: "Expense Card Tracking", icon: "credit-card", url: null },
        { name: "Check Request", icon: "file-check", url: null },
        { name: "Reimbursement Form", icon: "arrow-left-right", url: null },
        { name: "General Operating Expense Tracking", icon: "banknote", url: null },
        { name: "Income Form", icon: "trending-up", url: null },
      ],
    },
  },
  timetrack: {
    hourlyRates: [{ id: DEFAULT_RATE_ID, type: "Volunteer", name: "Volunteer", perHourRate: "35.47", isDefault: true, isArchived: false }],
    emailTemplates,
    taskCategories: [],
    tags: [],
    projects: [],
    people: [],
    tenantMemberships: [],
    organizationMemberships: [],
    timeEntries: [],
    timeEntryTags: [],
  },
};

const { loadCaswjWorkbook, cell, text } = await import(pathToFileURL("/Users/jasonbaddley/code/clocked-in/scripts/caswj-workbook.ts").href);
const ExcelJS = (await import(pathToFileURL("/Users/jasonbaddley/code/master-community/apps/timetrack/node_modules/exceljs/excel.js").href)).default;
const workbook = await loadCaswjWorkbook(WORKBOOK_PATH);
const excel = new ExcelJS.Workbook();
await excel.xlsx.readFile(WORKBOOK_PATH);
const lists = excel.getWorksheet("Lists & Settings");
const groupByProject = new Map();
for (let number = 21; number <= lists.rowCount; number += 1) {
  const title = text(cell(lists.getRow(number).getCell(1).value));
  if (!title) break;
  groupByProject.set(title.toLowerCase(), text(cell(lists.getRow(number).getCell(5).value)));
}

const orgByName = new Map(payload.platform.organizations.map((row) => [row.name.toLowerCase(), row]));

function portalOrgName(group) {
  const key = group.trim().toLowerCase();
  if (!key || key === "caswj") return null;
  const mapped = (workbookOrgName[key] ?? group.trim()).toLowerCase();
  const org = orgByName.get(mapped);
  if (!org) {
    throw new Error(`Workbook group "${group}" does not map to a portal organization.`);
  }
  return org;
}
const reservedEmails = new Set(["executivedirector@wjarts.org", "jasonbaddley@gmail.com"]);
const reservedUsernames = new Set(["dworkman", "jbaddley"]);

payload.timetrack.taskCategories = [...workbook.categories].sort((a, b) => a.localeCompare(b)).map((name) => ({
  id: uuidFrom(`category:${name.toLowerCase()}`),
  name,
}));
payload.timetrack.tags = [...new Set(workbook.logRows.flatMap((row) => row.tags))]
  .sort((a, b) => a.localeCompare(b))
  .map((name) => ({
    id: uuidFrom(`tag:${name.toLowerCase()}`),
    name,
  }));

payload.timetrack.projects = workbook.projects.map((project) => {
  const group = groupByProject.get(project.title.toLowerCase()) ?? "";
  const org = portalOrgName(group);
  return {
    id: uuidFrom(`project:${project.title.toLowerCase()}`),
    title: project.title,
    projectType: project.projectType,
    startDate: isoDate(project.startDate),
    endDate: isoDate(project.endDate),
    isActive: project.active,
    accessType: "Public",
    ownerUserId: JASON_ID,
    organizationId: org?.id ?? null,
    workbookGroup: group || null,
  };
});

const people = [];
const usedUsernames = new Set(reservedUsernames);
for (const person of workbook.people.values()) {
  const isClockify = person.displayName.toLowerCase() === "clockify import";
  const usernameBase = slugName(person.displayName) || slugName(`${person.firstName} ${person.lastName}`) || "volunteer";
  let username = usernameBase.slice(0, 50);
  let n = 2;
  while (usedUsernames.has(username)) {
    username = `${usernameBase.slice(0, 46)}.${n}`;
    n += 1;
  }
  usedUsernames.add(username);
  const email = person.email?.trim() ? person.email.trim().toLowerCase() : localEmail(username);
  if (reservedEmails.has(email)) {
    throw new Error(`Workbook email ${email} collides with a founding superadmin.`);
  }
  const id = isClockify ? CLOCKIFY_ID : uuidFrom(`person:${person.memberNumber}:${person.displayName.toLowerCase()}`);
  const org = person.primaryGroup ? portalOrgName(person.primaryGroup) : null;
  people.push({
    id,
    name: person.displayName,
    email,
    username,
    emailVerified: false,
    isSample: false,
    isSuperAdmin: false,
    mustChangePassword: true,
    source: "2026 Volunteer Hours.xlsx",
    profile: {
      firstName: person.firstName,
      lastName: person.lastName,
      displayName: person.displayName,
      memberNumber: person.memberNumber,
      zipCode: person.zipCode || null,
      notes: person.notes || null,
      timezone: "America/Denver",
      preferenceTheme: "system",
    },
    tenantMembership: {
      userId: id,
      roleId: VOLUNTEER_ROLE_ID,
      rateType: person.rateType?.toLowerCase().includes("professional") ? "Professional" : "Volunteer",
      isActive: isClockify ? false : person.active,
    },
    organizationMembership: org
      ? {
          userId: id,
          organizationId: org.id,
          roleId: VOLUNTEER_ROLE_ID,
          startsOn: "2026-01-01",
          endsOn: null,
        }
      : null,
  });
}

people.push({
  id: UNNAMED_ID,
  name: "",
  email: localEmail("caswj.unnamed"),
  username: "caswj.unnamed",
  emailVerified: false,
  isSample: false,
  isSuperAdmin: false,
  mustChangePassword: true,
  source: "original Time Track seed unnamed volunteer",
  profile: {
    firstName: "",
    lastName: "",
    displayName: "",
    memberNumber: null,
    zipCode: null,
    notes: null,
      timezone: "America/Denver",
      preferenceTheme: "system",
  },
  tenantMembership: {
    userId: UNNAMED_ID,
    roleId: VOLUNTEER_ROLE_ID,
    rateType: "Volunteer",
    isActive: true,
  },
  organizationMembership: null,
});

payload.timetrack.people = people.map(({ tenantMembership: _tenantMembership, organizationMembership: _organizationMembership, ...user }) => user);
payload.timetrack.tenantMemberships = people.map((person) => person.tenantMembership);
payload.timetrack.organizationMemberships = people.map((person) => person.organizationMembership).filter(Boolean);

const peopleByName = new Map(people.map((person) => [person.name.toLowerCase(), person]));
const projectsByTitle = new Map(payload.timetrack.projects.map((project) => [project.title.toLowerCase(), project]));
const categoriesByName = new Map(payload.timetrack.taskCategories.map((row) => [row.name.toLowerCase(), row]));
const tagsByName = new Map(payload.timetrack.tags.map((row) => [row.name.toLowerCase(), row]));
const professionalRates = new Map();

for (const row of workbook.logRows) {
  const amount = money(row.hourlyRate);
  const professional = row.rateType.trim().toLowerCase() === "professional" || (amount !== 0 && amount !== 35.47);
  if (professional && amount !== 0 && !professionalRates.has(String(amount))) {
    const rate = {
      id: uuidFrom(`rate:professional:${amount}`),
      type: "Professional",
      name: row.rateType.trim() || `Professional ${amount}`,
      perHourRate: amount.toFixed(2),
      isDefault: false,
      isArchived: false,
    };
    professionalRates.set(String(amount), rate);
    payload.timetrack.hourlyRates.push(rate);
  }
}

payload.timetrack.timeEntries = workbook.logRows.map((row) => {
  const project = projectsByTitle.get(row.project.toLowerCase());
  const category = categoriesByName.get(row.category.toLowerCase());
  if (!project || !category) {
    throw new Error(`Missing project or category on row ${row.sheetRow}.`);
  }
  const volunteer = row.volunteer ? peopleByName.get(row.volunteer.toLowerCase()) : peopleByName.get("");
  if (!volunteer) {
    throw new Error(`Missing volunteer ${row.volunteer} on row ${row.sheetRow}.`);
  }
  const org = portalOrgName(row.group);
  const minutes = Math.round(row.hours * 60);
  if (minutes < 1 || minutes > 59940) {
    throw new Error(`Hours on row ${row.sheetRow} are outside the Total range (${row.hours}).`);
  }
  const hourlyRate = money(row.hourlyRate);
  const professional = row.rateType.trim().toLowerCase() === "professional" || (hourlyRate !== 0 && hourlyRate !== 35.47);
  const catalogRate = hourlyRate === 0 ? null : professional ? professionalRates.get(String(hourlyRate)) : payload.timetrack.hourlyRates[0];
  const enteredBy =
    row.enteredBy.toLowerCase() === "clockify import" ? peopleByName.get("clockify import") ?? { id: JASON_ID } : { id: JASON_ID };
  return {
    id: uuidFrom(`entry:${row.sheetRow}`),
    sourceRef: `caswj-log:${row.sheetRow}`,
    userId: volunteer.id,
    enteredByUserId: enteredBy.id,
    organizationId: org?.id ?? null,
    projectId: project.id,
    taskCategoryId: category.id,
    hourlyRateId: catalogRate?.id ?? null,
    mode: "Total",
    startedAt: onDate(row.occurredOn, row.startedAt),
    endedAt: onDate(row.occurredOn, row.endedAt),
    durationMinutes: minutes,
    occurredOn: isoDate(row.occurredOn),
    description: row.notes || null,
    hourlyRate: hourlyRate.toFixed(2),
    inKindValue: inKindFromMinutes(minutes, hourlyRate).toFixed(2),
    createdAt: isoDateTime(row.createdAt),
    tags: row.tags,
  };
});

payload.timetrack.timeEntryTags = payload.timetrack.timeEntries.flatMap((entry) =>
  entry.tags.map((name) => ({
    userTimeEntryId: entry.id,
    tagId: tagsByName.get(name.toLowerCase()).id,
  })),
);
for (const entry of payload.timetrack.timeEntries) delete entry.tags;

const hours = payload.timetrack.timeEntries.reduce((sum, row) => sum + row.durationMinutes, 0) / 60;
const inKind = payload.timetrack.timeEntries.reduce((sum, row) => sum + Number(row.inKindValue), 0);
payload.timetrack.workbookTotals = {
  entries: payload.timetrack.timeEntries.length,
  hours: Number(hours.toFixed(5)),
  volunteers: new Set(payload.timetrack.timeEntries.map((row) => row.userId)).size,
  inKind: Number(inKind.toFixed(2)),
};

payload.review.counts = {
  organizations: payload.platform.organizations.length,
  permissions: payload.platform.permissions.length,
  roles: payload.platform.roles.length,
  rolePermissions: payload.platform.rolePermissions.length,
  reportingPeriods: payload.platform.reportingPeriods.length,
  positions: payload.portal.positions.length,
  onboardingItems: payload.portal.onboardingItems.length,
  onboardingGroups: payload.portal.onboardingGroups.length,
  onboardingGroupItems: payload.portal.onboardingGroupItems.length,
  metrics: payload.portal.metrics.length,
  metricVersions: payload.portal.metricVersions.length,
  budgetLines: payload.portal.budgetLines.length,
  volunteerTaskCategories: payload.portal.volunteerTaskCategories.length,
  reportQuestions: payload.portal.reportQuestions.length,
  rubricCriteria: payload.portal.rubricCriteria.length,
  emailTemplates: payload.timetrack.emailTemplates.length,
  hourlyRates: payload.timetrack.hourlyRates.length,
  timetrackTaskCategories: payload.timetrack.taskCategories.length,
  tags: payload.timetrack.tags.length,
  projects: payload.timetrack.projects.length,
  workbookPeople: payload.timetrack.people.length,
  workbookTenantMemberships: payload.timetrack.tenantMemberships.length,
  workbookOrganizationMemberships: payload.timetrack.organizationMemberships.length,
  timeEntries: payload.timetrack.timeEntries.length,
  timeEntryTags: payload.timetrack.timeEntryTags.length,
  workbookHours: payload.timetrack.workbookTotals.hours,
  workbookInKind: payload.timetrack.workbookTotals.inKind,
};

if (payload.portal.reportQuestions.length !== 28) {
  throw new Error(`Expected 28 report questions, got ${payload.portal.reportQuestions.length}`);
}
if (payload.portal.rubricCriteria.length !== 18) {
  throw new Error(`Expected 18 rubric criteria, got ${payload.portal.rubricCriteria.length}`);
}
if (payload.portal.budgetLines.length !== 59) {
  throw new Error(`Expected 59 budget lines, got ${payload.portal.budgetLines.length}`);
}
if (payload.timetrack.emailTemplates.length !== 13) {
  throw new Error(`Expected 13 email templates, got ${payload.timetrack.emailTemplates.length}`);
}

writeFileSync(outPath, `${JSON.stringify(payload, null, 2)}\n`);
console.log(`wrote ${outPath}`);
console.log(payload.review.counts);
