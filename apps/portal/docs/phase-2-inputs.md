# Phase 2 inputs: what CASWJ collects today

Status: Complete 2026-11-05 (Task 2.0, docs/tasks/task-2-0-criteria.md); every open question answered by Dillon. Read from Dillon's shared Drive folder "CASWJ Portal Phase 2" for structure only. No real names, emails, amounts, or counts are copied here. Anything marked Open needs Dillon's answer.

## Key findings

1. CASWJ has ten reporting groups, not three: CASWJ plus nine AOs (Jordan River Chamber Orchestra, Literary Arts Society, Sugar Factory Playhouse, Visual Arts Society, West Jordan Community Band, West Jordan Jazz Band, West Jordan Symphony, West Jordan Winds, West Jordan Youth Theatre). Jordan River Chamber Orchestra was confirmed as its own AO by Dillon on 2026-11-06. The portal has CASWJ, WJS, and WJYT.
2. Volunteer hours come from Clockify exports cleaned into a Google Sheet, not from VolunTime. The prototype code in the "Volunteer Hours Tracker" folder turned out to be an event and milestone manager, not a volunteer hours tool.
3. The annual report runs on the calendar year (January to December) for program data and on the fiscal year (July to June) for budgets. The board rubric is 9 Wellness and 9 Impact criteria scored 0 to 10.
4. Three sources ask for attendance in slightly different shapes (annual template, Attendance README, Data Analytics Guide). The portal can hold one record that covers all three.
5. Budgets use two category lists: the AO Budget Template lines and the West Jordan City grant categories. A mapping between them is needed.
6. Some templates the README lists are not in the folder: Event & Activity Locations, Rehearsal Participation, Annual Report Instructions, and Reporting Definitions & Guidance.
7. Security: the "API Info" folder holds a file named like a Google service account key (caswj-data-analytics-....json). It was not opened. See open question 19.

## Inventory

Phase fit: P2 = Phase 2 builds it; P3 to P7 = later phase; Out = not planned.

| File | What it holds | Period and who fills it | Fit |
| --- | --- | --- | --- |
| Master Annual Report (and two 2026 copies, one "Copy of") | The annual report template: data tracking links, compliance status, about 19 narrative questions, financial questions, budget status, acknowledgment, board-only scores, rubric, funding recommendation | Calendar year; each AO fills, board scores; due February 14 | P2 data, P4 narratives and scoring |
| [AO] YYYY Event Attendance | Per event: date, name, total attendance, West Jordan residents, non-West Jordan residents; and a by-month block | Calendar year; each AO | P2 |
| Volunteer Hours [Template] and 2026 Volunteer Hours | Volunteer Log (date, project or event, volunteer, group, task category, start and end or total hours, rate type, hourly rate, in-kind value, tags, entered by, date entered, notes, volunteer ID); Volunteers (ID, name, email, ZIP, primary group, active, rate type, professional rate); Lists & Settings; Summary; Clockify Import (raw export plus cleaned columns) | Calendar year; CASWJ and AOs; entered through Clockify | P2 |
| Budget Template and [AO] 2026-2027 Budget & Actuals | Revenue and expense lines with Proposed, Projected, Actuals, Variance for general operating, consolidated event, and up to five events; in-kind kept separate; budget notes required | Fiscal year; each AO | P2 |
| Budget & Actuals Document.xlsx | CASWJ totals across fiscal years 2021-22 onward, budget and actuals side by side | Fiscal year; CASWJ finance | P2 (year-over-year), P5 |
| City Report Calculations | West Jordan City grant report: numbered revenue and expense categories (budget, actual, difference, no in-kind); community impact per AO (participants by residency, performances, attendees) | Fiscal year; CASWJ | P2 |
| West Jordan City Grant | Grant history per fiscal year (requested, sent, dates, report done, notes) | Fiscal year; CASWJ | P5 or P6 (grants) |
| UA&M Project Activity Location; Utah Locations 2026 | Activity locations for the Utah Arts & Museums grant: organization, street, city, state, ZIP, days of activity (and application ID) | Fiscal year tabs; AOs add rows | P2 (with events) |
| CASWJ EVENTS | Events per year (name, dates, time, location, description, person in charge, board member attending); Community Arts building bookings and conflicts | Year; CASWJ | P3 (scheduling); P2 uses events as the anchor for attendance |
| Artistic Committee Roles | Committee members per AO with contact details, CASWJ email, Clockify and portal access, background check date | Current; CASWJ | Phase 1 people and positions; P5 software access |
| [AO] Volunteer Leadership Compliance Checklist | Per person: compliance status, term year, conflict of interest sent and signed, code of ethics sent and signed, background check consent, volunteer leader survey | Term year; AOs | Phase 1 onboarding (Task 5b); P2 shows the status |
| CASWJ KPI MASTER | One row per year and AO: contributed, earned, and self-generated revenue, expenses, CASWJ allocation, budgets and funding requests by fiscal year, attendance, rehearsals, events, and use of named venues; funding request trend | Year; CASWJ analysis | P2 |
| Participant City of Residence 2025 | Per organization: West Jordan residents, non-residents, total participation | Calendar year; CASWJ | P2 |
| Data Analytics Guide: Core Objectives | Dillon's seven reporting rules (see Metric list) | Standing | P2 |
| Data Dictionary (intern project) | Ludus ticket export fields, BuyYourTix line codes, Zeffy payment export fields | Reference | P6 and P7 |
| Audience Growth Stats | Followers and subscribers by platform on irregular dates, totals and growth | CASWJ marketing | P6 |
| #LightTheRoom Seat Sponsorship Goals | Seat sale goal and seats sold per AO; donor list with consent to share | Campaign | P6 |
| CASWJ Insiders Program; Name Tag Details; Local Artists | Contact lists for Insiders, name badges, and local artists | Current | P5 to P7, or Out |
| README Templates (00 to 07) | How each AO's Drive reporting folder is organized: budgets, volunteer hours, attendance, locations, rehearsal participation, annual reports, supporting documents | Standing | P2 (field lists) |
| 2025 Annual Reports folder | Each AO's 2025 report folder, the Program Review Format (7 sections), board documents | 2025 | P4 |
| Business Sponsorships May 2026 | Sponsor packet, model, prospects, governance, email templates, HubSpot setup guide | Reference | P6 |
| Software Engineering June 2026 | Intern folders, meeting notes, wireframes, platform feature brief, Volunteer Hours Tracker code and schema | Reference | Inspect before 2.7 |
| CASWJ - Event Submission & Promotional Materials (Google Form) | Event details and promotional files from AOs | Ongoing | P3 |
| Wix data | Not in the folder. Dillon 2026-11-05: start with generic website metrics (traffic, unique visitors) | Monthly; CASWJ | P2 (hand entry) |

