# CASWJ Portal: Complete Claude Handoff

Draft, prepared November 4, 2026. Consolidated from the planning conversation with Dillon Workman, including decisions confirmed later the same day (youth data, sample data, phase approval, calendar weeks, Insider seating, one-step approvals, project name, and design reference).

## 1. Purpose and status

Dillon intends to build an integrated operations, information, and reporting platform for the Cultural Arts Society of West Jordan (CASWJ) and its artistic organizations (AOs). The original working name was CASWJ Ops Center. An interim working name was The Reportal. Confirmed name: CASWJ Portal. Intended domain: portal.wjarts.org.

The goal of this planning conversation is to define needs and establish a brief and working rules for Claude Code that allow implementation flexibility while remaining strict about outcomes, permissions, data integrity, scope, and approvals. This document is a requirements handoff, not evidence that anything has been implemented or inspected.

Status labels throughout:

- Confirmed: Explicitly requested or clarified by Dillon.
- Proposed: Assistant recommendations retained for evaluation, not automatically adopted decisions.
- Open: Details still requiring definition or source material.

Do not turn proposed details into confirmed organizational policy. Do not invent missing metrics, scoring formulas, deadlines, business rules, technical capabilities, or organizational information.

## 2. Product objective

Confirmed: The platform should encompass work reporting and act as an all-in-one information base and reporting dashboard. Data maintained weekly and monthly should support annual review without reconstructing the entire year from separate records.

Each AO should maintain the components of its annual report throughout the year, then answer narrative questions and verify its KPI data during annual report season. Wellness and impact factors inform the board's annual scoring. Finalized reports must export to PDF, preserve year-over-year data, show percentage changes over previous periods, and display goals clearly.

Proposed organizing principle: Routine activity creates reporting evidence; periodic verification maintains quality; annual reporting assembles, explains, reviews, and finalizes that evidence.

Constraints include limited staff capacity, phased development, reuse of existing prototypes, individual accountability, controlled access, and minimizing Claude usage. This is a long-term scope, not a request to build every module at once.

## 3. Existing systems and authoritative sources

Confirmed by Dillon:

- VolunTime is an existing prototype nearly ready for launch. Initially it remains separate; eventually it becomes a portal module.
- A board meeting agenda builder already exists.
- A marketing timeline prototype already exists.
- The current portal uses a single shared administrator password. Replace this with individual accounts.
- Ludus currently provides assigned seating ticketing.
- QuickBooks is authoritative for financial actuals. QuickBooks access is limited to the Finance Manager, Executive Director, and Treasurer.
- Google Forms currently collect financial documentation.
- AO-visible budgets and actuals currently reside in Google Sheets.
- Google Drive folders should be linked to relevant records.
- Google Calendar integration must support different CASWJ-wide calendars.
- HubSpot should connect for sponsor and business CRM information.
- Mailchimp subscriber and email information should feed reporting.
- Development should use GitHub, Vercel, and Supabase, with version control and release approval.
- GitHub, Vercel, and Supabase accounts are organization-owned under admin@wjarts.org, each with two-factor sign-in enabled.

Important: Existing source code, databases, repositories, schemas, deployment configurations, and integrations were not inspected in this conversation. Do not assume their architecture, security, or readiness. Assess before rebuilding or merging.

Open: How approved QuickBooks actuals reach AO-visible Sheets and the portal; how approved budgets are established; initial import frequency; API versus manual imports; field ownership and conflict handling across systems. Whether Vercel's free Hobby plan fits organizational use (unverified; check current terms before deploying).

## 4. Identity, onboarding, roles, and access

Confirmed:

- Email addresses must be registered internally before invitation.
- Access is invitation-based, not public self-registration.
- Each login uses a code sent to the person's email.
- Logins must identify individuals, replacing the shared administrator password.
- Multiple users per organization may be designated according to their roles.
- Administrators must be able to create and modify roles to meet changing needs.
- Bulk editing must allow users to be assigned to categories, roles, or organizations.
- Leadership access to other software and agreement completion must be tracked.

Proposed onboarding: An authorized administrator registers an email, assigns AO membership and permissions, invites the individual, and the individual verifies email and completes onboarding. Their dashboard shows assigned reporting tasks, deadlines, corrections, and responsibilities. Ending responsibilities revokes access while preserving historical attribution.

