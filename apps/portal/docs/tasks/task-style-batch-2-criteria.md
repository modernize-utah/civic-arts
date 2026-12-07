# Task: Style batch 2 (tables and lists)

Status: Shipped as 0.25.0 on 2026-11-15 (main 3cd84a6). Approved at Checkpoint 1 by Dillon, 2026-11-15. Drafted 2026-11-12; Dillon's 8 answers (docs/tasks/task-style-batch-2-checkpoint-1-answers.md) written in 2026-11-15, after main 0.24.0 was merged in. globals.css line numbers below are from 2026-11-12 and have moved by about 16 lines.

Source: build batch 2 of docs/style-guide-audit.md. Style IDs and classes are from docs/design-system.md. The exact CSS and markup of each ID were read from the Portal Style Guide page (https://claude.ai/artifact/B2xsv5F7bkUVCdkUymi8C9) on 2026-11-12. Code checked on branch claude/progress-audit-2026-11-12 (commit dae18ba). Batch 1 (MSG-06, BDG-10, FLD-05, BTN-08, TBL-03) is drafted separately on claude/draft-style-batch-1 and is not repeated here.

## Scope

Five items, all approved on 2026-11-11. CSS and small markup, plus two `loading.tsx` files (a Next.js feature). No database change, no new data, no permission change, no new package. Icons come from lucide-react, which is already a dependency (^0.460.0).

1. BTN-10: an icon button class.
2. TBL-06: an edit icon button at the top right of phone rows, on tables where a row can be edited.
3. CRD-09: one shared row-list class in place of the Profiles-only classes.
4. CRD-03: a linked card class, where the whole card is the link.
5. LDG-04: skeletons on People and Person while they load (issue #1).

## What the code shows (facts that shape the criteria)

- No table has its own "Edit" action today. A row's title link opens the record, and the record page holds the edit form. The row actions that do exist change a status: Person (Set end date, Suspend, Reactivate, Mark done, Undo, Not needed), Review (Ready for board) and Launch (Tick as done, Untick). They are not edits.
- Tables whose title link opens a page where that row is edited, for administrators only:
  - People: app/(portal)/people/page.tsx. The person page has the Details form (`updateDetails`).
  - Metrics: app/(portal)/metrics/page.tsx. The metric page has the labels form (`saveLabels`).
  - Roles: app/(portal)/roles/page.tsx. The role page has the role form (`saveRole`).
- Not included, because the opened page has no edit form: Reporting events and rehearsals (the item page can only cancel or remove), Imports, Check-ins, Review and Onboarding.
- Phone rows (0.17.0) already apply to every table inside `.table-wrap` below 768px (app/globals.css line 2455). There is no `.table-stack` class. Labels come from components/TableCardLabels.tsx.
- Row lists today: Profiles uses `.profile-list` and `.profile-row` (app/globals.css lines 2083 to 2096; two lists in app/(portal)/profiles/page.tsx). Home's "Your roles" uses `.role-rows` (lines 2348 to 2366), the same pattern under another name.
- Linked cards: none today. The only cards that each stand for one thing people pick from are the 7 guide cards on Help (app/(portal)/help/page.tsx, `.guide-list > li.card`, with a link in the heading). The other `.card` uses hold forms or report sections.
- People and Person have never been timed. Issue #1 says that is where people wait. People runs 4 lookups at once; Person runs 11 at once (both in one `Promise.all`).
- The reduced-motion rule (app/globals.css line 13) shortens animations to 0.01ms but does not stop them repeating. A repeating skeleton shimmer would flicker under it. The Style Guide's own rule also sets one repeat.
- Two places where the Style Guide page and the written rules differ: the CRD-03 hover turns the border navy on the page, but docs/design-system.md says the border stays; the CRD-09 avatar on the page is a circle, but Profiles uses a rounded square and ui-ux-principles Part 6 says profile photos are square.

## Acceptance criteria

### 1. Icon button (BTN-10)

Where: app/globals.css (new `.icon-btn` rule). Used only by item 2 in this batch. No new component, since there is one use.

1.1 `.icon-btn`, copied from the Style Guide: 44 by 44px, 1px rule border (#D6DDE7), 8px corners, white fill, navy icon at 20px. Hover: mist fill. Press: shrinks to 0.95 over 80ms and springs back.
1.2 Every icon button has an accessible name that says what it acts on, such as "Edit Jordan Example". The icon is `aria-hidden="true"`. A `title` of "Edit" shows the word on mouse hover.
1.3 It works on both `<a>` and `<button>`: a link version has no underline and the same size.
1.4 Focus shows the approved 2px navy focus ring. With reduced motion on, the press does not animate.

Smaller option: this is already the smallest. The alternative is to leave BTN-10 unbuilt until it has a second use, which also drops item 2.

### 2. Edit button on phone rows (TBL-06)

Where:
- Tables: app/(portal)/people/page.tsx, app/(portal)/metrics/page.tsx, app/(portal)/roles/page.tsx.
- CSS: app/globals.css, the "Tables as cards on phones" block (lines 2455 to 2565).
- components/TableCardLabels.tsx is not changed.

2.1 On People, Metrics and Roles, each row gets a last cell, `td.row-edit`, holding a BTN-10 link with the Lucide `Pencil` icon. It is named "Edit" plus the row's name. It goes to the same record page as the row's title link.
2.2 The button is rendered on the server only for administrators, the same people the record page lets edit. Nobody else sees it, and the record page keeps its own server checks. No permission changes.
2.3 Below 768px, the button sits at the top right of each row block (10px from the top and right; the block gets 60px right padding so text does not run under it), as on the Style Guide. It has no label line and no divider.
2.4 The column header is a `th` with the visually hidden text "Edit". On phones the cell's label is not shown (`td.row-edit::before { content: none }`, from the Style Guide).
2.5 On People for administrators, the select box, the name and the edit button do not overlap at 390px. A long name wraps before it reaches the button.
2.6 768px and wider: the pencil button is a narrow last column, administrators only (decided 2026-11-12, Dillon: show on every width). Its header is the visually hidden "Edit" from 2.4.
2.7 The phone breakpoint stays at 767px, as shipped in 0.17.0 (P-09 asked 640px or 767px; the code already uses 767px).

Smaller option: People only, the page P-09 names first.

### 3. Shared row list (CRD-09)

Where:
- CSS: app/globals.css lines 2083 to 2096 (`.profile-list`, `.profile-row`, `.profile-row-body`) and lines 2348 to 2366 (`.role-rows`).
- Markup: app/(portal)/profiles/page.tsx (2 lists: photos waiting, everyone), app/(portal)/page.tsx (Home, "Your roles").

3.1 New `.row-list` rule, copied from the Style Guide: no bullets, no indent; each `li` is a flex row, items centered, 12px gap, 12px top and bottom padding, 8px side padding, and a 1px rule divider below it.
3.2 Profiles' two lists use `.row-list`. The `.profile-list` and `.profile-row` rules are removed, so there is one rule, not two. `.profile-row-body`, `.profile-name` and `.avatar` stay.
3.3 Avatars in row lists are circles, as on the Style Guide page (decided 2026-11-12, Dillon). This changes the approved Profiles look; docs/ui-ux-principles.md Part 6 ("profile photos are square") is updated to match, and the change is listed at Checkpoint 3.
3.4 Home's "Your roles" list uses `.row-list` in place of `.role-rows`. Its rows still wrap on a narrow window and its last row has no divider. The muted role text stays.
3.5 Rows get the Style Guide's panel tint on mouse hover (decided 2026-11-12, Dillon). Part 6 rule 3 (a band suggests the whole row is one link) gets a noted exception for `.row-list`. The tint is mouse hover only and does not change any link or button inside the row.
3.6 Any difference from today is listed at Checkpoint 3: circle avatars, the hover tint, 8px side padding, a 12px gap in place of 16px on Profiles, and no top border on the list.

Smaller option: Profiles only (rename its classes); Home stays as it is.

### 4. Linked card (CRD-03)

Where: app/(portal)/help/page.tsx (7 guide cards), app/globals.css (`.guide-list`, line 2053, and the shared card hover rule, about line 2727).

4.1 New `.card-link` rule: the card is one `<a class="card card-link">`. It has no underline on its text; the title shows the deep teal underline; a "go" arrow (Lucide `ArrowRight`, 18px, deep teal) sits under the text and moves 4px right on hover. Copied from the Style Guide.
4.2 Hover uses the one hover for every clickable card (CRD-08, Dillon 2026-11-11): lifts 2px with a soft shadow; fill, border and edge stay the same. `.card-link` joins the existing rule beside `.photo` and `.doc-link`. Mouse hover only; no movement with reduced motion. The border stays (decided 2026-11-12, Dillon); the Style Guide page's navy-border example gets a text edit, approved at Checkpoint 3.
4.3 On Help, each guide card becomes a linked card: one link for the whole card, holding the title (still an `h2`), "For …" and the last-revised line. Clicking anywhere on the card opens the guide.
4.4 Keyboard: one Tab stop per card, with the 2px navy focus ring around the whole card.
4.5 The guide list keeps its grid (cards at least 260px wide, 16px apart) and the same order.

Smaller option: make the Help guides a CRD-09 row list instead (Part 6 prefers rows for lists) and leave `.card-link` unbuilt until a page needs it.

### 5. Skeletons on People and Person (LDG-04)

Where:
- New files: app/(portal)/people/loading.tsx and app/(portal)/people/[id]/loading.tsx. Two files are needed: without its own file, Person would show the People skeleton, which does not match its layout (F1).
- CSS: app/globals.css (new `.skeleton` rule and its animation).
- The pages themselves (app/(portal)/people/page.tsx, app/(portal)/people/[id]/page.tsx) and their lookups are not changed.

5.1 `.skeleton`, copied from the Style Guide: a block with 8px corners, a mist to panel to mist sheen that moves across it every 1.4s.
5.2 With reduced motion on, the skeleton does not move. It shows as a still mist shape (its animation is turned off, not just shortened).
5.3 People while loading:
- Real text: the breadcrumb and the "People" heading.
- Shapes: the filter fields, in the same grid as the real filters (FLD-10), and a table area (`.table-wrap`) holding 6 row shapes, each a name line and a shorter second line.
- Below 768px the row shapes look like the phone row blocks.
5.4 Person while loading:
- Real text: the breadcrumb link to People.
- Shapes: the person's name (at heading size), then the Details section (heading and four lines) and one more section shape.
- Sections that depend on the person (contact details, portal access, onboarding) are not guessed.
5.5 The menu, the top bar and the gradient band stay on screen; only the page area shows the skeleton.
5.6 Screen readers: the loading area has `aria-busy="true"` and one `role="status"` line, visually hidden: "Loading people" or "Loading this person's record". Every shape is `aria-hidden="true"`.
5.7 Honest timing (loading-feedback F1, F6): the skeleton shows only while the server is preparing the page. There is no minimum time and no added delay. A fast load may never show it.
5.8 When the page arrives, it replaces the skeleton with no jump in the heading's position (the heading is real text in both).

Smaller option: People only (one file). Person would then show a blank page area while it loads, as it does today.

## Out of scope

- A row edit action where none exists today (Reporting items, Imports, Check-ins, Review, Onboarding, Contacts).
- Hiding row actions until hover (the Style Guide's `.row-actions` behavior). It is not part of any ID in this batch.
- Marking the current month in the Check-ins table (left over from design fixes 2, C.1). It needs a current-month flag in the data.
- Skeletons on other pages, and F2 to F5 of issue #1.
- BTN-11 filter chips (batch 4) and the chart work (batch 3).

## Decisions (Dillon, 2026-11-12, asked one at a time)

1. TBL-06 on desktop: shown as a narrow last column on every width (2.6).
2. TBL-06 tables: People, Metrics and Roles (2.1).
3. CRD-09 avatar: circles; Part 6 updated (3.3).
4. CRD-09 hover: panel tint; Part 6 exception noted (3.5).
5. CRD-03 on Help: linked cards (4.3).
6. CRD-03 hover border: stays (4.2).
7. LDG-04 timing: Dillon checks People and a person on dev with Chrome set to "Slow 4G", before and after. The build session gives him the steps.
8. Style Guide page edits: Claude lists the exact edits (known: the CRD-03 hover border) and Dillon's Checkpoint 3 approval covers them. This task does not change the page before then.

New since the draft (0.24.0, 2026-11-15): the Meetings list (app/(portal)/meetings/page.tsx) also opens a page with an edit form (`saveMeeting`), for people who manage meetings (`access.manages`), not only administrators. Decided 2026-11-15 (Dillon): not in this batch; backlogged as issue #44.

## What could go wrong

- The edit button shows for someone who cannot edit. Guarded by rendering it on the server from each page's existing check, and by the record page's own server checks; checked as a non-administrator.
- On a phone, the pencil covers the select box or a long name on People. Guarded by the 60px right padding and checked by bounding boxes at 390px.
- The circle avatars or hover tint on Profiles surprise people who knew the old look. Listed at Checkpoint 3 with before and after screenshots.
- The hover tint on row lists makes people think the whole row is one link (the reason for Part 6 rule 3). Only the name link and buttons act; the exception is written in Part 6.
- The skeleton flickers for people with reduced motion. Guarded by turning its animation off, not just shortening it.
- The skeleton hides a slow page instead of fixing it. It does not change any lookup; issue #1 F2 to F5 stay open.
- A linked card on Help nests a link inside a link, or loses the heading for screen readers. One `<a>` per card with the `h2` inside it, checked with the accessibility tree.

## How it will be checked, and as which roles

- typecheck, the app and database tests (`npm test`) and the build pass. No new tests: no item adds a branch, parser, data or permission logic. The edit button's administrator check reuses each page's existing `isAdmin`.
- Measured with Playwright (Chromium is preinstalled) on test pages that load the real app/tokens.css and app/globals.css and copy the markup each page renders, with sample names only. Nobody can sign in from a session, so the signed-in pages are not opened. Widths: 390px and 1400px.
  - BTN-10: 44 by 44px; 1px #D6DDE7 border; icon 20px and hidden from the accessibility tree; accessible name "Edit" plus the name; mist on hover.
  - TBL-06: at 390px, the button's right edge is 10px from the row block's right edge and its top 10px from the top; it does not overlap the select box or the name on People (bounding boxes); no label line shows for its cell. At 1400px, it is a narrow last column (2.6).
  - CRD-09: row padding, gap and divider match 3.1; Profiles avatar keeps its corners; the list has no bullets; no hover band.
  - CRD-03: the whole card is one link (one Tab stop); hover lifts 2px with the shadow and the border color does not change; no movement with reduced motion (emulated).
  - LDG-04: `.skeleton` animates normally and has no animation with reduced motion (emulated); shapes are hidden from the accessibility tree; the status line reads "Loading people"; the heading sits at the same position in the skeleton and in a copy of the loaded People page (within 1px).
- Dillon's browser check on dev after the push, as administrator: People on a phone-width window (edit buttons), Profiles, Home, Help, and People and a person on "Slow 4G" (decision 7). A sample sign-in as a non-administrator is needed once, to confirm the edit buttons are not shown to them.

## After shipping

- [x] Release row: 0.25.0 in docs/progress.md.
- [ ] Help guides: offered at Checkpoint 3; Dillon: not now (2026-11-15). administrators.md does not mention the edit button.
- [x] Progress page: republished (version 8).
- [x] Issue #1: F1 ticked with commit 3cd84a6.
- [x] Style Guide page: CRD-03 hover border line removed (version 25).

## Docs to update with the change

docs/design-system.md (BTN-10, TBL-06, CRD-09, CRD-03 and LDG-04 marked built; TBL-06 noted as the `.table-wrap` phone rule plus `td.row-edit`), docs/style-guide-audit.md (the five rows), docs/loading-feedback.md (F1 status), issue #1 (tick F1 when shipped, with the commit), docs/decision-log.md, docs/session-handoff.md and the release notes, by the build session. Help guides: offer updates at Checkpoint 3. The administrators guide may describe opening a person from the People list; the edit button is a second way in.
