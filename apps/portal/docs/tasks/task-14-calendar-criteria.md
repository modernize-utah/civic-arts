# Step 14: The 2027 season calendar, with the venue Google Calendars

Status: Approved by Dillon at Checkpoint 1 on 2026-11-17, as written (including Claude's calls in Decisions 2). Database change: yes (Part B), so Checkpoint 2 applies. New outside connection: Google Calendar API, one way (Part D). No new npm package expected (the Google API is called over HTTPS with the service account's signed token; if a package turns out to be needed, it is asked for first). Version 0.34.0.

## Scope decided by Dillon (2026-11-17, question window)

- Asked for: the 2027 event calendar made accurate and uploaded to the portal, and the venue Google Calendars connected.
- Sources: the **YoY CASWJ Event Calendar** Google Sheet and the venue Google Calendars.
- Who it is for: all AO leaders see the combined CASWJ calendar, to avoid clashes and plan venues. It replaces the Wix internal calendar.
- Approach: a new **season calendar** in the portal (its own list of events, separate from the Reporting page events), imported once from the sheet and kept in the portal after that. The existing Google embed stays on the page as a backup.
- A link to the **marketing timeline planner** on every event row and event page, and one above the list.
- Google: the portal pushes, one way. Confirmed events are copied to the venue's Google calendar and to "CASWJ Events" (calendar@wjarts.org). Venues with no Google calendar (parks, Pioneer Hall, Mid-Valley) go to CASWJ Events only. Nothing is read back or changed from Google.
- Editing: AO leaders add or change their own organization's events as **Tentative**; administrators confirm them. Only Confirmed events go to Google.
- Import: every 2027 row comes in. Rows with an open question come in as Tentative, with the note kept, and are settled in the portal.
- Not in this step: weekly rehearsals and room bookings (they stay on the Google calendars and show in the embed; room bookings are Phase 5), the parked Phase 3 operations (#36), two-way sync, and the marketing timeline itself (Phase 6.1).
- Look: a TBL-01 list grouped by month (TBL-06 on phones) plus a new month grid, CAL-01 (Proposed). The embed sits on a "Google calendars" tab.

## What exists today (read 2026-11-17, main 2f08c74, 0.33.0)

- **YoY CASWJ Event Calendar** (Google Sheet, Dillon's Drive). Tabs: Event Calendar Schedule, CVCUCAC, Corner, Viridian, Source Fields. Columns: Year, Artistic Organization, Venue, Event Name, Duration (days), start and end weekday, week numbers, dates, Notes. 8 rows for 2026 and 43 for 2027, across 9 organizations (the 7 AOs plus Sky Island Quartet and CASWJ) and 10 venue names (Community Room, Conservation Garden Park, Corner, CVCUCAC-Full, CVCUCAC-GP Rooms, CVCUCAC-Lobby, Mid-Valley Performing Arts Center, Pioneer Hall, Veterans Memorial Park, Viridian).
- Checked read-only: every weekday matches its date, and no two 2027 events share a venue on the same day. The sheet's week numbers are 1 lower than the portal's rule (week 1 is the week containing January 1, Sunday to Saturday, Dillon 2026-11-07), and 2 lower for the two Sunday events. The portal works out its own week numbers and does not import the sheet's.
- Open items in the 2027 rows: Jazz Band Summer Concert (Thursday 5/27, or Friday 5/21?), Community Band Summer Concert (5/28, or Saturday 5/22?), Sky Island Quartet 5/15 ("confirm, not 5/8"), Holiday Concert 12/4 (12/11 an option), Jazz Fall Concert 10/15 ("UMEA conflict?"), Art in the Park backup 5/8 falls before the main date 5/22, and 4 Sky Island Quartet rows have no event name.
- **calendar@wjarts.org** ("CASWJ Events"): 2 events in 2027. Art in the Park is on **5/1/2027** there, but **5/22** in the sheet. Plein Air Festival 9/25 matches.
- **CASWJ Corner Building Calendar**: weekly rehearsals and meetings (WJYT, Sky Island, Jazz Band, Literary Arts, Mountain West Chorale, CASWJ Board), all repeating, booked on room resources "CASWJ Corner-1-Rehearsal Space (50)" and "CASWJ Corner-1-Office (10)". None of these are in the sheet.
- CVCU Community & Arts Center and Viridian Event Center calendars: not opened (this account is not subscribed). Their IDs are in the Wix embed.
- The Wix internal calendar is one Google embed (America/Denver, week starting Sunday) that stacks 7 calendars: calendar@wjarts.org, five venue group calendars, and US holidays.
- In the portal: Reporting page events (`program_items`, Task 2.4) have one date and exist for counts (attendance, tickets). Venues and setups (`venues`, `venue_setups`, Tasks 2.4 and 2.4c) are kept by administrators. There is no calendar page. The Phase 3 calendar view (Task 3.7) was approved but never built; its database work is parked on `archive/phase-3-events`.
- No design-system style exists for a calendar grid. CHT-20 (calendar heat map) is a chart, not a calendar.

## Part A: Calendar page

1. A new **Calendar** item in the sidebar, at `/calendar`, for administrators, CASWJ staff, and AO leaders. Board reviewers and contributors do not see it in Step 14 (Claude's call; see Decisions).
2. The page has three tabs: **List** (default), **Month**, and **Google calendars**.
3. **Year** filter (2027 first; any year that has events), and filters for organization (one, several, or all), venue, and status (Tentative, Confirmed, Cancelled; Cancelled hidden by default). Filters use BTN-11 chips.
4. **List**: a TBL-01 table grouped by month, with a month heading row. Columns: Dates (one day, or a range such as "Mar 5 to Mar 28"), Week (portal week number, Sunday to Saturday), Organization, Event, Venue, Status (BDG-10: Confirmed good, Tentative warning, Cancelled neutral), Google (sent, waiting, problem, or not sent), and a "Plan marketing" link. Below 768px each row becomes a TBL-06 block.
5. **Month**: CAL-01, a month grid from Sunday to Saturday with the week number at the start of each row. Each event shows its organization's short name and event name in text, so color is never the only signal (4.5:1 contrast). A run of several days shows on each of its days. Arrow keys move between days; Enter on an event opens it. Below 768px the Month tab shows the List instead.
6. **Google calendars**: the existing Google embed (the same calendars as the Wix page: CASWJ Events, the venue calendars, US holidays), labelled "Backup view from Google. Weekly rehearsals and room bookings are here." If the viewer cannot see a calendar in Google, Google shows that, and the portal adds one line: "Ask the Executive Director for access to a calendar you cannot see."
7. **Marketing link**: "Plan marketing" on each event row and event page, and "Marketing timeline planner" above the list. The address is kept by administrators (Part C). Until an address is set, the links are hidden (never broken links).
8. Opening an event shows an event page: all fields, notes, status, Google sync state for each calendar, and its change history (LST-02).

## Part B: storage (database change, Checkpoint 2)

1. A new table for season events: organization (an AO or CASWJ; Sky Island Quartet is added as an organization if it is not already one, after Dillon confirms), event name (required, up to 120 characters; the 4 unnamed Sky Island rows come in as "Sky Island Quartet concert" and Tentative), venue (from the Venues list) or a venue note, start date, end date (same or later), optional start and end time (all-day when blank), status (Tentative, Confirmed, Cancelled), notes (up to 1,000 characters), and who created and last changed it.
2. Change history for every add, change, confirm, and cancel, with who and when (like `program_item_history`). Events are cancelled, never deleted; administrators can remove a wrong import row with a reason, which stays in history.
3. Venues gain an optional **Google calendar** field (the calendar's ID), kept by administrators.
4. Google sync records: for each event and each Google calendar, the Google event ID, last sent time, and last problem (text). Read by administrators; written only by the server.
5. Settings kept by administrators: the CASWJ Events calendar ID, and the marketing timeline planner address (an https address).
6. Rules in the database: AO leaders can read every season event (combined view) and add or change events only for organizations where they hold an active leader membership, and only as Tentative. Changing a Confirmed event sets it back to Tentative and tells administrators on the event ("Changed after confirming"). Only administrators confirm, cancel, or remove. Cross-AO isolation and revoked access are tested.
7. Week numbers are worked out by the database from the start date (Sunday to Saturday, week 1 contains January 1), not stored from the sheet.
8. No field holds a person's name, contact, or a youth's details. The notes box says: "Dates and logistics only. No names of youth or private contact details."

## Part C: import from the sheet

1. Administrators get **Import events** on the Calendar page: upload a CSV saved from the YoY sheet's Event Calendar Schedule tab (the same columns).
2. A preview lists every row before anything is saved: what will be added, which rows are duplicates (same organization, event name, and start date as an existing event; never added twice), and which rows have problems (unknown organization, unknown venue, end before start, missing date). Nothing is saved until the administrator selects **Import**.
3. Venue names from the sheet are matched to the Venues list through a mapping the administrator confirms in the preview (for example CVCUCAC-Full, CVCUCAC-GP Rooms and CVCUCAC-Lobby to "CVCU Community & Arts Center", with the space kept in the venue note). Unknown venues are added to the Venues list first, by an administrator.
4. Rows with a note that asks a question, the Art in the Park date clash, and the unnamed Sky Island rows come in as **Tentative**, with the note kept. Other rows come in as **Confirmed**, the sheet's notes kept (Claude's call; Dillon can choose all Tentative at Checkpoint 2).
5. The import is recorded (who, when, file name, rows added, skipped, and failed) and failures stay visible until dismissed.
6. Real records: the 2027 rows are organizational event dates only (no personal data). On dev the import uses the real 2027 rows so the calendar can be checked for accuracy; on production the same file is imported only after Checkpoint 3. The 2026 rows are not imported (past season; Claude's call).

## Part D: Google Calendar, one way

1. Setup (Dillon, step by step at the time, after Checkpoint 2): in Google Cloud under admin@wjarts.org, a project with the Calendar API turned on and one service account with a key. Each target calendar (CASWJ Events and each venue calendar) is shared with the service account's address with "Make changes to events". No Workspace-wide access is granted. The key is stored only in Vercel environment settings, never in the repository.
2. When an administrator confirms an event, the server copies it to the venue's Google calendar (if the venue has one) and to CASWJ Events. Changing or cancelling a Confirmed event updates or cancels those copies. A copy carries the event name, organization, venue, dates or times, and "Managed in the CASWJ Portal" with the event's portal link. Notes are not sent.
3. The portal changes only Google events it created (it keeps their IDs). It never edits or deletes anything else on those calendars.
4. If sending fails (no access, key problem, Google down), the event shows "Google: problem" with the reason for administrators, and **Try again**. Nothing is lost; the portal stays the record.
5. Dev never writes to the real calendars: on dev, every target is one test calendar, "CASWJ Portal test" (created by Dillon at setup). Production sending starts **Paused** and is switched on by Dillon (like the email reminders), after the import is checked.
6. Cost: none expected. The Google Calendar API is free within its daily limit (far above CASWJ's use); the service account is free. Upkeep: check the key once a year (calendar reminder), reshare a calendar if its sharing changes, and look at "Google: problem" when it appears.
7. Privacy wording for the Privacy page: "Confirmed season events (organization, event name, venue, dates) are copied to CASWJ's Google calendars. Notes and people's details are not sent."

## Decisions

1. Asked and answered by Dillon (2026-11-17, question window): sources; who it is for; season calendar plus Google embed as backup; marketing link on every event; one-way push; venue plus CASWJ Events; AO leaders propose and administrators confirm; open items as Tentative; season events only; List plus CAL-01 month grid.
2. Claude's calls, for Dillon to check while reading: contributors and Board reviewers do not see the calendar in Step 14; rows without a question import as Confirmed; 2026 rows are not imported; notes are not sent to Google; dev sends to one test calendar; production sending starts Paused; changing a Confirmed event returns it to Tentative.
3. Open, needed at build time (asked then, one at a time): the marketing timeline planner's address; whether Sky Island Quartet is added as an organization; the CVCU and Viridian calendar IDs (or share them with the service account); the right date for Art in the Park (5/1 or 5/22).
4. New style CAL-01 (month grid) starts as Proposed and is shown on the Style Guide page for Dillon's review before it is used anywhere else.

## What could go wrong

- Dev writing to the real Google calendars: prevented by the test calendar on dev and Paused sending on production; checked before Checkpoint 2.
- Double entries in Google if a send is retried: the portal keeps each Google event ID and updates it instead of adding a new one.
- A duplicate import of the same sheet: blocked by the organization, name, and start date check; the preview shows skipped rows.
- Venue names that do not match: the preview stops the import until each name is mapped.
- An AO leader changing another AO's event: blocked in the database; tested.
- Someone edits the Google copy by hand: the portal does not read it back, so the next change in the portal overwrites it. The Google event's description says it is managed in the portal.
- The embed shows nothing to a viewer without Google access to a calendar: the line under the embed explains it.
- The key leaks or expires: it lives only in Vercel settings; sending shows a problem and nothing else breaks.
- Week numbers disagree with the sheet: expected (the sheet is 1 off); the portal's rule is Dillon's 2026-11-07 decision.
- Youth names typed into notes: the help line warns, and notes are never sent to Google.

## How it will be checked, and as which roles

- Automated tests: week numbers (Sunday start, week 1 contains January 1, including 2027's Sunday events), import preview (duplicates, unknown venue, end before start), permissions (AO leader adds Tentative only for own AO, cannot confirm, cannot change another AO's event; revoked membership loses access; contributor and Board reviewer cannot open), confirm sends exactly one copy per target calendar, retry updates and does not duplicate, cancel cancels the copies. Existing tests pass.
- Role checks on dev (Playwright, or in the database as sample people where a sign-in code would be needed): administrator (import, confirm, cancel, settings, retry), AO leader of WJS (sees all AOs, adds a Tentative event for WJS only), contributor and Board reviewer (no Calendar).
- Administrator browser check on dev: the 43 imported 2027 rows match the sheet, row by row (dates, organization, venue, status); the open items are Tentative; List and Month at desktop and 375 px; keyboard only on the Month grid; the Google calendars tab; a confirmed event appears on the "CASWJ Portal test" Google calendar and a cancel removes it.
- /code-review on the diff and the supabase-postgres-best-practices skill for the migration, before Checkpoint 3.

## After shipping

- Release row 0.34.0 (dev; production per #49).
- Help guides offer: Administrators (Calendar, Import events, confirming, Google problems), AO leaders (Calendar, proposing an event), Getting started (sidebar).
- Progress page republished from docs/progress.md.
- Style Guide page: CAL-01 as Proposed with a live example; docs/design-system.md row.
- Data dictionary and permissions matrix: the new tables, settings, and Calendar rows.
- Privacy page wording (Part D7), for Dillon's approval.
- Production: the 2027 import from the same CSV, checked against the sheet; then Dillon's Google setup on production and the switch from Paused to On (asked separately).
- Retire the Wix internal calendar page (Dillon, when he is happy with the portal's).