Proposed permissions: Combine role, organization, and action. Distinguish leadership position, reporting responsibility, and application permissions. A person may hold different roles in multiple AOs. Permission enforcement must occur at the server/database level, not only through hidden interface controls.

Proposed starting role types: System administrator; CASWJ staff; AO leader; contributor; board reviewer; participant/volunteer if participant-facing access is included. These are starting concepts, not a fixed approved hierarchy.

Open: Who can invite, assign roles, certify reports, reopen submissions, and finalize reports; the scope of board access; participant account requirements; login session duration and what constitutes a new login; whether sensitive actions require renewed authentication.

Technical feasibility noted in the conversation: Supabase supports email one-time codes and preventing automatic account creation. Approved active membership must still be checked separately. Reverify current implementation guidance before coding: https://supabase.com/docs/guides/auth/auth-email-passwordless

## 5. People, contacts, leadership, and demographics

Confirmed:

- Import contacts and spreadsheets.
- Maintain a leadership CRM/register.
- Record city of residence for participants, leadership, and volunteers.
- Track demographics for annual reporting.
- Provide an organization chart.
- Track signed agreements and access to different software.
- Allow bulk categorization and role/AO assignment.
- Youth data: West Jordan Youth Theatre data contains no youth names and no individual records. Youth reporting uses aggregate counts and city-of-residence breakdowns only. Do not design tables, imports, or forms that capture individual youth participant records.
- Sample data first: Phase 1 uses sample data only. No real participant, leadership, volunteer, financial, or agreement records are imported in Phase 1.

Proposed: Preserve one person identity across multiple roles and organizations. Establish duplicate detection and a reviewable merge process. Track unknown, declined, and missing demographic responses separately from actual values. Report demographic coverage as well as results.

Avoid collecting unnecessary sensitive data. Use sample or redacted information during development.

Open: Retention rules (how long records are kept, what happens afterward, who can view or delete older records) will be defined in a later phase. They must be approved, along with access rules, before any real participant, leadership, financial, or agreement records are imported.

## 6. Reporting periods and metrics

Confirmed reporting periods: Calendar years, fiscal years, artistic seasons, and custom periods, including grant-specific periods. CASWJ fiscal year runs July 1 through June 30.

Confirmed metric scope:

- Attendance and audience counts.
- Demographics and city of residence.
- Venue utilization rate.
- Marketing KPIs, including weekly group-level social metrics.
- Sponsor numbers and dollar amounts.
- Volunteer hours.
- Number of rehearsals and rehearsal metrics.
- Participant counts at rehearsals.
- Budget and actual financial information.
- Year-over-year and other period comparisons.
- Visible goals.
- Other measures needed by the supplied annual report template.

Proposed metric catalog: Each metric has a definition, owner, source, reporting frequency, formula, reporting period, goal, and verification status.

Candidate metric distinctions to preserve:

| Area | Proposed measures and distinctions |
| --- | --- |
| Programs | Productions, performances, classes, rehearsals, cancellations |
| Participation | Unique participants versus cumulative participant visits; rehearsal attendance and attendance rates (Youth Theatre: aggregate counts only) |
| Audiences | Tickets sold, tickets issued, actual attendance, complimentary attendance, estimated attendance |
| Demographics | Residency/demographic categories, response coverage, unknown/declined responses |
| Venues | Available seats versus occupied seats; booked hours versus utilized hours; event locations |
| Volunteers | Hours, unique volunteers, activity categories, project/AO totals |
| Marketing | Activity, reach, engagement, clicks, email results, attributable conversions where supported |
| Sponsors | Prospects, active sponsors, commitments, cash received, in-kind support, benefit fulfillment |
| Finance | Approved budgets, actual income/expenses, variances, event results |
| Leadership | Filled positions, agreement completion, access review, outstanding obligations |

Proposed calculation rules: Do not equate tickets sold with attendance, commitments with cash received, or seat occupancy with venue utilization over time. Compare equivalent periods and compatible definitions. Distinguish missing values from zero. When the comparison baseline is zero, display a defined result such as N/A or new activity rather than divide by zero. Version metric definitions when they change.

## 7. Event scheduling and marketing scheduling

Confirmed: Two separate scheduling models are required.

