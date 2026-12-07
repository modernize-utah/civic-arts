# Task: Style batch 1 (meaning beyond color, and two approved size fixes)

Status: Approved by Dillon 2026-11-12 (decisions 1 A CircleMinus, 2 A keep 18px, 3 A components, 4 A hover growth, 5 B two text edits at Checkpoint 3). Built 2026-11-12 on claude/new-session-si71im; not shipped.

Source: build batch 1 of docs/style-guide-audit.md. Style IDs and classes are from docs/design-system.md. The target look is the Portal Style Guide page (https://claude.ai/artifact/B2xsv5F7bkUVCdkUymi8C9), read on 2026-11-12 for the exact CSS and icons of each ID below. Code checked on branch claude/progress-audit-2026-11-12 (commit e709ae0).

## Scope

Five items, all approved on 2026-11-11. CSS and small markup only: no database change, no new data, no permission change, no new package. Icons come from lucide-react, which is already a dependency (^0.460.0).

1. MSG-06: problem messages get a navy alert icon and a hidden "Problem:" prefix (2026 review P-04).
2. BDG-10: status labels get an icon per state in place of the dot (BDG-01 to BDG-04; 2026 review P-05).
3. FLD-05: the sign-in code is set in a monospace font.
4. BTN-08: the collapse edge button becomes a 36px circle in a 48px target (code today: 30px in 44px).
5. TBL-03: the design system text is corrected to the class the code uses. The code does not change.

## Acceptance criteria

### 1. Problem messages with an icon (MSG-06)

Where it is used today (`.message .message-problem`):
- Written directly, 20 times in 19 files: app/(portal)/annual/page.tsx, app/(portal)/board/page.tsx, app/(portal)/budgets/page.tsx, app/(portal)/imports/UploadForm.tsx (2), app/(portal)/imports/[id]/page.tsx, app/(portal)/reporting/EnrollmentSection.tsx, app/(portal)/reporting/ItemsSection.tsx, app/(portal)/reporting/TotalsSection.tsx, app/(portal)/reporting/items/[id]/page.tsx, app/(portal)/reporting/page.tsx, app/(portal)/review/page.tsx, app/(portal)/summary/page.tsx, app/(portal)/volunteers/page.tsx, components/BudgetCsv.tsx, components/ConfirmSubmit.tsx, components/EnrollmentCsv.tsx, components/PhotoPanel.tsx, components/ProfilePhotoUpload.tsx, components/VolunteerCsv.tsx.
- Built from a message tone, 2 places: components/Notice.tsx (`message-${tone}`, used by every page that shows a saved-result message; 75 messages in lib/admin/messages.ts have the problem tone) and app/(public)/sign-in/page.tsx (its own `<p>`).
- CSS: app/globals.css line 534 (`.message-problem`). There is no `.message-icon` rule yet.

1.1 Every problem message in the list above shows the Lucide `CircleAlert` icon at the left, 20px, in navy (the message's text color), as the Style Guide shows. The pink bar and light pink tint stay as they are.
1.2 The icon is hidden from screen readers (`aria-hidden="true"`). Each problem message starts with the words "Problem: " in a `.visually-hidden` span (the class already exists in app/globals.css, line 565). A screen reader reads "Problem:" and then the message.
1.3 New CSS for `.message-icon`, copied from the Style Guide: the icon and the text sit side by side with a 10px gap; the icon is 20px, does not shrink, and sits 2px down so it lines up with the first line of text. Messages with more than one paragraph or a list keep that content in one column to the right of the icon.
1.4 The `role="alert"` on each problem message stays. Information messages (MSG-01) and confirmation messages are not changed.
1.5 How (recommended): one small component in components/Notice.tsx renders the problem message with the icon and the hidden prefix. Notice uses it for the problem tone; the 20 direct uses and the sign-in page switch to it. No other component changes.

Smaller option: CSS only. `.message-problem::before` draws the alert icon from the same Lucide outline (copied as an SVG mask), with no markup change in the 22 places. It cannot add the hidden "Problem:" prefix reliably for screen readers, so it meets the visual half of P-04 only.

### 2. Status labels with an icon per state (BDG-10)

Where it is used today (`.badge .badge-good / -warn / -bad / -muted`):
- Through the `Badge` component in components/Notice.tsx, 36 uses in 19 files: app/(portal)/page.tsx, checkins/page.tsx, feedback/page.tsx, imports/page.tsx, imports/[id]/page.tsx, metrics/page.tsx, metrics/[id]/page.tsx, onboarding/page.tsx, organizations/page.tsx, people/page.tsx, people/[id]/page.tsx, periods/page.tsx, profiles/[id]/page.tsx, reporting/ItemsSection.tsx, reporting/TotalsSection.tsx, reporting/items/[id]/page.tsx, review/page.tsx, roles/page.tsx, venues/page.tsx (all under app/(portal)/).
- Written as a raw `<span className="badge ...">`, 8 times in 7 files: app/(portal)/annual/page.tsx, app/(portal)/annual/final/page.tsx, app/(portal)/summary/page.tsx (2), components/TotalsCharts.tsx, components/ReportView.tsx, components/ReportEntry.tsx, components/PhotoPanel.tsx.
- CSS: app/globals.css lines 821 to 856 (`.badge`, the `::before` dot, and the four tones). Also `.summary h2 .badge`, `.summary h3 .badge` (line 1635) and `.cover-compact .badge` (line 2187), which set spacing only.

2.1 Each status label shows an icon in place of the dot, so the four states differ in shape as well as tint. Icons, from the Style Guide's BDG-10 example:
- Good (BDG-01): `CircleCheck`
- Warning (BDG-02): `Clock`
- Problem (BDG-03): `CircleAlert`
- Neutral (BDG-04): not shown in the Style Guide. See open decision 1 (recommended: `CircleMinus`).
2.2 New CSS for `.badge-icon`, copied from the Style Guide: the dot is hidden and the icon is 14px. The icon uses the label's text color (navy). The label's tint, border, words, font, padding and height do not change.
2.3 The words still carry the meaning. The icon is `aria-hidden="true"`, so screen readers read the same words as today.
2.4 The comment tool still names a status label "Status label" (components/CommentTool.tsx finds labels by the `.badge` class, which stays).
2.5 How (recommended): `Badge` adds the `badge-icon` class and the icon for its tone. The 8 raw spans switch to `Badge`. No other markup changes.

Smaller option: CSS only. Each tone's `::before` draws its icon from the copied Lucide outline as an SVG mask, in place of the dot. No markup change in the 44 labels. Downsides: the approved class `.badge-icon` is not used, the icons are copies of Lucide outlines rather than the Lucide components, and masked icons can disappear in Windows high-contrast themes (P-03, still open).

### 3. Sign-in code in a monospace font (FLD-05)

Where it is used today: components/CodeInput.tsx (the `#code` field), shown on app/(public)/sign-in/page.tsx. CSS: app/globals.css line 502 (`.form input#code`: 24px, 0.3em letter spacing, 12ch wide).

3.1 The sign-in code field is set in a monospace font, so every digit has the same width. Font list, from the Style Guide: `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`, with tabular digits.
3.2 Size (24px), letter spacing (0.3em), width (12ch), one-time-code autofill, auto-submit, the busy state (FLD-07) and the label and hint do not change.
3.3 All six digits show in full, without scrolling inside the field, at 390px and 1400px wide.
3.4 How: one CSS rule change (font family and tabular digits on `.form input#code`). No markup change. No web font is loaded, so the exact face is each device's own monospace font.

Smaller option: this is already the smallest. The fuller option is a `--caswj-font-code` token in app/tokens.css, also used by `.handoff-text` (app/globals.css line 2776). Recommended: leave the token to batch 5 (token clean-up).

### 4. Collapse edge button, 36px circle in a 48px target (BTN-08)

Where it is used today: components/Sidebar.tsx lines 145 to 155 (the one `collapse-button`, desktop only). CSS: app/globals.css lines 1866 to 1875 (30px circle, 44px target, 18px icon, placed at the sidebar width minus 22px), line 1897 (hidden under 768px) and line 1922 (collapsed: 80px from the top). The CSS comment at line 1866 also says 30px and 44px.

4.1 The white circle is 36px and the button's target is 48px. The circle's center sits on the sidebar's right edge (within 0.5px), open (288px) and collapsed (72px). The target moves to the sidebar width minus 24px.
4.2 Border, shadow, colors, the hover background (mist), the 3px focus ring and the accessible names ("Collapse the menu", "Expand the menu") do not change. The icon stays 18px (ICN-03); see open decision 2.
4.3 On hover the circle grows a little (scale 1.08) and on press it shrinks (scale 0.95), as the Style Guide shows and the BTN-08 row describes ("growing slightly on hover"). With reduced motion on, it does not change size.
4.4 Collapsed, the larger circle still sits clear of the flame badge and the first menu icon (no overlap), and the 64px gap below the badge does not change. If it would overlap, the build stops and reports the measured gap rather than moving other parts of the menu.
4.5 The icon stays on the optical center of the circle, as set in 0.19.1 (within 0.25px).
4.6 The CSS comment is corrected to say 36px and 48px. Phones (under 768px) are not changed.

Smaller option: size only (4.1, 4.2, 4.4 to 4.6) without the hover growth in 4.3.

### 5. Number column name in the design system (TBL-03)

Where it is used today: app/globals.css line 777 (`.table .num { text-align: right; }`; tabular digits come from `.table`, line 774). Used in 6 files: app/(portal)/board/page.tsx, app/(portal)/imports/page.tsx, app/(portal)/imports/[id]/page.tsx, app/(portal)/reporting/EnrollmentSection.tsx, app/(portal)/reporting/TotalsSection.tsx, components/TotalsCharts.tsx. Every use is on a `th` or `td` inside `.table`. (board/page.tsx also has `.step-num`, which is a different class.)

5.1 The TBL-03 row in docs/design-system.md names the class `.table .num` in place of `td.num, th.num`, and says the tabular digits come from `.table`. Behavior already matches, so no code changes.
5.2 docs/style-guide-audit.md marks TBL-03 as yes.
5.3 docs/chart-styles-proposal.html uses `.data-table td.num` inside its own sample page. It is a proposal file, so it is not changed.

Smaller option: this is already the smallest. The other way, renaming the CSS to `td.num, th.num`, changes code for no visible difference.

## Out of scope

- FLD-08 field problem lines (pink bar under one field). P-04 names problem messages only.
- BDG-05 attention flag, BDG-09 section dots and BDG-11 menu count. They already carry an icon or shape.
- Batches 2 to 5 of the audit, P-02 (one focus ring) and P-03 (high-contrast rules).
- The `--caswj-font-code` token (batch 5).

## Open decisions

1. BDG-04 Neutral icon. The Style Guide shows icons for Good, Warning and Problem only. Neutral is used for Not started, Inactive, Retired, Archived, Cancelled, Not approved and No membership. Recommended: `CircleMinus` (a circle with a line), which fits "inactive" and "not applicable" and differs in shape from the other three. Other choice: `CircleDashed`, which fits "not started" better.
2. BTN-08 icon size. docs/design-system.md (ICN-03) says 18px in `.edge-circle`; the Style Guide's CSS shows 20px in the 36px circle. Recommended: keep 18px, the written rule, and update the Style Guide page to match. Other choice: 20px, and change ICN-03 to say so.
3. MSG-06 and BDG-10: component and markup (recommended, meets P-04 and P-05 in full and uses the approved classes) or the CSS-only smaller options above.
4. BTN-08 hover growth (4.3): include it (recommended, it is in the approved row) or size only.
5. The Style Guide page also shows `td.num, th.num` for TBL-03 (and 20px for the BTN-08 icon, if decision 2 keeps 18px). The page is outside this repository. Recommended: Dillon edits it from the page's style editor, or approves a one-line text edit at Checkpoint 3. This task does not change the page.

## How it will be checked

- typecheck, the app and database tests (`npm test`) and the build pass. No new tests: the change has no branch, parser or data logic. The tone-to-icon lookup is a fixed list.
- Measured with Playwright (Chromium is preinstalled) on test pages that load the real app/tokens.css and app/globals.css and copy the markup each component renders. Nobody can sign in from a session, so the signed-in pages are not opened. Widths: 390px and 1400px.
  - MSG-06: icon 20px, navy, 10px from the text, top within 2px of the first text line; one column of content for a message with a list; the `.visually-hidden` "Problem: " text is in the accessibility tree before the message text (Playwright accessibility snapshot); pink bar and tint unchanged.
  - BDG-10: each tone shows its icon at 14px and no dot; label height and padding unchanged (compared before and after); icons are hidden from the accessibility tree.
  - FLD-05: computed font family is a monospace font; six digits have equal advance widths; no scrolling inside the field at 390px.
  - BTN-08: circle 36 by 36px, target 48 by 48px, circle center on the sidebar edge within 0.5px, open and collapsed; no overlap with the flame badge or first menu icon when collapsed; scale 1.08 on hover, none with reduced motion; icon optical center within 0.25px.
- If the dev server starts in the session, the public sign-in page is also checked directly: the code field (FLD-05) and a problem message (MSG-06, via a `status` value with the problem tone). No email is sent and no code is entered.
- Dillon's browser check on dev after the push, as administrator: a page with status labels (People or Check-ins), a problem message (for example an import with a bad file), and the collapse button open and collapsed. No sample sign-in is needed: these styles look the same for every role and no permission changes.

## Docs to update with the change

docs/design-system.md (MSG-06, BDG-10, FLD-05 and BTN-08 marked built; TBL-03 class text), docs/style-guide-audit.md (the five rows), docs/decision-log.md, docs/session-handoff.md and the release notes, by the build session. Help guides: offer updates at Checkpoint 3. Screenshots that show status labels or problem messages will show a dot where the portal shows an icon; the words in the guides do not change.

## Build results (2026-11-12)

- MSG-06: `ProblemMessage` in components/Notice.tsx. Notice uses it for the problem tone; the 20 direct uses (19 files) and the sign-in page switched to it.
- BDG-10: `Badge` adds `badge-icon` and the icon per tone; the 8 raw labels switched to `Badge`. components/TotalsCharts.tsx goal tone narrowed to the four tones (type only).
- FLD-05, BTN-08: CSS only. The collapsed button's top moved from 80px to 78px so its center stays where it was (102px) with the larger target.
- Checks: typecheck, 287 database and 125 app tests, and the production build pass.
- Measured in Chromium with the real CSS and the components' markup, at 390 and 1400px:
  - MSG-06: icon 20px, navy (rgb 0 24 54, same as the text), 10px from the text, top 1px above the first text line; a message with a list keeps the list in one column right of the icon; pink bar and tint unchanged; accessibility tree reads `alert: "Problem:"` then the message. Real sign-in page (`?status=start-over`) reads `alert: "Problem: Your sign-in timed out..."`, icon 20px, no sideways scroll.
  - BDG-10: all four tones show a 14px icon and no dot; label height 27.5px for every tone; icons absent from the accessibility tree (labels read as their words only).
  - FLD-05: font `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`; all ten digits the same width; six digits fit without scrolling.
  - BTN-08: circle 36 by 36, target 48 by 48; circle center on the sidebar edge (288 open, 72 collapsed, 0px off); icon centered (0px off); hover scale 1.08, none with reduced motion. Collapsed, the circle spans 84 to 120px: 18px below the flame badge (bottom 66px) and 12px above the first menu icon (132px), still clear at 1.08 on hover.
- Not checked: signed-in pages (nobody can sign in from a session). Dillon's browser check: a page with status labels (People or Check-ins), a problem message, and the collapse button open and collapsed.
- Still to do at Checkpoint 3 (decision 5 B): two text edits on the Style Guide page (TBL-03 `.table .num`; BTN-08 icon 18px).
