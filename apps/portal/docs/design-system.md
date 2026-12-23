# CASWJ Portal design system

Status: v1.0. Every element style in this file was approved by Dillon on 2026-11-11 (before that, the Approved rows were approved on the dates in their Source column). This file is the code-side index of the design system. The visual reference is the Portal Style Guide page, a live mockup of every element in the portal's own layout with hover, motion and a style editor that saves its changes: https://claude.ai/artifact/B2xsv5F7bkUVCdkUymi8C9 (private; share it from the page's Share menu). An earlier Design System page holds the same IDs in reference form: https://claude.ai/artifact/Q3FPba8pEodCPg15fzfjFH. It holds live previews of every element, editable tokens, guidelines per component, the page-by-page breakdown, the 2026 accessibility review, and open issues.

The values come from app/tokens.css and app/globals.css at commit 0fbbfb2. docs/brand.md, docs/ui-ux-principles.md, docs/loading-feedback.md and docs/chart-styles-proposal.html stay the sources of their rules. This file does not replace them; it gives every element style an ID so a style can be named exactly.

## How to use the IDs

- Every element style has an ID: BTN buttons, LNK links, FLD fields, MSG messages, BDG status labels, TBL tables, CRD cards and surfaces, NAV navigation, CHT charts, LST lists, ICN icons, LOG logo, LDG loading. Colors and type styles have COL and TYP IDs, listed in the token notes (docs/design-system-tokens.json).
- To apply a style, name the ID: "make the Export button on Budgets BTN-02". The ID maps to exactly one class in the table below.
- To compare styles, open the component on the Design System page: every variant of an element is shown side by side with its ID.
- To change a style, open Edit styles on the Style Guide page, adjust, and Save (or Copy change list), then ask Claude to "apply design changes". Claude reads the saved changes and compares them with docs/design-system-tokens.json (the snapshot of what is in the code), changes app/tokens.css and app/globals.css on the working branch, updates the snapshot, and follows the three approval checkpoints. Edits on the page never change the portal by themselves.
- New styles are added here with a new ID (the next number in the family) and the status Proposed until Dillon approves them.

Status words: Approved; built Style batch 3; built Style batch 3; built Style batch 3; built Style batch 3 means Dillon approved the style. A style approved on 2026-11-11 may not be in the portal's code yet; each goes in through a task with its own acceptance criteria. Proposed and Recommended are used for new styles until Dillon reviews them.

## Element index


### Buttons

| ID | Variant | Class in code | Status | Use | Source |
| --- | --- | --- | --- | --- | --- |
| BTN-01 | Primary | `.btn .btn-primary` | Approved | The one main action on a screen. Navy, white text, 3px gold bottom edge. | Dillon 2026-11-04 (CASWJ Mailchimp buttons) |
| BTN-02 | Outline (secondary) | `.btn .btn-secondary` | Approved | Supporting and lower-priority actions. White, 2px navy border. | Dillon 2026-11-04 |
| BTN-03 | Gold (on navy) | `.btn .btn-gold` | Approved | Actions on navy backgrounds, such as Sign out in the sidebar. Navy text, never white. | Dillon 2026-11-04 |
| BTN-04 | Small | `.btn .btn-small (with -primary or -secondary)` | Approved | Row actions and dense toolbars. 12px side padding, 14px text, still 44px tall. | Dillon 2026-11-05 (Task 5b) |
| BTN-05 | Link button | `.link-button` | Approved | An action that reads as a link, inside text or comment threads. | Approved report design, 2026-11-10 |
| BTN-06 | Approve pill | `.approve, .approve.done, .approve[aria-disabled]` | Approved | A chair's approval of a report section. Icon only until hover or focus reveals the words. | Approved report design rev 7, 2026-11-10 |
| BTN-07 | Menu button (phone) | `.menu-button` | Approved | Opens the main menu on phones. Mist background when open. | Dillon 2026-11-04 |
| BTN-08 | Collapse edge button | `.collapse-button .edge-circle` | Approved; built 2026-11-12 (style batch 1) | Collapses or expands the desktop sidebar. 36px circle in a 48px target (enlarged and approved 2026-11-11; was 30px in 44px), growing slightly on hover. | Dillon 2026-11-10 |
| BTN-09 | Large call to action | `.btn .btn-cta` | Approved 2026-11-11 | A single large action on a landing or public page. 52px tall, 12px corners. | Built (Style batch 2, 0.25.0): app/globals.css; used by TBL-06 |
| BTN-10 | Icon button | `.icon-btn` | Approved 2026-11-11 | An icon-only action with an accessible name. 44 by 44px, 1px rule border. | Defined in docs/brand.md; not in the code |
| BTN-11 | Filter chip | `.chip[aria-pressed]` | Approved 2026-11-11 | Quick filters. Selected chips are navy with white text. | Defined in docs/brand.md; in code 0.30.0 (Step 10): Metrics Status and Feedback Sent to, Kind and GitHub issue (components/ChipGroup.tsx). Finance form chips, one pressed at a time, with the picked Google Form in a full-width 900px frame below and an "Open in a new tab" link (components/FinanceForms.tsx): in Financial compliance from 0.33.0 (Step 13), moved to the Finance forms page with icons in 0.35.0 (Step 15, see BTN-11 with icon) |
| BTN-11 with icon | Filter chip with an icon | `.chip.chip-icon` with `.ci-dot` | Approved 2026-11-18 (Dillon, after his look at 0.35.1; option 2 of 3) | BTN-11 with an ICN-01 Lucide icon (18px) in a 28px light-teal circle (status-good tint, deep teal icon) before the name; on the pressed chip the circle turns to the chip text color with a navy icon. Administrators pick each finance form icon from 8 (`app.finance_form_icons()`). Spacing (Dillon 2026-11-18, 0.35.1): 8px gap between chips; the circle 8px from the left edge; a name that wraps gets 6px above and below, lines at 1.25, left-aligned. | In code 0.35.0 (Step 15): the Finance forms page (components/FinanceForms.tsx, app/globals.css). Options 1 (icon before the name) and 3 (square corners) dropped |