1. Annual event scheduling: Use calendar week numbers to identify year-over-year trends, establish dependable annual patterns, and simplify annual scheduling across the organization.
2. Marketing scheduling: Use milestones relative to an event's start date and/or end date.

Confirmed week convention: Calendar weeks follow the US convention, Sunday through Saturday. This replaces the earlier proposed ISO Monday-through-Sunday convention.

Proposed behaviors: Store actual dates alongside calendar week and week-year. Suggest corresponding weeks/weekdays for the next year subject to review. Recalculate dependent marketing dates when event dates change. Preserve completed tasks and flag manually overridden dates before changing them. Flag holidays and week-53 edge cases.

Open: Week numbering and week-year behavior under the Sunday-start convention, recurring-event rules, holiday conflict handling, and manual overrides must be defined before implementation.

## 8. Event procedures, roles, and festival planning

Confirmed: Provide a standard operating procedure tool that is group-based and event-specific, covering:

- Event contacts.
- Milestones.
- Permits.
- Purchases.
- Roles and responsibilities.
- Festival booths, entertainment, and sponsorship.

Proposed event workspace: Link internal leads, venue contacts, vendors, partners, reusable procedures, event adjustments, deadlines, dependencies, assigned owners, approvals, supporting documents, and completion status. Festival workspaces can include booth assignments, entertainment schedules, sponsors, and operational responsibilities.

Proposed template rule: Preserve the procedure/template version used to create an event. Updating a master template must not silently rewrite an active event.

## 9. Event closeout and post-mortem analysis

Confirmed: Post-mortem event analysis must be built into annual reporting and maintained throughout the year. When an event closes, notify individuals in designated roles to complete checks specific to those roles.

Proposed role-based checks: Audience totals, rehearsal/participant information where relevant, volunteer-hour verification, marketing outcomes, sponsor benefit delivery, financial documentation, operational lessons, and media submission.

Proposed statuses: Event ended, closeout in progress, and closeout complete. Finishing a performance does not necessarily complete financial reconciliation or reporting.

Open: Who triggers closure; notification recipients and timing; reminders and escalation; required checks by event type/role; reopening and correction rules.

## 10. Annual reporting and board review

Confirmed:

- Dillon will provide the annual report template. It has not yet been supplied.
- Each AO answers written questions and verifies its KPI data.
- Information feeds wellness and impact factors that board members score annually.
- Reports retain year-over-year data, goals, and percentage changes over prior periods.
- Finalized reports export as PDFs.
- AO reports track changes and retain version history.
- Show who submitted information.
- Board members and the ED need an annual meeting review screen.
- The review screen guides users through AO reports, metrics, written responses, and other indicators.
- Users select Next to review the next AO, or Save and exit.
- AUTOSAVE MUST APPLY THROUGHOUT THE ANNUAL REPORT PROCESS FOR ALL USERS IN ALL ROLES.

Proposed workflow: Ongoing entry, periodic verification, annual narratives, AO certification, staff review, board scoring, finalization, PDF export.

Proposed autosave acceptance criteria:

- Cover narrative responses, corrections, reviewer comments, scores, and review progress.
- Show Saving, Saved, and Save failed states.
- Recover drafts after interruptions and clearly handle failed saves.
- Prevent silent overwriting when multiple people edit.
- Preserve attribution and meaningful revision history.
- Distinguish contributors, submitters, reviewers, and approvers.
- Saving a draft must not submit or approve it.

Proposed review behaviors: Resume each reviewer's saved position; retain individual reviewer progress; moving to the next AO does not imply approval. Present source records, gaps, comparisons, goals, event reviews, comments, and permitted scoring controls.

Proposed finalization rules: Freeze a versioned snapshot so later source-data changes cannot silently alter a finalized report. Permit authorized amendments with a reason and recorded version. Retain the scoring rubric used for each year. Human board members remain responsible for judgment and approval; software calculates only approved formulas.

Open: Exact annual questions, KPI definitions, wellness/impact weights and formulas, reviewer visibility, individual versus aggregate scores, certification authority, deadlines, locking, reopening, and publication permissions. Do not assume prior rubrics remain current without the supplied template and confirmation.

## 11. Marketing, social accounts, and CRM connections

Confirmed:

- Preserve and integrate the existing marketing timeline.
- Track social media metrics by group weekly.
- Track login/access ownership for social media accounts.
- Include Mailchimp list subscribers and other relevant email metrics.
- Connect with HubSpot CRM for sponsors and businesses.
- Track sponsor counts and dollar amounts.

