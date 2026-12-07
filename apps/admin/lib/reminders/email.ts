// Email reminders Part 1 (docs/tasks/task-email-reminders-criteria.md, criterion 14): what every reminder email says.
// Plain helpers with no database or network access, so tests can check the wording, links and dates.

export type ReminderType = "checkin" | "annual" | "onboarding" | "weekly" | "personal";
export type ReminderStep = "due_soon" | "due_today" | "overdue" | "admin" | "weekly" | "test" | "personal";

export type WeeklyDetails = {
  title: string;
  week_of: string;
  aos: { ao: string; checkins: number; annual: number; onboarding: number }[];
  sent: number;
  failed: number;
  path: string;
};

export type ItemDetails = { title: string; ao: string; due_on: string | null; path: string };

// One line handed to the app to send: from the scheduled run, an administrator's send, or a retry.
export type ReminderLine = {
  log_id: string;
  name: string;
  email: string;
  reminder_type: ReminderType;
  step: ReminderStep;
  details: ItemDetails | WeeklyDetails;
  note?: string | null;
  sender?: string | null;
  // Personal reminders (Part 2): the person's own notes, handed over at send time and never stored in the log.
  notes?: string[] | null;
};

export type ReminderEmail = { to: string; subject: string; text: string; html: string };

export const FROM = '"CASWJ Portal" <portal@wjarts.org>';
export const PORTAL_URL = "https://portal.wjarts.org";

const TYPE_ROLE: Record<ReminderType, string> = {
  checkin: "your role is set to receive monthly check-in reminders",
  annual: "your role is set to receive annual report reminders",
  onboarding: "your position is set to receive onboarding reminders",
  weekly: "you are a portal administrator set to receive the weekly summary",
  personal: "you set this reminder yourself",
};