## Annual report map

| Template item | Source today | Portal (proposed) | Phase |
| --- | --- | --- | --- |
| Volunteer hours (Wellness) | Volunteer Hours sheet via Clockify | Volunteer hours import (2.7) | P2 |
| Event attendance (Impact) | [AO] Event Attendance sheet | Events and attendance (2.4) | P2 |
| Artistic Committee Roles as of January 31 | Artistic Committee Roles sheet | People, memberships, positions (Phase 1) | Done in Phase 1 |
| Event locations (two sheets) | UA&M Project Activity Location | Venue and location on each event (2.4) | P2 |
| Next year's events list | CASWJ EVENTS | Events list (2.4); scheduling P3 | P2 and P3 |
| CASWJ Corner building requests | wjarts.org portal form and internal calendar | Not in Phase 2 | P3 |
| Compliance status (Complete, In progress, Incomplete) | Compliance checklist | Shown from onboarding checklists | P2 |
| Narrative questions 1 to 19 | Written in the report | Narrative answers with autosave | P4 |
| Marketing materials submitted at least 45 days before an event (count; Dillon 2026-11-05) | Written in the report | Count from event submission dates, later | P3 |
| Estimated total attendance | Written in the report | Calculated from events (2.8 summary) | P2 |
| Venue capacity and sold out, near capacity, or below | Written in the report | Capacity per event and utilization (2.4, 2.5) | P2 |
| Budget alignment, documentation, stipends | Written in the report | Narratives | P4 |
| Proposed budget for next fiscal year, Complete or Incomplete | Budget sheet link | Budget import with status (2.6) | P2 |
| Acknowledgment (name, role, date) | Written in the report | Submit step with name and date | P4 |
| Wellness, Impact, Overall scores; rubric; funding % | Board | Board review and scoring | P4 |

## Metric list for Task 2.2 (draft)

Confirmed means it comes straight from a CASWJ file or Dillon's guide. Open means a definition, formula, or unit is still unclear.