Proposed: Separate account-access inventory from account credentials. Record owners, authorized users, administrative access, organizational retention/control, and review dates. Never store plaintext passwords in the software register.

Open: Exact channels, weekly reporting boundaries, manual entry versus integrations, available API access, Mailchimp audiences, HubSpot field mapping, sponsorship ownership, and how source conflicts are resolved.

## 12. Ticketing, assigned seating, payments, and Insiders

Confirmed:

- Ticketing and payment acceptance are part of the eventual platform.
- Seating charts must be customizable and support purchaser selection of assigned seats.
- Ludus is the current reference system.
- Support discount codes and complimentary ticket codes.
- Send Insiders their complimentary tickets rather than sending a pass.
- Codes must be specific to an Insider membership.
- An Insider code lets the Insider select their own assigned seat at no charge. The code does not automatically issue a pre-assigned ticket.

Proposed requirements for later specification: Venue layouts, sections, rows, seat IDs, seat availability, temporary checkout holds, prevention of duplicate sales, accessible and companion seats, price tiers, blocked seats, comp allocations, discount/Insider redemption, ticket delivery, check-in, seat changes, refunds, cancellations, and reconciliation.

Proposed Insider rules: Explicit allowances, eligible events, expiry, and redemption history. Distinguish code issuance, ticket issuance, and attendance/redemption.

Proposed migration gate: Continue Ludus until a controlled pilot validates selection, payment, delivery, admission, and reconciliation.

Open: Payment provider, processing costs, settlement and refund responsibilities, Insider entitlement rules (allowances, eligible events, expiry), benefit transfer/sharing rules, public checkout identity requirements, and migration of existing sales.

## 13. Physical storage and marketing material rental

Confirmed: Storage refers to physical storage-unit space. Marketing material rental is also required.

Proposed storage fields: Location, unit, shelf/bin/area, item name/category, quantity, dimensions, photo, owning AO, responsible contact, condition, availability, checkout/return/movement history, event assignment, and rental relationship.

Proposed starting scope: Location assignments and approximate space use first; detailed capacity calculations after dimensions are consistently available.

Open: Types of rentable marketing materials; eligible borrowers; internal versus external rentals; rates; deposits; approvals; availability; return/condition checks; exact storage capacity measures.

## 14. Event photos and videos

Confirmed: Establish a process for receiving photos/videos from ongoing or closed events.

Proposed workflow: Event upload page or submission link, then file and credit/permission information, then an event/AO review queue, then approved, restricted, or clarification-needed status, then approved use for marketing/annual reports.

Proposed metadata: Uploader, upload date, linked event/AO, photographer/creator credit, caption, usage restrictions, and permission information. Upload alone must not imply publication clearance.

Proposed initial storage: CASWJ-controlled Google Drive folders for originals, with metadata and links in CASWJ Portal. Media collection remains available after event closeout; appropriate closeout roles receive a media check.

Open: Who may upload; public links versus authenticated access; upload limits; permissions and consent review; retention; final storage choice; treatment of youth and restricted media.

## 15. Imports, documents, governance, and feedback

Confirmed:

- Import spreadsheets and data analysis findings.
- Link Google Form information, budgets/actuals, and Drive folders.
- Include e-sign capability for agendas, agreements, and meeting minutes.
- Incorporate the board agenda builder.
- Integrate scheduling with multiple CASWJ Google Calendars.
- Include requests/feedback directed to board or CASWJ administrators.
- Keep version history visible on screen for feedback submission.
- Include Privacy Policy and Terms of Use links in the footer.

Proposed import controls: Review mapping and validation before committing; preserve source, author where applicable, import time, period, and verification status. Repeat imports must not duplicate records. Imported findings remain distinguishable from source metrics and do not automatically overwrite verified facts.

Proposed governance functions: Meeting documents, minutes, action items, agreements, approval history, and signature status. Distinguish acknowledgment, meeting approval, and agreement signing. Appropriate human review must establish signature needs and final policy/terms text.

Proposed feedback implementation: Show deployed release/version information and attach it automatically to feedback, with relevant page/context. Also preserve accessible release history. The phrase "version history on screen" still needs precise UI definition.

