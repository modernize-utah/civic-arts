# Style guide audit (Design fixes 2, Part D)

Draft, 2026-11-12. Read-only comparison of every ID in docs/design-system.md with the code on branch claude/progress-audit-2026-11-12 (main 1f42a4e, release 0.20.0, plus the unshipped feedback count). No code was changed for this audit. Method: each ID's class was searched in app/globals.css, app/tokens.css, components/ and app/, and its values were read where the design system gives numbers. The Portal Style Guide page itself (https://claude.ai/artifact/B2xsv5F7bkUVCdkUymi8C9) was not opened; where a row depends on details only that page shows, it says so.

"In code": yes = the class exists and matches the written rule; partly = it exists but differs as noted; no = no class or no use.

## Summary

- 108 IDs checked (BTN 11, LNK 4, FLD 15, MSG 6, BDG 11, TBL 6, CRD 10, NAV 7, CHT 21, LST 5, ICN 4, LOG 3, LDG 4, THM 1). Some rows group several IDs.
- Yes: 75. Partly: 9. No: 24.
- Most gaps are the styles approved on 2026-11-11 and 2026-11-12, which the design system already says are not in the code yet.

## Table

| ID | In code | What differs | Files |
| --- | --- | --- | --- |
| BTN-01 Primary | yes | | app/globals.css (.btn-primary) |
| BTN-02 Outline | yes | | app/globals.css (.btn-secondary) |
| BTN-03 Gold | yes | | app/globals.css (.btn-gold) |
| BTN-04 Small | yes | | app/globals.css (.btn-small) |
| BTN-05 Link button | yes | | app/globals.css (.link-button) |
| BTN-06 Approve pill | yes | | app/globals.css (.approve), components/ApproveSection.tsx |
| BTN-07 Menu button | yes | | app/globals.css (.menu-button), components/Sidebar.tsx |
| BTN-08 Collapse edge button | yes | 36px circle in a 48px target, grows on hover (style batch 1, 2026-11-12) | app/globals.css (.collapse-button .edge-circle) |
| BTN-09 Large call to action | no | No .btn-cta class; no page uses one yet | |
| BTN-10 Icon button | yes (0.25.0) | .icon-btn, used by TBL-06 | app/globals.css |
| BTN-11 Filter chip | yes (0.30.0) | Metrics Status and three Feedback filters are chips (components/ChipGroup.tsx); other filters stay dropdowns | components/ChipGroup.tsx |
| LNK-01 Body link | yes | | app/globals.css (a) |
| LNK-02 Back link on navy | yes | | app/globals.css (.back-link) |
| LNK-03 Skip link | yes | | app/globals.css (.skip-link) |
| LNK-04 Breadcrumb | yes | | components/Breadcrumb.tsx |
| FLD-01 Text input | yes | | app/globals.css (.field input) |
| FLD-02 Select | yes | | app/globals.css (.field select) |
| FLD-03 Multi-line text | yes | | app/globals.css (.field textarea) |
| FLD-04 Checkbox | yes | | app/globals.css (.check input) |
| FLD-05 Sign-in code | yes | Monospace with tabular digits (style batch 1, 2026-11-12) | app/globals.css (.form input#code) |
| FLD-06 Read-only | yes | | app/globals.css |
| FLD-07 Busy | yes | | app/globals.css ([aria-busy]) |
| FLD-08 Field problem line | yes | | app/globals.css (.field-problem) |
| FLD-09 Group | yes | | app/globals.css (fieldset.field) |
| FLD-10 Filters row | yes | | app/globals.css (.filters) |
| FLD-11 Save-state line | yes | | app/globals.css (.save-state) |
| FLD-12 Form grid | yes | | app/globals.css (.form-grid, .form-actions) |
| FLD-13 Dropdown list | yes (0.30.0) | Brand list inside @supports (appearance: base-select); other browsers show their own list | app/globals.css |
| FLD-14 Code boxes | yes (0.30.0) | Six boxes over the one real sign-in field (.otp) | components/CodeInput.tsx |
| FLD-15 Rich text answer | yes (0.31.0) | Toolbar editor on every written check-in and annual report answer; stored as a checked document with a database-made plain copy | components/RichTextEditor.tsx, components/AnswerField.tsx |
| MSG-01 Information | yes | | app/globals.css (.message) |
| MSG-02 Problem | yes | | app/globals.css (.message-problem) |
| MSG-03 Notice | yes | | components/Notice.tsx |
| MSG-04 Confirmation panel | yes | | app/globals.css (.confirm) |
| MSG-05 Draft flag | yes | CSS comment may still say Proposed (O-5); not re-checked | app/globals.css (.draft-flag) |
| MSG-06 Problem with icon | yes | ProblemMessage with alert icon and hidden "Problem:" (style batch 1, 2026-11-12) | components/Notice.tsx, app/globals.css (.message-icon) |
| BDG-01 to BDG-04 Status labels | yes | Dot plus words, as approved 2026-11-04 | app/globals.css (.badge-*) |
| BDG-05 Attention flag | yes | | app/globals.css (.flag) |
| BDG-06 Factor chip | yes | | app/globals.css (.factor) |
| BDG-07 Comment tag | yes | | app/globals.css (.comment-tag) |
| BDG-08 Count | yes | | app/globals.css (.rail-count) |
| BDG-09 Section dots | yes | | app/globals.css (.dot) |
| BDG-10 Status with icon | yes | Badge shows an icon per state in place of the dot (style batch 1, 2026-11-12) | components/Notice.tsx, app/globals.css (.badge-icon) |
| BDG-11 Menu count | partly | Built on the branch with the feedback count, not shipped; still Proposed | app/globals.css (.nav-count), components/Sidebar.tsx |
| TBL-01 Standard table, frozen first column | yes | Frozen first column shipped 0.17.0 | app/globals.css (.table-wrap, sticky first column) |
| TBL-02 Table in a section | yes | | app/globals.css |
| TBL-03 Number column | yes | Design system now names .table .num (style batch 1, 2026-11-12) | app/globals.css line ~777 |
| TBL-04 Missing value | yes | | app/globals.css (.cell-missing) |
| TBL-05 Sub-line | yes | | app/globals.css (.cell-sub) |
| TBL-06 Phone stacked rows | yes (0.25.0) | Rows become labeled cards on phones (0.17.0, the .table-wrap rule); edit button td.row-edit on People, Metrics and Roles for administrators | app/globals.css, components/TableCardLabels.tsx |
| CRD-01 Card | yes | | app/globals.css (.card) |
| CRD-02 Section | yes | | app/globals.css (.section) |
| CRD-03 Linked card | yes (0.25.0) | .card-link on the Help guide cards, in the one card hover | app/(portal)/help/page.tsx, app/globals.css |
| CRD-04 Fact chip | yes | | app/globals.css (.fact) |
| CRD-05 Report cover | yes | | app/globals.css (.cover) |
| CRD-06 Score card | yes | /10 spacing built in 0.19.1 | components/ScoreCards.tsx |
| CRD-07 Thank-you panel | yes | | app/globals.css (.thanks) |
| CRD-08 Photo card | yes | Built in 0.19.1 | components/PhotoPanel.tsx |
| CRD-09 Row list | yes (0.25.0) | .row-list on Profiles (both lists) and Home ("Your roles"); .profile-list, .profile-row and .role-rows removed | app/(portal)/profiles/page.tsx, app/(portal)/page.tsx |
| CRD-10 Document link | yes | Built in 0.19.1 | app/globals.css (.doc-link, .doc-action) |
| NAV-01 Sidebar | yes | | components/Sidebar.tsx |
| NAV-02 Sidebar link | yes | | app/globals.css (.nav-link) |
| NAV-03 Collapsed strip | yes | | app/globals.css (.nav-tip) |
| NAV-04 Phone top bar | yes | Changed in 0.20.0 | app/globals.css (.menu-scrim) |
| NAV-05 Section menu | yes | Dot centering built in 0.19.1 | app/globals.css (.rail) |
| NAV-06 Gradient band | yes | | app/globals.css (.gradient-band) |
| NAV-07 Footer | yes | | components/Footer.tsx |
| CHT-00 Metric display picker | no | Not built; needs a stored display choice per metric (database change, Checkpoint 2) | |
| CHT-01 Line with dots | yes | Built in Style batch 3 (2026-11-16): brand teal first line with round dots, brand gold second line dashed 6 4 with 8px square points; a single line has no end label | components/TotalsCharts.tsx, app/globals.css lines ~1481 to 1563 |
| CHT-02 Change rows | yes | Brand teal and pink since Style batch 3 (2026-11-16) | app/globals.css (.change-rows) |
| CHT-03 Goal meter | yes | Fill is brand teal since Style batch 3 (2026-11-16); track stays #e3f4f3 | app/globals.css (.meter-fill) |
| CHT-04 Legend | yes | Brand colors; the series 2 key is dash, square, dash (Style batch 3, 2026-11-16) | app/globals.css (.legend, .key-s1) |
| CHT-05 Tooltip | yes | | app/globals.css (.chart-tip) |
| CHT-06 Score bands | yes | | app/globals.css (.bands) |
| CHT-07 Dashed second series | yes | Built in Style batch 3 (2026-11-16), as part of CHT-01 | components/TotalsCharts.tsx |
| CHT-08 Table view | yes | | components/TotalsCharts.tsx |
| CHT-09 to CHT-20 Chart types (12) | no | None built (area, columns, bars, donut, pie, waffle, big number, ring, bullet, change columns, 100% stacked, heat map) | |
| LST-01 Details list | yes | | app/globals.css (.details) |
| LST-02 History | yes | | app/globals.css (.history) |
| LST-03 Comment thread | yes | | components/CommentThreads.tsx |
| LST-04 Question block | yes | | app/globals.css (.q) |
| LST-05 Section head | yes | | app/globals.css (.section-head) |
| ICN-01 to ICN-04 Icons | yes | Optical centering rule applied in 0.19.1 | app/globals.css |
| LOG-01 to LOG-03 Logo | yes | Wordmark offset built in 0.19.1 and 0.20.0 | components/Wordmark.tsx |
| LDG-01 Busy button | yes | Spinner and drawn check built in 0.20.0 | components/SubmitButton.tsx, components/DrawnCheck.tsx |
| LDG-02 Busy field | yes | | app/globals.css |
| LDG-03 Autosave state | yes | | app/globals.css (.save-state) |
| LDG-04 Skeleton | yes (0.25.0) | .skeleton; loading.tsx on People and Person (issue #1 F1) | app/(portal)/people/loading.tsx, app/(portal)/people/[id]/loading.tsx |
| THM-01 Dark theme | no | No dark tokens or data-theme rules; the theme choice needs a field on each person's account (database change, Checkpoint 2) | app/tokens.css |

Related open items from the design system (not styles, still need Dillon's decision): P-02 one focus ring (code today: 2px navy in 3 rules, 3px deep teal in 7 rules); O-1 radius token (`--caswj-radius-button` is 10px, buttons use a literal 6px); O-3 breakpoints (code uses 767, 760, 640, 600, 560, 520, 480 and 399px); P-01 scroll-padding and P-03 forced-colors (none in the code).

## Build batches

Each batch is one bounded task with its own criteria (Checkpoint 1). Order is a proposal.

1. **Meaning beyond color, and two approved size fixes (CSS and small markup, no database).** MSG-06 problem icon, BDG-10 status icons, FLD-05 monospace sign-in code, BTN-08 36px collapse circle in a 48px target, TBL-03 class name note in the design system. Smallest and lowest risk; improves accessibility on every page.
2. **Tables and lists (CSS and small markup, no database).** BTN-10 icon button, TBL-06 edit button on phone rows (where an edit action exists), CRD-09 shared row list, CRD-03 linked card class, LDG-04 skeletons on the slowest pages (People, Person; issue #1).
3. **Brand chart palette and the two-series rule (CSS and the chart component, no database).** CHT-01, CHT-02, CHT-03, CHT-04, CHT-07 on the existing charts. The chart types CHT-09 to CHT-20 and the picker CHT-00 stay out: the picker needs a database field and its own task.
4. **Fields.** FLD-13 dropdown list, FLD-14 code boxes on sign-in, BTN-11 filter chips where a filter has two to four choices. FLD-15 rich text is left for its own task, since it needs server-side HTML cleaning and a decision on how answers are stored.
5. **Dark theme (THM-01) and token clean-up.** Dark tokens, the theme choice on each person's account (database change, Checkpoint 2), and the decisions P-02, O-1 and O-3 first, since the dark tokens build on them.

Batch 1 criteria: drafted in its own session (see docs/session-handoff.md).
