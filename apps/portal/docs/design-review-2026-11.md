# Design review, November 2026

Reviewed 2026-11-11 on production (portal.wjarts.org, version 0.16.0), signed in as System administrator, at desktop width (1280 px) and phone width (375 px). Production holds little data, so the report screens were also checked on dev with sample data. Measured against docs/brand.md, docs/ui-ux-principles.md (especially Part 6, fewer cards; GitHub issue #27), docs/loading-feedback.md, and the Design section of CLAUDE.md. Nothing on production was saved or changed.

Dillon asked on 2026-11-11, during the review, to apply the fixes ("auto-apply any fixes"), to give the report views the approved report styles and chart styles, and to give the annual report prominent headings for the other numbers tracked for the organization. The **Status** column says what was done on branch `claude/beautiful-leakey-4de7a2` (committed, not pushed or merged; that still needs the ship approval).

Ranks: **High** hurts the November 16 report opening or looks broken; **Medium** looks unfinished or cluttered; **Low** is polish.

## Top 10

| # | Page | Finding | Rank | Status |
| --- | --- | --- | --- | --- |
| 1 | Reporting (form) | 19 boxes on one form, 15 of them boxes inside boxes (every number, Add an event, Add a rehearsal, Productions, Submit, the chart, every goal) | High | Fixed: inner boxes are now flat with a divider |
| 2 | Annual report | 42 boxes, 33 nested (every read-only answer is a framed box) | High | Fixed: read-only answers are shaded text with a left rule |
| 3 | Annual summary (all organizations) | Each organization's value is a long run-on line ("JRCO: 0; WJS: 1; ..."); on a phone the table breaks into huge empty gaps | High | Fixed: rebuilt in the approved report style, one row and teal bar per organization |
| 4 | Annual report | No view of the other numbers the portal tracks for the organization | High (Dillon's request) | Added: "Numbers tracked for (AO), (year)" with a heading per area |
| 5 | Home | Three boxes (roles, tasks, feedback); the fewer-cards principle names Home | Medium | Fixed: headed sections with dividers, roles as rows |
| 6 | Monthly check-in, Staff review, annual report compliance, View as | Tables missed the standard table style: centered, cramped headings, no navy rule | Medium | Fixed |
| 7 | Every table | Row names (first column) were uppercase small labels, like column headings | Medium | Fixed: row names in bold sentence case |
| 8 | Report years | 32 boxes, 29 nested (each question's Factors group is a box) | Medium | Fixed by the same flat rule (grouped fields now use a left rule) |
| 9 | Several pages | Internal build wording on production ("not part of Phase 1", "Numbers are entered in later tasks", "Roles are starting concepts", "Phase 1 review release", "(the approved rule)") | Medium | Fixed |
| 10 | Page not found | Bare text in the corner, no logo or spacing | Medium | Fixed: uses the public page layout |

## What changed (summary for the ship checkpoint)

- **Fewer cards (app/globals.css):** inside a card or section, inner cards, notices, sections, chart frames, and table frames lose their border and corners and get a hairline divider instead. Grouped fields use a 3 px left rule instead of a box. Read-only answers are shaded with a left rule.
- **Tables:** five tables got the standard `table` class; row names are no longer uppercase.
- **Home:** roles, tasks, and feedback are headed sections with a navy rule; the two buttons sit under Feedback.
- **Annual summary:** the approved report cover (gradient art, white wordmark, navy panel) with "Draft, not certified" once; section heads with the navy rule (no repeated draft badges); "What is missing" with a count badge; numbers bold in the table. The combined view shows each number large, then one row per organization with a teal amount bar on one scale, gray hatching for "Not entered" (approved chart styles, 2026-11-05).
- **Annual report:** new read-only section after Initial data tracking, "Numbers tracked for (AO), (year)", grouped under Programs, Attendance, Participation, Volunteers, Finance, and so on, each heading 20 px with a gold edge; value right-aligned with the change from last year beside it. It is in the section menu as "Numbers tracked, For reading". It uses the same totals as the Reporting page, so finance numbers only show to people who may see them.
- **Buttons:** the Open or Next button on the choose-an-organization pages (Reporting, Budgets, Volunteer hours, Monthly check-in, Annual report, Annual summary) is now primary, since it is the one main action there.
- **Wording, 404 page, venue spacing:** as listed above.
- **Tables (added 2026-11-11 at Dillon's request):** on screens 768 px and wider, the first column of every standard table stays in view while the rest scrolls sideways (People keeps the select box and the name). On phones, every table row shows as a card: the first column is the card's title and each other column is a labeled line. Checked on dev: People and Onboarding at 375 px (no sideways scroll) and Onboarding at desktop.
- Checked: typecheck and 102 app tests pass; Home, Annual summary (one organization and combined), the annual report, and the Reporting form looked at in the browser on dev at desktop width; the combined summary also at 375 px (no sideways scroll). Not checked: other pages after the change, a non-administrator view, the printed summary.

## Page by page

### Home
- **Medium, fixed.** Three boxes for roles, tasks, and feedback (Part 6). Now headed sections.
- **Low, open.** The two buttons were detached from the Feedback text; now under Feedback.
- **Low, open.** Phone top bar is about 140 px tall (wordmark, "CASWJ Portal", Menu) and stays on screen, using about a sixth of a phone screen. Proposed fix: one row, about 64 px, with the flame badge and Menu.

### Organizations
- **Medium, fixed.** "Editing organizations is not part of Phase 1" on production. Now a plain description.
- **Low, open.** Short name repeats the full name for 8 of 10 organizations; consider hiding the column, or showing the real short names (WJS, WJYT) if they exist.

### People
- **Low, open.** "Bulk assign selected" shows as a full button even when nothing is selected. Proposed: disable it until a box is ticked, or move it to appear above the table when rows are selected.
- **Low, open.** The search box sits on its own row under the filters, and the button is "Filter" here but "Show" on Profiles. Proposed: one filter row and one word ("Filter") everywhere.
- **Medium, open.** On a phone, four filters fill the whole screen before the first person. Proposed: fold filters behind a "Filters" button on phones.
- **Data, for the other session.** Production now lists two "Dillon Workman" records (one with a sample-looking ID ending 0001, which "Edit your profile" opens) and three imported names with a double space between first and last name. Not changed here.

### Person page
- **Medium, open.** Seven boxed sections and six primary buttons on one page (the brand allows one main action per screen). Proposed: one surface with headed sections (Part 6), and secondary buttons for the per-section saves.
- **Low, open.** The browser tab says "Person" rather than the person's name.

### Profiles and a profile page
- **Low, fixed.** "(the approved rule)" in the clean-up text.
- **Low, open.** The administrator clean-up tool ("People who left") sits in a box at the bottom of a directory everyone sees. Proposed: move it to the Help or an admin area, or show it only to administrators (it may already be), without the box.
- **Low, open.** An administrator editing someone else's profile reads "A photo of you only". Proposed: "A photo of this person only" when it is not your own profile.
- **Low, open.** No breadcrumb on Profiles, unlike the other pages.

### Contacts and Imports
- **Question for Dillon.** "Sample adult contacts only" and "Import sample contacts" show on production. I did not change them, since changing the words could suggest real contact imports are approved. Should production say "Adult contacts only"?
- **Low, open.** The empty table shows only headings and "No contacts you can see." Proposed: an empty state with one sentence on how contacts get added and, for administrators, the Import button.
- **Low, open.** The file picker uses the browser's own unstyled "Choose File" button.

### Reporting (choose, then the form)
- **High, fixed.** 19 boxes, 15 nested. Now flat with dividers.
- **Medium, open.** "Submit" sits in the middle of the form, between the first numbers and Events and rehearsals, with a long list of past reopen and submit events under it. Proposed: move Submit to the end of the page and fold the history into a "History" link.
- **Medium, open.** The period list mixes "FY 2026-2027", "2026", "FY 2025-2026", "2025". Proposed: group them under "Calendar years" and "Fiscal years".
- **Low, open.** Each number's help ends with "Unit: count (whole number). Version 1." Proposed: drop "Version 1" for non-administrators.
- **Low, open.** In the totals table, "Not entered" wraps over two or three lines in narrow number columns.
- **Medium, fixed.** Next/Open was an outline button; now primary.

### Budgets and Volunteer hours
- **Low, fixed by the flat rule.** The empty state put a single link ("Import from the AO's sheet (administrators)") in a box inside a box.
- **Low, open.** Intro text mentions tools AO leaders may not know (Clockify export, AO sheet, QuickBooks). Proposed: one plain sentence each, with the details on Help.

### Monthly check-in
- **Medium, fixed.** The months table was a box inside a box with centered, cramped headings. Now the standard table.

### Annual report
- **High, fixed.** 42 boxes, 33 nested; read-only answers were framed boxes.
- **High, added.** Numbers tracked for the organization, with a prominent heading per area (Dillon's request).
- **Low, open.** Before the report opens, sections with no answers already show "Draft" for some organizations (WJS on production). Worth confirming the status rule.
- The cover, section menu, Wellness and Impact tags, and approval footer follow the approved design and look good at both widths.

### Staff review and Board review
- **Medium, fixed.** Staff review's table was centered and cramped. Now the standard table.
- Board review: clean; the empty state explains when scoring starts.

### Annual summary
- **High, fixed.** Rebuilt in the approved report and chart styles (see "What changed"). Before: repeated "Draft, not certified" badges on every heading, a box inside the section for "What is missing", run-on per-organization lines, and a broken phone layout.

### Metrics
- **Medium, fixed.** "Numbers are entered in later tasks" removed.
- **Low, open.** The Metric column is narrow, so names wrap to three or four lines while other columns have spare room. Proposed: give the name column at least a third of the width.

### Onboarding
- Clean. Empty state explains what to do. **Low, open:** the filters sit beside the "Items and groups" button with uneven alignment.

### Roles
- **Medium, fixed.** "Roles are starting concepts, not an approved hierarchy" removed.
- **Low, open.** The "Can" column is one long semicolon list per role. Proposed: a bulleted list, or group by area (People, Reporting, Finance).

### Reporting periods and Venues
- **Low, open.** Two "Add" forms come before the list of periods. Proposed: list first, adding below or behind an "Add a period" button.
- **Low, fixed.** Venue name and its capacity ran together ("Center(capacity 229)").
- **Low, open.** Every venue row opens an inline edit form with Save and Retire, 12 buttons for 6 venues.

### Feedback
- **Low, fixed by the flat rule.** "Who is this for?" was a box inside the form box.

### Help
- Seven guide cards. These are things people pick from, which Part 6 allows. **Low, open:** make each whole card the link (Part 6 rule 3), and show "Last revised" in muted text.

### Releases
- **Low, fixed.** "The first one is added as part of the Phase 1 review release" removed.
- **Low, open.** On production the release history is empty while the footer shows 0.16.0. Proposed: record 0.16.0 as the first production release.

### Register a person
- **Low, fixed by the flat rule.** "First membership" was a box inside the form box.

### Report years
- **Medium, fixed by the flat rule.** 32 boxes, 29 nested.
- **Low, open.** "Created 2026-11-10" uses a computer date format; other pages say "Nov 10, 2026". The help text shows placeholders such as `{year}` and `{fy_next}`; fine for administrators but could use a short example.

### Sign in, Privacy, Terms
- Sign in could not be seen while signed in (it sends signed-in people to Home); not reviewed. Privacy and Terms read well, with a good line length.

### Page not found
- **Medium, fixed.** Was unstyled text in the corner. Now the public layout with the wordmark and footer.

## Not covered
- Non-administrator views (AO leader, contributor, board member). Needs a sample sign-in by Dillon.
- Pages behind actions (bulk assign, a check-in month, board scoring, the final report and PDF).
- Loading states (docs/loading-feedback.md F1): no page showed a skeleton; production pages loaded quickly, so no blank waits were seen.