| Area | Metric | Definition (from the files) | Status |
| --- | --- | --- | --- |
| Programs | Activities or events | Each session counts once; a 12-week class is 12 activities | Confirmed (Analytics Guide 4) |
| Programs | Activity type | One of class, festival or conference day, performance, film or lecture, workshop, venue or exhibition day, virtual-live (ZAP list) | Confirmed (Guide 6); auditions and rehearsals not in the list, Open |
| Programs | Rehearsals | Count per period; per rehearsal: participants present, expected or enrolled, rate | Open (no template in folder) |
| Attendance | Attendance per event | Every attendee each time, no de-duplication | Confirmed (Guide 3) |
| Attendance | West Jordan and non-West Jordan attendance | Counts per event | Confirmed (template); how they are known is Open |
| Attendance | Capacity and utilization | Utilization = attendance divided by venue capacity, per event | Confirmed (Guide 5) |
| Attendance | Free activities; free or discounted tickets used | Two numbers: activities that were fully free, and people who actually used a free or discounted ticket | Confirmed (Guide 2) |
| Participation | Participants by residency | West Jordan, other communities, total, % West Jordan, per organization and period | Confirmed (City report); unique or cumulative is Open |
| Volunteers | Hours, unique volunteers, entries | From the Volunteer Log; by organization, task category, month, event | Confirmed (template) |
| Volunteers | In-kind value | Hours times rate; rate is the year's Utah volunteer rate or an approved professional rate | Confirmed (template); rate source each year is Open |
| Finance | Budget lines | Proposed, Projected, Actual, Variance (over or under) per line, for general operating and per event | Confirmed (template); Proposed versus Projected meaning Open |
| Finance | Totals | Earned income, public support, private support, operating revenue, operating expenses, in-kind | Confirmed (template) |
| Finance | Contributed, earned, self-generated revenue; CASWJ allocation; funding request and growth % | KPI MASTER columns | Open (formulas) |
| Locations | Activity locations | Street, city, ZIP, county, days of activity; no home addresses; Utah only | Confirmed (UA&M sheet) |
| Venues | Uses per named venue | Counts per venue and use type (event, audition, exhibit) | Open (list of venues) |
| Compliance | Leadership compliance status | Complete only when every key volunteer has every item | Confirmed (template) |
| Website | Site visits (traffic) and unique visitors | CASWJ-wide, per month, entered by hand from Wix reports | Confirmed by Dillon 2026-11-05; exact Wix report names Open |
| Marketing | Events with complete details and promotional materials 45 days ahead | Count per AO per period | Confirmed by Dillon 2026-11-05 (45 days); built with event submissions, P3 |

## Minimum pilot data (WJS and WJYT, for the milestone)

- Events with date, name, venue, activity type, total attendance, West Jordan and non-West Jordan counts, capacity, and free or paid.
- Rehearsal counts, with present and expected counts.
- Participants by residency for the period.
- Volunteer hours by month and task category.
- Budget lines for the fiscal year (Proposed, Projected, Actual).
- WJYT: every number is an aggregate count; no youth names, no individual youth rows, no youth volunteer rows (open question 21).

## Volunteer hours note (replaces the VolunTime note for 2.7)

- Today: volunteers log time in Clockify; an export goes into the Clockify Import tab, whose cleaned columns feed the Volunteer Log. Summary tabs total hours and in-kind value.
- Inspected 2026-11-05 with Dillon's OK (read only, nothing run): despite the folder name "Volunteer Hours Tracker - Developer Resources", code-caswj-project-master.zip is an event, marketing milestone, and venue manager (Next.js 16 and Supabase, internship project "caswj-platform"). It creates events from templates that generate milestones a set number of days before the event, keeps a venue list with capacity, and mirrors events and milestones one way into a Google Calendar. It has no volunteer hours code. internship-schema.sql is the matching database dump plus board meeting and agenda item tables. No keys or passwords in the code. Its access rules let any signed-in user change every row (including people), so its data model is reusable for Phase 3 (events, milestone templates, venues, calendar mirror) but its permissions are not. The zip also contains two CASWJ wordmark PNG files (blue and white); the portal still needs the official logo files (GitHub issue #2). The two zips marked REMOVE were not opened.
- Proposed for 2.7: import the cleaned Volunteer Log as CSV (or the Clockify export directly), with duplicates blocked and failures listed.

## Not read

- Personal contact lists were read only to their headings (committee roles, Insiders, name tags, local artists, donors).
- Not opened: the JSON key file (the API Info doc was previewed only; see question 19), the code zips, the 2025 report folders' contents, the intern project's data folders, the sponsorship files, the platform feature brief and wireframes.

## Open questions (proposed answer for each)