Open integration rules: Define authoritative source, sync direction, frequency, ownership, duplicate handling, conflict resolution, revoked connections, and failed-sync visibility for every external connection. A Drive link does not itself grant permission to the linked file.

## 16. Phased implementation

Confirmed: Phase 0 (Inspect and define), Phase 1 (Live foundation), Phase 2 (Pilot reporting, approved 2026-11-05, docs/phases/phase-2-plan.md), Phase 4 (Annual review and monthly reporting, approved 2026-11-10, docs/phases/phase-4-plan.md), Phase 3 (Event operations, approved 2026-11-10, docs/phases/phase-3-plan.md), Phase 5 (Operational expansion, approved 2026-11-10, docs/phases/phase-5-plan.md), and Phase 6 (Connected marketing and festivals, approved 2026-11-10, docs/phases/phase-6-plan.md) are approved. Phase 7 remains proposed (draft in docs/phases/phase-7-plan.md) and will be reviewed and approved individually as work reaches them. Claude Code works only within approved phases.

| Phase | Status | Scope | Reviewable milestone |
| --- | --- | --- | --- |
| 0. Inspect and define | Approved | Assess prototypes, collect annual template, map sources and workflows, define metrics/permissions/integrations | Approved product brief, data dictionary, permissions matrix, first-release scope |
| 1. Live foundation | Approved | Individual accounts, invitations/codes, custom roles, AOs, shared navigation, contacts/import foundations (sample data only), audit history, version/feedback display, footer links | Restricted deployed prototype usable for review, with access isolation verified |
| 2. Pilot reporting | Approved 2026-11-05 | WJS and WJYT reporting (WJYT aggregate counts only), autosave/revisions, reporting periods/goals, rehearsal and audience data, financial spreadsheet inputs, VolunTime connection | Both pilots can maintain core reporting and produce a draft annual summary |
| 3. Event operations | Approved 2026-11-10 (after Phase 4) | SOPs, milestones, permits/purchases, responsibilities, week scheduling, notifications, closeout and post-mortems | A pilot event completes its operational and reporting cycle |
| 4. Annual review (plus monthly check-in) | Approved 2026-11-10 | Narrative questions, verification/certification, staff review, guided board review, scoring, comparisons, final snapshots/PDF | A complete annual reporting cycle is demonstrated |
| 5. Operational expansion | Approved 2026-11-10 (after Phase 3) | Governance/agenda integration, agreements/e-sign, software access, leadership CRM/org chart, physical storage/rentals | Responsibilities and operational assets have traceable ownership/history |
| 6. Connected marketing/festivals | Approved 2026-11-10 (after Phase 5) | Marketing timeline integration, weekly metrics, Mailchimp/HubSpot, multiple calendars, sponsors, festival tools | Operational activity connects to marketing, sponsors, and scheduling |
| 7. Ticketing/payments | Proposed | Assigned seats, checkout, discounts/comps, Insider benefits, delivery/check-in/refunds/reconciliation | A controlled event pilot completes the ticketing lifecycle |

Financial reporting/imports belong early even if replacing financial submission forms comes later. Event records belong early even if full Google Calendar synchronization comes later. Shared identity, organization, event, and period foundations should support later modules without implementing all later features immediately.

Confirmed pilots: West Jordan Symphony and West Jordan Youth Theatre.

## 17. Claude Code working rules

Confirmed direction: Develop in phases with version control and approval through GitHub/Vercel/Supabase. Move from artifact-style work to a live prototype early to minimize Claude usage. Rule 21 is confirmed; rules 1 through 20 are proposed standing instructions.