// A calendar date (2027-01-13) as "Wednesday, January 13, 2027". Dates are Utah calendar dates already.
export function longDate(d: string): string {
  return new Date(`${d.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC",
  });
}

// The full link. Only portal paths are accepted, so a stored value can never point elsewhere.
export function portalLink(path: string, base = PORTAL_URL): string {
  const safe = typeof path === "string" && path.startsWith("/") && !path.startsWith("//") ? path : "/";
  return `${base.replace(/\/$/, "")}${safe}`;
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

function stepLine(step: ReminderStep, d: ItemDetails): string {
  const due = d.due_on ? longDate(d.due_on) : null;
  switch (step) {
    case "due_soon": return `${d.title} for ${d.ao} is due ${due}.`;
    case "due_today": return `${d.title} for ${d.ao} is due today, ${due}.`;
    case "overdue": return `${d.title} for ${d.ao} was due ${due} and is not submitted yet.`;
    default: return due ? `A reminder about ${d.title} for ${d.ao}, due ${due}.` : `A reminder about ${d.title} for ${d.ao}.`;
  }
}

function subjectOf(line: ReminderLine): string {
  if (line.step === "test") return "CASWJ Portal: test reminder email";
  if (line.reminder_type === "weekly") return "CASWJ Portal: weekly reminders summary";
  const d = line.details as ItemDetails;
  if (line.reminder_type === "personal") return `Your reminder: ${d.title} (${d.ao})`;
  const lead = line.step === "overdue" ? "Overdue" : line.step === "due_today" ? "Due today" : line.step === "due_soon" ? "Due soon" : "Reminder";
  return `${lead}: ${d.title} (${d.ao})`;
}

// The footer as HTML: the My reminders address becomes a link for personal reminders.
function footerHtml(footer: string, line: ReminderLine, base: string): string {
  if (line.reminder_type !== "personal") return esc(footer);
  const link = portalLink("/my-reminders", base);
  return esc(footer).replace(esc(link), `<a href="${esc(link)}" style="color:#0E6E73;text-decoration:underline">${esc(link)}</a>`);
}

// Builds the email for one line. base is the portal address for links (the dev site on dev).
export function buildReminderEmail(line: ReminderLine, base = PORTAL_URL): ReminderEmail {
  const why = line.step === "test" ? "you sent yourself a test from Reminder settings" : TYPE_ROLE[line.reminder_type];
  const footer = line.reminder_type === "personal"
    ? `You set this reminder yourself in the CASWJ Portal. Change or remove it on My reminders: ${portalLink("/my-reminders", base)}`
    : `You received this because ${why} in the CASWJ Portal. ` +
      "Questions about these reminders? Contact a CASWJ portal administrator at portal@wjarts.org.";
  let paragraphs: string[];
  let link: string;
  let button: string;
  let table = "";
  let tableText = "";

  if (line.reminder_type === "weekly") {
    const w = line.details as WeeklyDetails;
    link = portalLink(w.path, base);
    button = "Open reminders";
    paragraphs = [
      `Hello ${line.name},`,
      line.step === "test"
        ? `This is a test email from Reminder settings. Below is the weekly summary as it looks today, ${longDate(w.week_of)}.`
        : `Here is the reminders summary for the week of ${longDate(w.week_of)}. It counts overdue items only and holds no answers.`,
      `Reminder emails in the last 7 days: ${w.sent} sent, ${w.failed} failed.`,
    ];
    const rows = w.aos.map((a) => [a.ao, a.checkins, a.annual, a.onboarding] as const);
    tableText = ["Overdue by AO (check-ins, annual report sections, onboarding items):",
      ...rows.map(([ao, c, an, o]) => `- ${ao}: ${c}, ${an}, ${o}`)].join("\n");
    table = `<table role="presentation" cellpadding="6" cellspacing="0" style="border-collapse:collapse;margin:8px 0 16px;color:#001836;font-size:15px">` +
      `<tr><th align="left" style="border-bottom:2px solid #001836">AO</th><th align="right" style="border-bottom:2px solid #001836">Check-ins</th>` +
      `<th align="right" style="border-bottom:2px solid #001836">Annual report sections</th><th align="right" style="border-bottom:2px solid #001836">Onboarding items</th></tr>` +
      rows.map(([ao, c, an, o]) => `<tr><td style="border-bottom:1px solid #D6DDE7">${esc(ao)}</td><td align="right" style="border-bottom:1px solid #D6DDE7">${c}</td>` +
        `<td align="right" style="border-bottom:1px solid #D6DDE7">${an}</td><td align="right" style="border-bottom:1px solid #D6DDE7">${o}</td></tr>`).join("") +
      `</table>`;
  } else {
    const d = line.details as ItemDetails;
    link = portalLink(d.path, base);
    button = "Open in the portal";
    paragraphs = [`Hello ${line.name},`, stepLine(line.step, d)];
    for (const n of line.notes ?? []) paragraphs.push(`Your note: ${n}`);
    if (line.note) paragraphs.push(`Note from ${line.sender ?? "a CASWJ administrator"}: ${line.note}`);
    else if (line.step === "admin" && line.sender) paragraphs.push(`Sent by ${line.sender}.`);
  }

  const text = [...paragraphs, ...(tableText ? [tableText] : []), `${button}: ${link}`, "", footer].join("\n\n");
  const html =
    `<!doctype html><html><body style="margin:0;background:#ffffff">` +
    `<div style="max-width:600px;margin:0 auto;padding:24px 16px;font-family:'Avenir Next','Nunito Sans',Arial,sans-serif;color:#001836;background:#ffffff;font-size:16px;line-height:1.5">` +
    // The official flame badge (PNG: most email apps do not show SVG), always from the live portal so it loads on dev too.
    `<img src="${PORTAL_URL}/brand/caswj_flame_badge_100.png" alt="CASWJ" width="56" height="56" style="display:block;margin:0 0 24px;border:0">` +
    paragraphs.map((p) => `<p style="margin:0 0 16px">${esc(p)}</p>`).join("") +
    table +
    // BTN-01: navy, white bold text, 3px gold bottom edge, 6px corners, at least 44px tall.
    `<p style="margin:24px 0"><a href="${esc(link)}" style="display:inline-block;background:#001836;color:#ffffff;font-family:'Helvetica Neue',Arial,sans-serif;font-weight:bold;font-size:16px;letter-spacing:0.5px;text-decoration:none;padding:12px 24px;line-height:20px;border-radius:6px;border-bottom:3px solid #D4AC59">${esc(button)}</a></p>` +
    `<p style="margin:0 0 24px;font-size:14px">Or copy this link: <a href="${esc(link)}" style="color:#0E6E73;text-decoration:underline">${esc(link)}</a></p>` +
    `<p style="margin:0;padding-top:16px;border-top:1px solid #D6DDE7;font-size:13px">${footerHtml(footer, line, base)}</p>` +
    `</div></body></html>`;

  return { to: line.email, subject: subjectOf(line), text, html };
}

// The reason shown in the log for a skipped line.
export const SKIP_REASONS: Record<string, string> = {
  paused: "Reminder emails are paused",
  type_off: "This reminder type is off",
  dev: "Skipped on dev (not on the test list)",
};

export const STEP_LABELS: Record<ReminderStep, string> = {
  due_soon: "Due soon",
  due_today: "Due today",
  overdue: "Overdue",
  admin: "Sent by an administrator",
  weekly: "Weekly summary",
  test: "Test email",
  personal: "Set by the person",
};

export const TYPE_LABELS: Record<ReminderType, string> = {
  checkin: "Monthly check-in",
  annual: "Annual report section",
  onboarding: "Onboarding item",
  weekly: "Weekly administrator summary",
  personal: "Personal reminder",
};