1. Which organizations does Phase 2 cover? Accepted 2026-11-05 (Dillon): WJS and WJYT as pilots; the data model allows all the groups (ten since 2026-11-06), and other AOs are added later by an administrator.
2. Phase 2 plan change: 2.7 is "Volunteer hours from Clockify or the Volunteer Log CSV" instead of VolunTime. Accepted 2026-11-05 (Dillon): yes.
3. Is VolunTime somewhere else? The Drive prototype is not a volunteer hours tracker (see Volunteer hours note). Accepted 2026-11-05 (Dillon): Dillon shares VolunTime's code or confirms it is retired in favor of Clockify; 2.7 uses Clockify either way.
4. Attendance record. Accepted 2026-11-05 (Dillon): one event record holds date, name, venue, activity type, total attendance, West Jordan count, non-West Jordan count, capacity, free or paid, and free or discounted tickets used. Unknown residency = total minus the two counts, shown as unknown, never guessed.
5. How AOs know residency at events (ticket ZIP codes, sign-in, estimate). Accepted 2026-11-05 (Dillon): the portal records the method per event (ticketing, sign-in, estimate).
6. Participants versus audience: are participant counts unique people per period or totals across activities? Accepted 2026-11-05 (Dillon): unique people per period, entered as counts.
7. Rehearsal Participation template: does one exist? Accepted 2026-11-05 (Dillon): if not, the portal record follows the README fields (date, activity, present, expected, rate).
8. Budget columns: what is "Projected" versus "Proposed"? Accepted 2026-11-05 (Dillon): Proposed is the request at budget time; Projected is the current forecast during the year. Dillon to confirm.
9. Approved budget: the README keeps the approved budget apart from proposed versions. Accepted 2026-11-05 (Dillon): the portal marks a budget version Proposed, Approved, or Amended, with history.
10. City grant categories. Accepted 2026-11-05 (Dillon): an administrator-maintained mapping from each Budget Template line to a city category; Dillon confirms it once.
11. Where actuals come from. Accepted 2026-11-05 (Dillon): Phase 2 imports the Actuals column the AO keeps in its sheet, labeled "from AO sheet"; QuickBooks stays authoritative and untouched.
12. KPI MASTER formulas: is self-generated revenue contributed plus earned, and which revenue lines are "contributed"? Accepted 2026-11-05 (Dillon): Dillon supplies the formulas; until then these show as Open.
13. Calendar year and fiscal year in one summary. Accepted 2026-11-05 (Dillon): the draft annual summary shows program data for the calendar year and finance for the fiscal year, each labeled.
14. Marketing lead time. Answered by Dillon 2026-11-05: 45 days. The portal stores it as a setting; the template question that says 30 days should say 45.
15. Compliance checklist versus portal onboarding: the portal's checklist has conflict of interest, code of conduct, and background check consent but not "Volunteer leader survey". Accepted 2026-11-05 (Dillon): add that item to onboarding (Phase 1 setup screen, no code), and the portal shows compliance status from it.
16. Activity type list: where do auditions and rehearsals go? Accepted 2026-11-05 (Dillon): add "audition" and "rehearsal" as types that do not count toward public activities.
17. Social media and Wix. Answered by Dillon 2026-11-05: start with generic Wix website metrics such as traffic and unique visitors. Accepted 2026-11-05 (Dillon): Phase 2 adds CASWJ-wide website figures entered by hand each month (site visits and unique visitors, using the names Wix shows in its reports; to be confirmed from one Wix export or screenshot). Social media follower counts stay Phase 6.
18. Missing templates (Event & Activity Locations, Rehearsal Participation, Annual Report Instructions, Reporting Definitions & Guidance). Accepted 2026-11-05 (Dillon): add them if they exist; otherwise the portal fields become the definition, confirmed by Dillon.
19. Security: the Data Analytics "API Info" folder holds a file named like a Google service account key, and the "API Info" doc lists credentials in plain text (a Wix API token and account ID, a Mailchimp API key, the Google Analytics property and a link to that key file), followed by setup notes for the Meta (Facebook and Instagram) Graph API. Dillon said 2026-11-05 the folder is safe to view; only a short preview was read and no value is recorded anywhere. Accepted 2026-11-05 (Dillon): rotate the Wix token, the Mailchimp key, and the Google service account key, since the doc has been readable by everyone with access to that shared drive; keep new keys in a password manager or the hosting provider's secret settings, not in Drive. Useful for Phase 6 and the website metrics: CASWJ already has API access set up for Wix, Mailchimp, Google Analytics, and Meta.
20. Prototype code. Answered 2026-11-05: yes. Read from the local Google Drive copy into a scratch folder outside the repository; nothing run or committed. Findings in the Volunteer hours note.
21. Youth: does WJYT log youth volunteers or youth participants by name anywhere (Clockify, Ludus student names)? Accepted 2026-11-05 (Dillon): the portal accepts WJYT volunteer hours only as totals unless every volunteer is an adult.
22. Ticketing exports (Ludus, BuyYourTix, Zeffy) could give attendance and ZIP codes. Accepted 2026-11-05 (Dillon): later (Phase 6 and 7); Phase 2 enters attendance by hand or CSV.