1. Inspect existing projects and document reusable functionality before replacing or merging them.
2. Work within the approved phase and one bounded task at a time. Put additional ideas in the backlog.
3. Define acceptance criteria before implementation: user, permission, inputs, expected behavior, and failure handling.
4. Treat outcomes, access, attribution, data integrity, autosave, and release approval as strict requirements. Allow implementation flexibility only within those boundaries.
5. Read relevant code/project notes rather than repeatedly regenerating or redesigning the whole app.
6. Maintain a decision log, backlog, data dictionary, permission matrix, migration notes, and concise session handoff.
7. Establish a deployed development prototype early; use it for incremental feedback.
8. Separate development/test data and production. Do not expose production participant or financial records in previews.
9. Version code, database migrations, report definitions, templates, and scoring rubrics as applicable.
10. Enforce permissions server-side/database-side. Verify cross-AO isolation and revoked access.
11. Preserve source attribution, prevent duplicate imports, and provide visible import/sync failures.
12. Protect existing data. Document backup, migration, and recovery/rollback for consequential changes.
13. Use meaningful verification appropriate to the change, particularly autosave recovery, concurrency, access, report calculations, imports, and ticket inventory/payment behavior.
14. Before a production release, provide a preview, change summary, verification results, limitations, and recovery plan. Obtain Dillon's approval before production release, following Rule 21.
15. Keep recurring business rules configurable and versioned where practical: questions, roles, goals, deadlines, metric definitions, and scoring.
16. Define the source of truth and synchronization rules for every integration.
17. Never substitute autosave for submit/approve/finalize. Preserve distinct workflow actions.
18. Keep board judgment and approvals with authorized people. Software may assemble evidence and calculate approved formulas.
19. Never fabricate official policies, consent, e-sign validity, financial data, metrics, or source capabilities. Identify decisions needing responsible human/professional review.
20. Keep implementation details out of ordinary user workflows unless they help a user make a meaningful decision.
21. One-step approvals (confirmed): When an action requires Dillon's approval or manual completion (granting access, changing settings, approving a release, running a migration, connecting a service), present exactly one step at a time. Wait for Dillon to confirm or send a screenshot of the completed step before giving the next one. Never bundle multiple approval actions into a single request.

Do not interpret export of this handoff as authorization to migrate production data, replace Ludus, deploy production changes, invite users, send notifications, or connect live financial systems. Prepare reviewable changes within the approved scope.

## 18. Immediate next steps and unresolved inputs

1. Receive Dillon's annual report template and map every question/KPI to its source, frequency, owner, period, and review requirement.
2. Obtain access to existing prototype code/configuration through approved channels; assess reuse and migration options.
3. Confirm the first live prototype's scope and acceptance criteria.
4. Define roles, AO membership, record ownership, report certification, and board review rights.
5. Define week numbering under the confirmed Sunday-through-Saturday convention and confirm event-relative milestone behavior.
6. Define the minimum WJS/WJYT data needed for the pilot (WJYT limited to aggregate counts and city breakdowns).
7. Establish financial import mapping without expanding QuickBooks access beyond the authorized finance roles.
8. Decide initial manual imports versus automatic integrations, with costs and maintenance visible.
9. Define retention and access rules before any real records are imported.
10. Resolve detailed storage/rental, Insider, media, scoring, signature, and notification rules before their respective phases.

Start by identifying what is confirmed, what can be reused, and what must be supplied. Ask only questions that materially affect the next phase. Preserve all later requirements in the backlog instead of losing them or implementing them prematurely.

## 19. Design reference

Confirmed: CASWJ Portal's visual design follows three sources, in this order: the CASWJ Brand Guidelines (PDF, labeled v1.0 inside, file named v1.1 DRAFT), the CASWJ Print design system, and the button and portal patterns in the wjarts.org Redesign Mockups (October 27, 2026). Navigation uses a left sidebar, which is Dillon's standing layout preference. Links use deep teal #0E6E73 instead of the guidelines' teal #4EBFAE, for accessibility.

Copy these values into docs/brand.md plus a tokens file so every session reads the same source.

### Colors

| Token | Hex | Use in CASWJ Portal |
| --- | --- | --- |
| navy | #001836 | Primary text, headings, sidebar, primary buttons (17.7:1 on white) |
| paper | #FFFFFF | Page background; text on navy |
| muted | #4A5A70 | Secondary text, captions, unselected chip borders (7.0:1 on white) |
| ink-soft | #2B3B52 | Supporting text on panel backgrounds |
| mist | #EDF1F6 | Shaded info areas; open menu button background |
| panel | #F4F6F9 | Card backgrounds |
| rule | #D6DDE7 | Dividers, card borders, icon button borders |
| teal-deep | #0E6E73 | Underlined links in body text (6.0:1 on white) |
| gold | #D4AC59 | Accents; text only on navy (8.3:1 there, 2.1:1 on white) |
| pink | #FF5E9F | Accents and hover highlights; never text on white (2.9:1) |
| teal | #4EBFAE | Accents and hover highlights; never text on white (2.2:1) |
| orange, lime | #FF9A4D, #C6E05A | Gradient stops only |