### Links

| ID | Variant | Class in code | Status | Use | Source |
| --- | --- | --- | --- | --- | --- |
| LNK-01 | Body link | `a` | Approved | Links in running text: deep teal, underlined, navy on hover. | brand.md |
| LNK-02 | Back link on navy | `.back-link` | Approved | Back to wjarts.org at the bottom of the sidebar. White, gold on hover. | Redesign mockups |
| LNK-03 | Skip link | `.skip-link` | Approved | The first focusable element on each page; it appears when focused. | Phase 1 |
| LNK-04 | Breadcrumb | `.breadcrumb` | Approved | Above the page title: Portal / People / name. 14px muted. | Redesign mockups |

### Fields

| ID | Variant | Class in code | Status | Use | Source |
| --- | --- | --- | --- | --- | --- |
| FLD-01 | Text input | `.field input` | Approved | Single-line entry. 44px tall, 1px muted border, 8px corners, 16px text. | Dillon 2026-11-04 |
| FLD-02 | Select | `.field select` | Approved | A choice from a short list. | Dillon 2026-11-04 |
| FLD-03 | Multi-line text | `.field textarea` | Approved | Answers and comments. At least 120px tall, resizes vertically. | Dillon 2026-11-05 (Task 7) |
| FLD-04 | Checkbox | `.check input` | Approved | On or off choices. 22px box in a 44px row, navy accent. | Dillon 2026-11-04 |
| FLD-05 | Sign-in code | `#code / input.code` | Approved; monospace built 2026-11-12 (style batch 1) | The emailed sign-in code. 24px, wide tracking, one-time-code autofill, set in the monospace font (`ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`) with tabular digits so every digit has the same width. | Dillon 2026-11-04; change requested 2026-11-11 |
| FLD-06 | Read-only | `.field input[readonly]` | Approved | A value shown in form layout that cannot be changed. Mist fill. | Dillon 2026-11-04 |
| FLD-07 | Busy | `.field input[aria-busy=true]` | Approved | While a form is being sent: the field dims and locks. | Dillon 2026-11-04 |
| FLD-08 | Field problem line | `.field-problem` | Approved | A problem with one field, shown under it. Pink bar, light pink tint, navy bold text. | Approved pink bar, 2026-11-04 |
| FLD-09 | Group (fieldset) | `fieldset.field` | Approved | Related choices with a legend. | Dillon 2026-11-04 |
| FLD-10 | Filters row | `.filters` | Approved | Filters above a list or table; wraps on narrow screens. | Dillon 2026-11-04 |
| FLD-11 | Save-state line | `.save-state` | Approved 2026-11-11 | Autosave status under a field, such as 'Saved 2:14 PM'. Autosave never replaces Submit. | Task 2.3, proposed 2026-11-06 |
| FLD-12 | Form grid | `.form-grid, .form-actions` | Approved | Two or more columns of fields that stack on phones; actions in a row. | Dillon 2026-11-04 |
| FLD-13 | Dropdown list | `select` (appearance: base-select) | Approved 2026-11-11 | The open list of every dropdown: brand chevron, white list with 44px rows, mist hover, bold chosen item with a deep-teal check, short fade. Browsers without customizable selects show their own list; the closed field keeps the approved look. | Requested 2026-11-11; in code 0.30.0 (Step 10): every `.field`, `.inline-form` and `.mapping` select, inside `@supports (appearance: base-select)` |
| FLD-14 | Sign-in code, one box per digit | `.otp` (one real input under six drawn boxes) | Approved 2026-11-11 | Six evenly spaced boxes, monospace digits that pop in, a blinking caret in the next box. Click any box to select that digit; typing replaces it and moves on. Arrow keys, Home and End move between digits; Backspace clears the selected digit and steps back. Ctrl+A (Cmd+A) or a double-click selects all, then Backspace clears; a Clear code link does the same. Paste fills all six. It is one real field underneath, so autofill and screen readers work. An early Sign in shakes the boxes and shows a problem line. | Requested 2026-11-11; in code 0.30.0 (Step 10) on sign-in (components/CodeInput.tsx) |
| FLD-15 | Rich text answer | `.rte` (toolbar + editable area) | Approved 2026-11-11 | FLD-03 with a formatting toolbar: bold, italic, underline, bulleted and numbered lists, decrease and increase indent, link (typed into an inline row, not a pop-up), clear formatting. 44px toolbar buttons, arrow keys move along the toolbar, pressed buttons show navy. Pasted formatting keeps only the allowed parts (decided 2026-11-17, Dillon). Up to three list levels (bullets: disc, circle, square; numbers: 1, a, i). In a list, Tab and Shift+Tab change the level; outside a list, Tab moves focus on as usual, so keyboard users are never trapped. Paragraph indents use 28px steps, three at most. Shift+Tab on a top-level bullet turns it back into a paragraph. Backspace at the start of a bullet or number removes the marker and ends the list there: the text becomes a paragraph in the same place, keeping its indent, and the items after it stay a list. An empty new bullet plus Backspace leaves the list for a blank paragraph. Word count and autosave line below. Stored as a checked document: the server action and the database keep only the allowed parts. | Requested 2026-11-11; in code 0.31.0 (Step 12): every written check-in and annual report answer (components/RichTextEditor.tsx, Tiptap). Proposed in 0.33.0 (Step 13, #55): an empty answer shows "Type or paste your answer" in the muted text color, hidden from screen readers (the question label stays the name); also on the Organization profile |

### Messages

| ID | Variant | Class in code | Status | Use | Source |
| --- | --- | --- | --- | --- | --- |
| MSG-01 | Information | `.message` | Approved | Neutral information after an action. Navy left bar. | Dillon 2026-11-04 |
| MSG-02 | Problem | `.message .message-problem` | Approved | Something went wrong. Pink bar, light pink tint, navy bold text. | Dillon 2026-11-04 |
| MSG-03 | Notice | `.notice` | Approved | Standing information on a page, such as sample-data notices. A white card. | Phase 1 |
| MSG-04 | Confirmation panel | `.confirm` | Approved | A page that confirms an action (access removed, report submitted). | Dillon 2026-11-04 |
| MSG-05 | Draft flag | `.draft-flag` | Approved | 'Draft, not certified' on summaries. | Dillon 2026-11-07 |
| MSG-06 | Problem with icon | `.message .message-problem .message-icon` | Approved 2026-11-11; built 2026-11-12 (style batch 1, `ProblemMessage` in components/Notice.tsx) | MSG-02 plus a navy alert icon, so the meaning does not rest on the pink bar (2.9:1). | 2026 review P-04 |

### Status

| ID | Variant | Class in code | Status | Use | Source |
| --- | --- | --- | --- | --- | --- |
| BDG-01 | Good | `.badge .badge-good` | Approved | Done, approved or on track. Dot plus words. | Dillon 2026-11-04 |
| BDG-02 | Warning | `.badge .badge-warn` | Approved | Draft, due soon or partial. | Dillon 2026-11-04 |
| BDG-03 | Problem | `.badge .badge-bad` | Approved | Overdue, rejected or needs attention. | Dillon 2026-11-04 |
| BDG-04 | Neutral | `.badge .badge-muted` | Approved | Not started, inactive or not applicable. | Dillon 2026-11-04 |
| BDG-05 | Attention flag | `.flag` | Approved | A report section that needs attention. Flag icon plus words. | Approved report design, 2026-11-10 |
| BDG-06 | Factor chip | `.factor.wellness / .factor.impact` | Approved | Labels a question's scoring factor. | Approved report design, 2026-11-10 |
| BDG-11 | Menu count | `.nav-count` | Proposed 2026-11-12 | Unresolved feedback beside Feedback in the menu, administrators only: alert icon and number, navy on gold pill, 20px; a numbered dot when the menu is collapsed. | Dillon 2026-11-12 (feedback count task) |
| BDG-07 | Comment tag | `.comment-tag` | Approved | Role tag beside a commenter's name (Staff, Chair). | Approved report design, 2026-11-10 |
| BDG-08 | Count | `.rail-count` | Approved | Open-comment count in the section menu. | Approved report design, 2026-11-10 |
| BDG-09 | Section dots | `.dot.approved / .draft / .attention / .empty` | Approved | Section state in the report menu (lock, dots, exclamation mark, empty), on navy. | Approved report design rev 7 |
| BDG-10 | Status with icon | `.badge .badge-icon` | Approved 2026-11-11; built 2026-11-12 (style batch 1, `Badge`): good CircleCheck, warning Clock, problem CircleAlert, neutral CircleMinus | An icon in place of the dot, so the status shape differs as well as the tint. | 2026 review P-05 (open item L3) |

### Tables

| ID | Variant | Class in code | Status | Use | Source |
| --- | --- | --- | --- | --- | --- |
| TBL-01 | Standard table | `.table-wrap > .table` | Approved; frozen first column approved 2026-11-11 | Lists of records. White card, uppercase muted headings over a 2px navy rule, 48px rows, hairlines, row hover with a teal bar. | Dillon 2026-11-04 (Finance mockup) Proposed change: the first column is frozen when the table scrolls sideways (sticky, opaque, its own header cell and navy rule); other columns stop at its edge and a soft shadow shows while columns are tucked under it. |
| TBL-02 | Table in a section | `.section .table-wrap` | Approved | A table inside a section card: no second border. | Dillon 2026-11-04 |
| TBL-03 | Number column | `.table .num` | Approved | Right-aligned tabular digits; the tabular digits come from `.table`. | T1, 2026-11-04 |
| TBL-04 | Missing value | `.cell-missing` | Approved | A dash in muted text, never a blank. | T5, 2026-11-04 |
| TBL-05 | Sub-line | `.cell-sub` | Approved | A second line in a cell, such as an email under a name. | Dillon 2026-11-04 |
| TBL-06 | Phone stacked rows | `.table-wrap` (phone rule) + `td.row-edit` | Approved 2026-11-11; built 0.25.0 | Below 768px each row becomes a block with its labels (the `.table-wrap` rule, 0.17.0, no `.table-stack` class). On People, Metrics and Roles, administrators get an edit icon button (BTN-10, pencil) in `td.row-edit`: top right of each block on phones, a narrow last column from 768px (Dillon 2026-11-12). | R1 (ui-ux-principles), 2026 review P-09; Style batch 2 |

### Surfaces

| ID | Variant | Class in code | Status | Use | Source |
| --- | --- | --- | --- | --- | --- |
| CRD-01 | Card | `.card` | Approved | One thing people pick from. Use sparingly (Part 6). | Redesign mockups |
| CRD-02 | Section | `.section` | Approved | A white surface holding a page section or form. | Redesign mockups |
| CRD-03 | Linked card | `.card .card-link` | Approved 2026-11-11 | Where a card remains, the whole card opens its one thing. Hover: lifts 2px with a soft shadow; fill, border and edge stay the same (one hover for every clickable card, from CRD-08, Dillon 2026-11-11). Built 0.25.0: Help guide cards, with a deep teal underlined title and a "go" arrow. | Part 6 rule 3 (Dillon 2026-11-11); Style batch 2 |
| CRD-04 | Fact chip | `.fact` | Approved | A small figure beside a question, such as last year's count. | Approved report design, 2026-11-10 |
| CRD-05 | Report cover | `.cover` | Approved | Top of the annual report and check-in: gradient art, white wordmark, due dates, progress. Since 0.36.0 (Step 16) the annual report's date row also shows the days left to the deadline while the report is open and not submitted, in `--caswj-gold` (`.days-left.soon`) for the last 7 days. | Approved report design, 2026-11-10 |
| CRD-06 | Score card | `.score.wellness / .impact / .overall` | Approved | Board scores on navy. Overall leads, wide, in gold. The '/10' sits clear of the score: 6px gap on the small cards, 12px and 30px text on the overall card (2026-11-11, built in 0.19.1). | Approved report design rev 7 |
| CRD-07 | Thank-you panel | `.thanks` | Approved | Shown after a report is submitted. | Approved report design, 2026-11-10 |
| CRD-08 | Photo card | `.photo` | Approved; simplified version approved 2026-11-11; built in 0.19.1 | An uploaded photo with credit. Every photo keeps the same 1px border, and a missing photographer shows as a BDG-03 'Needs credit' label in the caption instead of a pink edge. Hover: lifts 2px with a soft shadow; fill, border and edge stay the same (one hover for every clickable card, from CRD-08, Dillon 2026-11-11). Preview is always 16:9: the photo fills the frame and its edges are trimmed for the preview only; the original file and its dimensions are stored unchanged and shown whole when the photo is opened (Dillon 2026-11-11). The photo shows a normal pointer and a faint expand icon in its corner that brightens on hover (no zoom cursor). The card shows the original size ("Original 1600 × 1200"), read from the image in the browser. Read-only photos (report view) do not lift and keep the normal cursor. | Dillon 2026-11-10; change requested 2026-11-11 |
| CRD-09 | Row list | `.row-list` | Approved; built 0.25.0 | Lists of people, records or tasks: rows with dividers in place of a grid of cards. Mouse hover tints the row (panel); avatars in a row list are circles (Dillon 2026-11-12). Used on Profiles and Home ("Your roles", `.home-roles`). | Dillon 2026-11-11 (Part 6); Style batch 2 |
| CRD-10 | Document link | `.doc-links > .doc-link` | Approved; action word approved 2026-11-11; built in 0.19.1 | A link to an outside document or a portal record: icon, name, where it opens, teal bottom edge. An action word (`.doc-action`) at the right so it reads as clickable: 'Open' with an outside-link arrow when it leaves the portal, 'View' with an arrow when it stays in it. Hover: lifts 2px with a soft shadow; fill, border and edge stay the same (one hover for every clickable card, from CRD-08, Dillon 2026-11-11). | Approved annual report design rev 5, 2026-11-10; change requested 2026-11-11 |

### Spacing

The eight approved spacing tokens are in app/tokens.css since 0.37.0 (Step 17): `--space-4`, `--space-8`, `--space-12`, `--space-16`, `--space-24`, `--space-32`, `--space-40`, `--space-48`, the same in light and dark. Only SPC-01 uses them so far; other spacing moves onto them later, section by section, through reviewed tasks (docs/ui-ux-principles.md, Part 7).

| ID | Variant | Class in code | Status | Use | Source |
| --- | --- | --- | --- | --- | --- |
| SPC-01 | Space between stacked boxes | One rule at the end of app/globals.css: `margin-top: var(--space-24)` on a box right after another box | Proposed; built in 0.37.0 | 24px between stacked boxes in normal page flow. Covers `.card` (CRD-01, CRD-03), `.section` (CRD-02), `.notice` (MSG-03), `.message` (MSG-01, MSG-02, MSG-06), `.confirm` (MSG-04), `.draft-flag` (MSG-05), `.cover` (CRD-05), `.thanks` (CRD-07) and `.table-wrap`. Grids and rows with their own gap are left out (`.cards`, `.score-group`), and boxes inside a card, section or form keep their own spacing (flat, Part 6). A new box class gets the gap only once it is added to this list and to the rule. | Dillon 2026-11-18 (space-24, issue #54) |

### Navigation

| ID | Variant | Class in code | Status | Use | Source |
| --- | --- | --- | --- | --- | --- |
| NAV-01 | Sidebar (open) | `.sidebar` | Approved | Desktop main menu: wordmark, links, signed-in block. | Dillon 2026-11-04 |
| NAV-02 | Sidebar link | `.nav-link, [aria-current=page]` | Approved | Links in the menu. Current page: 12% white overlay, bold. | Dillon 2026-11-04 |
| NAV-03 | Collapsed strip | `.sidebar[data-collapsed=true], .nav-tip` | Approved | 72px strip: flame badge and icons; names show on hover or focus. | Dillon 2026-11-10 |
| NAV-04 | Phone top bar | `.sidebar on phones + .menu-button` | Approved; changed 2026-11-12 | Below 768px: one-row navy bar (wordmark, Menu). The menu opens as a 320px navy panel from the left below the bar (full width at 560px and under, Style batch 5), with the page dimmed (`.menu-scrim`); the button reads Close; Escape closes. 768 to 1023px starts with the sidebar collapsed. | Dillon 2026-11-04; changed 2026-11-12 (design fixes 2) |
| NAV-05 | Section menu (rail) | `.rail` | Approved | The report's section menu: dots when closed, names on hover or focus; the page fades behind it. Closed, each dot sits on the strip's center line: 8px strip padding plus 4px row padding (was 6px, 2px off center; fixed 2026-11-11, built in 0.19.1). | Dillon 2026-11-10 |
| NAV-06 | Gradient band | `.gradient-band` | Approved | 6px band on top of signed-in pages; above the footer on public pages. | brand.md |
| NAV-07 | Footer | `.footer-inner` | Approved | Privacy, Terms and the CASWJ address. | brand.md |
| NAV-08 | Menu group (folding) | `.nav-group-button`, `.nav-group-list`, `.nav-sub`, `.nav-fly` | Approved 2026-11-18 (Dillon, after his look at 0.35.1; option C of 3) | A menu entry that folds open to show its links, indented below it; a chevron turns when open. Always starts closed on every page; marked current while closed on one of its pages. In the collapsed strip its icon opens a small navy list beside the strip (Escape, the icon again, clicking elsewhere, tabbing out, scrolling or resizing close it; Escape returns focus). The phone menu folds like the open menu. | In code 0.35.0 (Step 15): Finance (Budgets, Finance forms) in components/Sidebar.tsx with groups as data in lib/nav.ts; app/globals.css. Options A (heading and lines) and B (heading only) dropped. Other groups: parked in docs/now.md |

### Charts

| ID | Variant | Class in code | Status | Use | Source |
| --- | --- | --- | --- | --- | --- |
| CHT-01 | Line with dots | `.chart-line` + a dot on every point | Approved; built Style batch 3 | Change over time, one or two series. Every point has a dot; a second series is dashed with square dots (CHT-07 merged in, 2026-11-11). On phones (767px and below) the points are drawn about 10px on screen (Step 8, #47). | Chart styles 2026-11-04; dots kept at Dillon's request 2026-11-11 |
| CHT-02 | Change rows | `.change-rows` | Approved; built Style batch 3 | Change from last year. Pink below, gray no change, teal above, with words. | Dillon 2026-11-06 |
| CHT-03 | Goal meter | `.meter-track, .meter-fill, .meter-missing` | Approved; built Style batch 3 | Progress toward a goal. Hatched gray when there is no data. | Dillon 2026-11-06 |
| CHT-04 | Legend | `.legend` | Approved; built Style batch 3 | Series keys above the chart. | Chart styles 2026-11-04 |
| CHT-05 | Tooltip | `.chart-tip` | Approved | Exact values on hover or keyboard focus of a mark. | Chart styles 2026-11-04 |
| CHT-06 | Score bands | `.bands` | Approved | Score ranges: pink 0 to 4, gold 5 to 7, teal 8 to 10. | Approved report design rev 7 |
| CHT-07 | Dashed second series | merged into CHT-01 | Approved 2026-11-11; built Style batch 3 | Now part of CHT-01: series 2 is dashed with square dots. | 2026 review P-06 |
| CHT-08 | Table view | `a TBL-01 table beside every chart` | Approved | Every chart has the same numbers as a table. | Chart styles 2026-11-04 |
| CHT-00 | Metric display picker | `.viz-builder` | Approved 2026-11-12 | What an administrator sees when setting up a metric display: choose the metric, then pick from only the chart types that suit that kind of number (the first is suggested), with a live preview and Show table. | Requested by Dillon 2026-11-11 |
| CHT-09 | Area | `data-viz=area` | Approved 2026-11-12 | One total over time, when the size of the amount matters. | Requested by Dillon 2026-11-11 |
| CHT-10 | Columns | `data-viz=column` | Approved 2026-11-12 | Comparing amounts across months or groups, side by side (also budget against spent). | Requested by Dillon 2026-11-11 |
| CHT-11 | Bars | `data-viz=bar` | Approved 2026-11-12 | Ranking categories, long names; largest first, Other always last. | Requested by Dillon 2026-11-11 |
| CHT-12 | Donut | `data-viz=donut` | Approved 2026-11-12 | Parts of a whole, five parts or fewer; total in the middle; smaller parts join Other. Drawn as real slice shapes with an even 2px gap; sweeps in clockwise; the tooltip opens beside the hovered slice, outside the ring; the slice moves out slightly. | Requested by Dillon 2026-11-11 |
| CHT-13 | Pie | `data-viz=pie` | Approved 2026-11-12 | Parts of a whole with three or four parts. Rebuilt 2026-11-11 as real slice shapes with an even 2px gap (the first version had uneven dark wedges). | Requested by Dillon 2026-11-11 |
| CHT-14 | Waffle | `data-viz=waffle` | Approved 2026-11-12 | A share people can count: 100 squares, one per percent (parts of a whole, or progress to a goal). | Requested by Dillon 2026-11-11 |
| CHT-15 | Big number | `data-viz=number` | Approved 2026-11-12 | One headline figure that counts up, its change from last year in words, and a small trend line. | Requested by Dillon 2026-11-11 |
| CHT-16 | Progress ring | `data-viz=ring` | Approved 2026-11-12 | One goal in a small space, such as a home page tile. | Requested by Dillon 2026-11-11 |
| CHT-17 | Bullet | `data-viz=bullet` | Approved 2026-11-12 | Actual against a budget or target, several rows at once, with an even-pace marker; over budget turns pink and says so. | Requested by Dillon 2026-11-11 |
| CHT-18 | Change columns | `data-viz=divcol` | Approved 2026-11-12 | Ups and downs above and below a zero line; nothing last year shows as New. | Requested by Dillon 2026-11-11 |
| CHT-19 | 100% stacked bars | `data-viz=stack` | Approved 2026-11-12 | How answers split: answered, declined, and unknown (hatched), kept apart. | Requested by Dillon 2026-11-11 |
| CHT-20 | Calendar heat map | `data-viz=heat` | Approved 2026-11-12 | Patterns by day and week, Sunday through Saturday; empty squares mean no rehearsal. | Requested by Dillon 2026-11-11 |
| CAL-01 | Month grid | `.cal` (`.cal-day`, `.cal-event`) | Approved 2026-11-17 (Dillon, Style Guide page version 36) | A month, Sunday to Saturday, with the portal week number first. Each event is text: the organization's short name and the event name, with the BDG-10 status tint and left line; Tentative and Cancelled also say so in words. One day in the tab order; arrow keys move between days, Home and End to the week's ends, Tab into that day's events. Below 768px the Month view shows the list (TBL-06). | Step 14 criteria (app/(portal)/calendar/MonthGrid.tsx, app/globals.css); shown on the Style Guide page under Tables, Calendar |

### Lists

| ID | Variant | Class in code | Status | Use | Source |
| --- | --- | --- | --- | --- | --- |
| LST-01 | Details list | `.details (dl)` | Approved | Label and value pairs on record pages. | Dillon 2026-11-04 |
| LST-02 | History | `.history` | Approved | Who changed what and when. Left rule, newest first. | Dillon 2026-11-04 |
| LST-03 | Comment thread | `.thread, .thread.resolved, .comment.reply` | Approved | Staff and board comments. Gold edge when open, teal when resolved. | Approved report design, 2026-11-10 |
| LST-04 | Question block | `.q, .q.needs` | Approved | One question in the check-in or annual report. Pink edge when it needs attention. | Approved report design, 2026-11-10 |
| LST-05 | Section head | `.section-head` | Approved | Report section title over a 2px navy rule, with its status and factor. | Approved report design, 2026-11-10 |

### Icons

| ID | Variant | Class in code | Status | Use | Source |
| --- | --- | --- | --- | --- | --- |
| ICN-01 | Navigation icon | `.nav-icon (20px)` | Approved | One per page in the sidebar. | Dillon 2026-11-10 (Lucide) |
| ICN-02 | Action icon | `svg in .approve (22px)` | Approved | Inside approve buttons. | Approved report design rev 7 |
| ICN-03 | Inline icon | `svg in .flag, .edge-circle (18px)` | Approved | Flags and the collapse button. | Approved report design |
| ICN-04 | Dot icon | `svg in .dot (14px)` | Approved | Inside section dots. | Approved report design rev 7 |

### Logo

| ID | Variant | Class in code | Status | Use | Source |
| --- | --- | --- | --- | --- | --- |
| LOG-01 | Wordmark, white | `caswj_text_white_transparent.svg` | Approved | On navy: sidebar and report cover. 160px wide. In the menu, the image is shifted left by the file's built-in empty margin (about 6px at 160px wide, 3.75% of its width) so the letters line up with the portal name and menu icons; the file itself is never cropped or edited (2026-11-11, built in 0.19.1 for the open menu and public pages; the phone top bar is unchanged). | Task 10, 2026-11-05 |
| LOG-02 | Wordmark, navy | `caswj_text_blue_transparent.svg` | Approved | On white: public header. | Task 10, 2026-11-05 |
| LOG-03 | Flame badge | `caswj_flame_badge_100.png / _500.png` | Approved | Collapsed sidebar (40px), favicon and Apple touch icon. Never shown with the wordmark. | Task 10, 2026-11-05 |

### Loading

| ID | Variant | Class in code | Status | Use | Source |
| --- | --- | --- | --- | --- | --- |
| LDG-01 | Busy button | `SubmitButton (spinner, pending label, disabled, aria-busy)` | Approved; changed 2026-11-12 | While sending: a spinner and the busy label ('Submitting…'); the button keeps its color and cannot be pressed twice. After a finished submit or approval, the success message shows the drawn check (`.message-done` with `DrawnCheck`, 470ms). Also on the Open, Next, Show, Filter and Search buttons of the choose and filter forms (through `next/form`, busy until the next page arrives) and on Board review Save and exit (Step 9, 0.29.0). | Dillon 2026-11-04; changed by Dillon 2026-11-12 (design fixes 2) |
| LDG-02 | Busy field | `[aria-busy=true]` | Approved | See FLD-07. | Dillon 2026-11-04 |
| LDG-03 | Autosave state | `.save-state` | Approved 2026-11-11 | Saving…, Saved, or a problem line. | Task 2.3, proposed 2026-11-06 |
| LDG-04 | Skeleton | `.skeleton` | Approved 2026-11-11 | Placeholder shapes that match the final layout while data loads. Built 0.25.0 on People and Person (loading.tsx); still with reduced motion. Step 9 (0.29.0): own shapes on Reporting (and each Reporting zone after Open), Event or rehearsal, Annual summary, Annual report, Board review, Board results, Staff review, Budgets, Check-ins, Volunteer hours, Contacts, Imports, Metrics, Board meetings, a board meeting, Feedback; the general skeleton (heading bar, a line, two blocks) on every other signed-in page, each page with its own loading.tsx (components/Skeletons.tsx). | loading-feedback.md F1 (draft); 2026 review P-10; Style batch 2 |

## Recommended changes (2026 review)

Summarized here; full detail, evidence and sources are on the Design System page (section 2026 review). The styles for P-04 (MSG-06), P-05 (BDG-10), P-06 (CHT-07), P-09 (TBL-06) and P-10 (LDG-04) were approved 2026-11-11. The others are not styles and still need a decision. None are built yet.

| ID | Recommendation | Why |
| --- | --- | --- |
| P-01 | Keep focused elements clear of sticky bars (scroll-padding) and test on a phone | WCAG 2.2 2.4.11 Focus Not Obscured (AA); the phone top bar, section menu, View-as banner and comment tool are fixed |
| P-02 | One focus ring everywhere | Done 2026-11-17 (Style batch 5, Dillon 2026-11-16): one 2px ring with a 2px gap through `--caswj-focus`: navy in light, near-white in dark, white on navy surfaces in both. The 3px deep-teal rings are gone |
| P-03 | Windows high-contrast (forced-colors) rules | Status dots, meter fills and the current-page highlight disappear in Contrast themes |
| P-04 | Icon and hidden 'Problem:' prefix on problem messages (MSG-06) | The pink bar is 2.9:1 on white, under the 3:1 for marks |
| P-05 | Status labels with an icon per state (BDG-10) | Open item L3; the four labels differ only in tint today |
| P-06 | Second chart series dashed with square marks, lines labelled at their ends (CHT-07) | Teal and gold series are almost the same lightness (3.9:1 and 3.7:1) |
| P-07 | Fluid page title (clamp) and balanced heading line breaks | The title jumps from 40px to 26px at 767px |
| P-08 | Container queries for sections, tables and charts | Collapsing the sidebar changes the content width without a media query firing |
| P-09 | Phone tables as labelled rows (TBL-06) for People, Contacts and Review | R1 is still open; decide 640px or 767px |
| P-10 | Skeletons for real waits (LDG-04) | docs/loading-feedback.md F1; no loading states exist yet |
| P-11 | Error summary on Submit for long forms | Problems are only beside each field today (not verified for the annual report) |

Already met and kept as rules: target size (44px), accessible authentication (one-time-code), dragging alternatives, consistent help, reduced motion.

## Open issues found while consolidating

- O-1: closed 2026-11-17 (Style batch 5): `--caswj-radius-nav` 10px for sidebar links, `--caswj-radius-button` 6px for BTN-01.
- O-2: closed 2026-11-17 with P-02 (one focus ring).
- O-3: closed 2026-11-17 (Style batch 5, Dillon 2026-11-16): two widths only, 767px (with its 768px partner) and 560px. 760 moved to 767; 640, 600, 520, 480, 400 and 399 moved to 560.
- O-4: docs/brand.md 'Not yet defined' still lists states approved on 2026-11-04.
- O-5: the CSS comment for the Task 2.8 draft flag and print layout still says Proposed; approved 2026-11-07.
- O-6: Task 2.3 report entry and Task 2.4 event styles are still marked Proposed (2026-11-06).
- O-7 to O-14: see the Design System page (font licenses, favicon sizes, status-label direction, Home cards, dark theme, phone-table breakpoint, logo asset sizes).

## Dark theme (THM-01, approved by Dillon 2026-11-12)

Approved by Dillon 2026-11-12; built in Style batch 5 (Step 11, 2026-11-17). Shown on the Portal Style Guide page with the Theme chips. Each person chooses Match my device (the default), Light, or Dark in the Appearance group on their own profile (My profile in the menu); the choice is saved to their account (public.person_preferences) so it follows them to every device they sign in on. A `caswj-theme` cookie lets the server draw the first frame in the chosen theme. Sign-in and other public pages follow the device; printing is always light. Tokens: app/tokens.css.

| Role (light token) | Light | Dark | Dark contrast |
| --- | --- | --- | --- |
| Text (`caswj-navy`) | #001836 | #eef2f7 | 11.3:1 on cards, 17.4:1 on page |
| Surface: cards, sections, fields (`caswj-paper`) | #ffffff | #1a3358 | text 11.3:1 |
| Page background (`caswj-panel`) | #f4f6f9 | #000d1e (main canvas) | text 17.4:1 |
| Header (`caswj-header`) | #ffffff | #163056 | text 11.7:1 |
| Footer (`caswj-footer`) | #ffffff | #122844 | text 13.2:1 |
| Shaded areas, hovers (`caswj-mist`) | #edf1f6 | #243e66 | text 9.6:1 |
| Dividers and borders (`caswj-rule`) | #d6dde7 | #8b97a8 | 3:1 or more on every dark surface |
| Secondary text (`caswj-muted`) | #4a5a70 | #a3b3c6 | 5.0:1 or more on every dark surface |
| Supporting text (`caswj-ink-soft`) | #2b3b52 | #c8d3e0 | 11.7:1 |
| Links (`caswj-teal-deep`) | #0e6e73 | #62d2c3 | 9.7:1 |
| Problem tint | #fff0f6 | #3a1730 | text 13.9:1 |
| Status fills: good, warning, problem | #e2f4f1, #faf0d9, #fbecef | #10362f, #3b2f12, #3f1626 | text 11.7:1 or more |
| Chart series 1 to 6 (Brand, Style batch 3) | teal #4ebfae, gold #d4ac59, pink #ff5e9f, navy #001836, light blue #8ab8f5, orange #ff9a4d | teal, gold, pink, light blue #8ab8f5, lime #c6e05a, orange #ff9a4d; tracks navy-blue #102a4c | numbers also given as text |

Rules in dark:
- Dark layout backgrounds are stepped so the sidebar, header, main canvas, footer, cards, and hover fills stay distinct. The main canvas stays the darkest (#000d1e).
- Text on every dark surface is 4.5:1 or more (WCAG 1.4.3). Region borders use `--caswj-rule` at 3:1 or more against the surfaces they separate (WCAG 1.4.11).
- Navy stays the brand: the sidebar, report cover, score cards and on-navy areas use `#202848` with white text, outlined by the 3:1 border.
- Primary buttons (BTN-01) turn gold with navy text, the brand's own button for navy backgrounds (BTN-03), because a navy button disappears on navy.
- Selected states (pressed filter chips, approved sections, pressed rich-text buttons) invert to near-white with navy text.
- Gold, pink and teal accents keep their brand values; dark backgrounds allow them as text, as on navy.
- Borders do the work shadows do in light; shadows are deeper but used the same few places.
- The navy wordmark (LOG-02) is only for white backgrounds; dark pages use the white wordmark (LOG-01).
- New role tokens behind this: `fill-brand`/`on-brand` (navy surfaces and their text), `fill-strong`/`on-strong` (selected states), `on-accent` (navy text on gold, pink or teal).


## Chart library rules (merged 2026-11-11)

The separate chart styles document (docs/chart-styles-proposal.html, approved 2026-11-04) and the Charts section are now one library on the Portal Style Guide page. Its palette and rules carry over unchanged, with two additions: every line point has a dot, and pie and donut charts show five parts or fewer (smaller parts join Other).

Which chart types each kind of number can use (the first is suggested):

| Kind of number | Example | Chart types offered |
| --- | --- | --- |
| Over time | Attendance by month | Line with dots, Area, Columns, Big number, Table |
| Parts of a whole | Audience by city | Donut, Pie, Bars, Waffle, Table |
| Progress to a goal | Season tickets sold | Goal meter, Progress ring, Bullet, Big number, Waffle, Table |
| Actual against budget | Budget and spending | Bullet, Columns, Table |
| Change from last year | Attendance by program | Change rows, Change columns, Table |
| By day and week | Rehearsal attendance | Calendar heat map, Line with dots, Table |
| How answers split | Demographic answers | 100% stacked bars, Table |

Every chart: colors from the theme tokens (light and dark), tooltips on hover and keyboard focus, a table of the same numbers, a short entrance animation that is skipped when motion is off.

- **Labels never collide.** Category names wrap to two lines inside their space; if a word still cannot fit, the labels tilt and show the full name (long names end with … and the tooltip shows all of it). Line and area charts skip every other month label when months are packed tight, counting back from the last. A single-series line has no end label, since its title names it.
- **Tooltips sit beside, never on top.** Pie and donut tooltips open beside the slice, outside the chart; with no room beside it, they open just above or below the chart.
- **Real-size text.** Charts are drawn at their on-screen width, so chart text keeps its true size in every view: axis labels 13px, row labels and values 14px, center totals 28px, tooltips 14px. They redraw when the window size changes.
- **Chart colors: Brand (approved by Dillon 2026-11-12 as the portal default, light and dark).** Brand teal #4ebfae, the same teal as the Wellness score and the top score band (CHT-06), is the main chart color in both themes: goal meter, progress ring, bullet, main bars, lines, first slice. No deep teal (#0e6e73) in charts (Dillon 2026-11-12). Series in order, light: teal, gold #d4ac59, pink #ff5e9f, navy #001836, light blue #8ab8f5, orange #ff9a4d; dark: teal, gold, pink, light blue, lime #c6e05a, orange. Tracks and low heat-map shades are teal tints in light and navy-blue in dark (no dark green). Below a baseline is pink, above is teal. On white the teal is about 2:1, so every chart gives its numbers as text too (legend, tooltip, table). The 2026-11-04 palette is kept only as a reference (Accessible) on the Style Guide.