Balance from the guidelines: about 55% white, 25% navy, 10% gold, 5% pink, and 5% teal. Navy and white carry the structure; gold, pink, and teal are accents, never the other way around.

### Type

Headings, labels, and buttons use Helvetica Neue (fallback Arial Bold, or Arimo on the web). Body text uses Avenir Next (fallback Source Sans 3 or Nunito Sans). Headings are set tight (about -2% tracking, 110% leading); body text is set open (145 to 160% leading). ALL CAPS only for short labels, with +12% letter spacing. Headlines are navy on light backgrounds and white on navy, never pink, teal, or gold.

### Buttons

Rule: one style for primary actions (filled navy) and one for secondary actions (navy outline). Every clickable element is at least 44px tall. Button text is Helvetica Neue (fallback Arimo), bold, 15px.

| Button | Look | Size |
| --- | --- | --- |
| Primary | Navy #001836 fill, white text | 44px tall, 10px corners, 0 18 to 20px padding |
| Secondary | 2px navy outline, navy text, no fill | Same as primary |
| Large call to action | Primary or secondary style, 16px text | 48 to 52px tall, 12px corners |
| Filter chip | Pill shape. Selected: navy fill, white text. Unselected: white, 1px #4A5A70 border, semibold | 44px tall |
| Menu button | No background; mist #EDF1F6 when open | 44px tall, 8px corners |
| Icon button | White, 1px #D6DDE7 border, accessible text label | 44 by 44px |

### Portal sidebar

Navy #001836 sidebar, 280 to 300px wide. Links are white, semibold, 44px tall, with 10px corners. The current page gets a 12% white overlay, bold text, and is marked as the current page for screen readers. The sidebar header uses the white wordmark; if the sidebar collapses, the flame badge replaces it.

### Logo

- Files: caswj_text_[color]_transparent[_tight].svg and caswj_flame_badge_1000.png. Use the official files only; never retype the name.
- Use the standard wordmark (not tight) unless pixel alignment requires it; clear space is 1x cap height on all sides.
- Minimum sizes: wordmark 120px wide, flame badge 24px across.
- Navy wordmark on light backgrounds, white wordmark on navy or the gradient. Never recolor, stretch, rotate, or add effects.
- The wordmark and flame badge are never combined into one lockup. Use one or the other.
- Favicon and app icon: the flame badge, exported at 16, 32, and 48px plus an Apple touch icon.

### Signature elements and voice

The gradient band is a thin multicolor band (CSS recreation from CASWJ Print, never a gradient-map recolor), used sparingly so it stays a feature:

```css
background: radial-gradient(circle at 8% 50%, #FF5E9F 0, transparent 38%), radial-gradient(circle at 34% 40%, #FF9A4D 0, transparent 36%), radial-gradient(circle at 58% 60%, #0E6E73 0, transparent 38%), radial-gradient(circle at 80% 40%, #4EBFAE 0, transparent 36%), radial-gradient(circle at 100% 55%, #C6E05A 0, transparent 34%), linear-gradient(90deg, #FF5E9F, #FF9A4D, #0E6E73, #4EBFAE, #C6E05A);
```

The motto keeps its colors: Dream Boldly. pink, Awaken Creativity. gold, Inspire Together. teal, set on navy when small.

Voice is warm, plainspoken, and specific. "Cultural Arts Society of West Jordan" on first reference, CASWJ after. Use "you" for the reader and "we" for the organization. No em dashes and no decorative exclamation points.

### Proposed web additions

Neither the guidelines nor the mockups define hover, focus, disabled, error, or success states, form fields, tables, or a dark theme. Propose these for Dillon's review before using them widely. The guidelines allow pink and teal for hover highlights; any state that carries meaning must also differ in lightness, not color alone, and keep text at 4.5:1 contrast.

### Open

- Logo files must be copied into the repository from the Executive Director's brand assets.
- Font licensing (unverified): Avenir Next and Helvetica Neue may need web licenses. Confirm whether CASWJ holds them; otherwise use the free fallbacks.
- Small colored labels: the guidelines allow pink, teal, or gold labels, but all three fail contrast on white at small sizes. Use them on navy or choose darker shades.
- Office address for footers: 7879 S 1530 W, Suite 600, West Jordan, UT 84088.
