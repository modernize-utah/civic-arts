# Task: Style batch 4, Fields (FLD-13, FLD-14, BTN-11)

Status: Done. Shipped as 0.30.0 on 2026-11-16; After shipping list ticked the same day. Approved by Dillon at Checkpoint 1 on 2026-11-16, as written; Dillon's sign-in hand test on the dev preview passed (all 8). First drafted 2026-11-12 (tag archive/draft-style-batch-4); brought up to date with main (0.29.0) on 2026-11-16 as Step 10 (issue #38).

Source: batch 4 in docs/style-guide-audit.md. Style IDs and their approved descriptions are in docs/design-system.md (all approved 2026-11-11) and shown live on the Portal Style Guide page. Where a criterion depends on a detail only that page shows (exact timings, sizes, colors), the build copies the guide's CSS for that ID, as design fixes 2 (D.4) set out.

## Scope decided by Dillon (2026-11-16, question window)

- FLD-15 rich text answer: not in this step. It needs server-side HTML cleaning and a decision on how answers are stored, so it gets its own step later (Parked, issue #50).
- FLD-13: all dropdowns in the portal, not only form fields.
- FLD-14: built in this step; Dillon tests sign-in by hand on dev.
- BTN-11: Metrics Status and the three short Feedback filters (Sent to, Kind, GitHub issue).

Styles touched, already in the code and kept as they are: FLD-02 (closed select look), FLD-05 (monospace code digits, now used inside the boxes), FLD-08 (problem line under the code boxes), FLD-09 (fieldset and legend around each chip group), FLD-10 (filters row the chips sit in), BTN-05 (Clear code link button). No database change. No new package.

## What exists today (read 2026-11-16, main 6f99247)

- Dropdowns: 85 `select` elements in 34 files under app/ and components/. Three rules in app/globals.css style them: `.field select`, `.inline-form select` and `.mapping select`. Browsers show their own open list. No `appearance: base-select` rules exist.
- Sign-in code: components/CodeInput.tsx is one field (`id="code"`, `name="code"`, `inputMode="numeric"`, `autoComplete="one-time-code"`, `pattern="[0-9 ]*"`, `maxLength` 7 so a pasted "123 456" fits, `required`, `autoFocus`, `aria-describedby="code-hint"`). It strips non-digits, submits the form on its own at 6 digits, and while the server checks it is `readOnly` with `aria-busy` and the hint reads "Checking your code…". Its look is FLD-05 (`.form input#code`, monospace with tabular digits, style batch 1). The server action `verifyCode` (app/(public)/sign-in/actions.ts) reads `code` and checks it with `normalizeCode` (lib/auth/session.ts). A short code gets "Enter the 6 digits from the email." from the server.
- Filters: 18 pages have a filters row (`.filters`, FLD-10), plus the Reporting items list and the People skeleton in components/Skeletons.tsx. All use `select`. None use chips. Since 0.29.0 (Step 9) each row is a `next/form` GET form whose Filter button is `SubmitButton` (LDG-01 spinner and "Filtering…" until the next page arrives).

## Part A: FLD-13 dropdown list

A.1 Every `select` covered by the three rules gets the FLD-13 open list where the browser supports customizable selects: brand chevron, white list, 44px rows, mist hover, the chosen item bold with a deep-teal check, and a short fade.
A.2 The CSS sits inside `@supports (appearance: base-select)`. A browser without support keeps today's select and its own list. The closed field looks the same in both cases (FLD-02: 44px, 1px muted border, 8px corners, navy text).
A.3 No markup changes to any select. Same names, values, labels, `required` and `defaultValue`. Forms send exactly what they send today.
A.4 Keyboard and screen readers work as with a normal select: Tab to it, Space, Enter or Alt+Down opens it, arrows move, Enter chooses, Escape closes without changing the value. The label is still read.
A.5 Focus ring as on other fields. The chosen item is not shown by color alone (bold plus the check). Text in the list keeps 4.5:1 contrast.
A.6 With reduced motion on, the list opens without the fade.
A.7 The open list is not cut off inside table wraps, cards, the frozen People title row, or the narrow-window menu panel, and fits a 390px wide window.
A.8 The LDG-04 skeletons (components/Skeletons.tsx) still match the closed field's size, so nothing jumps when a page finishes loading.

## Part B: FLD-14 sign-in code boxes

Sign-in is security-sensitive. This part changes how the code field looks and moves the caret. It does not change what is sent or who may sign in.

B.1 Unchanged, and checked in the diff: app/(public)/sign-in/actions.ts, lib/auth/session.ts, proxy.ts, every migration, the Supabase settings, and the sign-in messages. No secret key. No new package.
B.2 One real input stays the field. It keeps `id="code"`, `name="code"`, its label "6-digit code", `inputMode="numeric"`, `autoComplete="one-time-code"`, `pattern`, `required`, `autoFocus`, `aria-describedby`, the hint line, the busy lock (`readOnly` and `aria-busy` while checking, "Checking your code…") and the automatic submit at 6 digits. The server receives the same value as today.
B.3 Six evenly spaced boxes are drawn over the input (`.otp`). The boxes are hidden from screen readers (`aria-hidden`). The real input is not hidden from them and keeps focus; screen readers announce the label and the digits as one field.
B.4 Look: FLD-05's monospace digits inside the boxes, popping in; a blinking caret in the next empty box; the focus ring around the group while the input has focus; the busy look (FLD-07) on the group while checking. Box borders keep 3:1 contrast against white. FLD-05 stays the style for any single code field; on sign-in the boxes replace it.
B.5 Mouse and touch: selecting a box selects that digit in the real input. Typing replaces it and moves to the next box.
B.6 Keyboard: Left and Right arrows, Home and End move between digits. Backspace clears the selected digit and steps back; the digits after it slide left (one real field cannot hold a gap; decision 1). Ctrl+A (Cmd+A) or a double-click selects all; Backspace then clears all.
B.7 A "Clear code" button (BTN-05 link button, `type="button"`) empties the field and puts focus back in it. It never submits.
B.8 Paste fills all six boxes, including "123 456" with a space, as today. Pasting then submits on its own, as today.
B.9 Browser and password-manager one-time-code autofill still fills the field, because the real input and its `autocomplete` are unchanged.
B.10 Sign in pressed with fewer than 6 digits: the boxes shake, a problem line (FLD-08) shows "Enter the 6 digits from the email." under them, and focus returns to the field. Nothing is sent. The server check stays as the backstop. This is the approved FLD-14 behavior and uses the server's existing message, so nothing new is revealed.
B.11 With reduced motion on: no pop-in, no shake, and the caret does not blink (it shows steadily).
B.12 Fits a 320px wide window with each box at least 44px tall, and does not scroll sideways.
B.13 Without JavaScript the field still works as a plain field (the boxes are a drawing over it).

## Part C: BTN-11 filter chips

C.1 Chips replace these four dropdowns (each has a fixed list of two to four choices, counting "All"):
- Metrics, Status: All, Confirmed, Open, Retired.
- Feedback, Sent to: Everyone, CASWJ administrators, The board.
- Feedback, Kind: All, Page comments, Messages.
- Feedback, GitHub issue: All, Has issue, No issue.
C.2 Staying as dropdowns: Feedback Status (5 with All), Metrics Area (10), People Status (decision 2), and every list built from data (organizations, years, periods, productions, groups, roles). Onboarding "Has items left" stays a checkbox; Check-ins month stays a month field.
C.3 Look (BTN-11, docs/brand.md): pills at least 44px tall. Selected: navy fill, white text. Unselected: white, 1px muted border, semibold. Focus ring as on other buttons. Chips wrap on narrow screens inside the filters row (FLD-10).
C.4 Each group is a `fieldset` with a legend taken from today's label (FLD-09). Each chip is a `button` with `aria-pressed`; exactly one per group is pressed, matching the current filter.
C.5 Pressing a chip applies that filter straight away and keeps the other filters on the page as they are. The URL parameters and values are the same as today (`status`, `to`, `kind`, `issue`), so links and bookmarks keep working. Each group keeps its value in one hidden input; a chip sets it and submits the same `next/form` form, so no parameter is sent twice. A small client component, no package.
C.6 Busy feedback as Step 9 set for the Filter button: the pressed chip shows the LDG-01 spinner until the next page arrives, and the form's buttons cannot be pressed twice.
C.7 The server reads and checks those parameters exactly as today. An unknown value is ignored as today. No change to who can see what.
C.8 The Filter button stays, because a dropdown remains in both rows (Metrics Area, Feedback Status).
C.9 Without JavaScript, the chips still submit the form with their value (they are real buttons in the form).

## Decisions

1. Decided 2026-11-16 (Dillon): FLD-14 Backspace in a middle box slides the digits after it left, with no gap, so the server always gets exactly what was typed or autofilled.
2. Decided 2026-11-16 (Dillon): People, Status stays a dropdown for everyone (4 choices for most people, 7 for administrators), so the same filter looks the same for everyone.

Settled as Claude's calls (Dillon can overrule): FLD-13 behind `@supports` with Dillon checking one other browser by hand (only Chromium can be checked from a session); chips use a hidden input per group rather than radios, to keep the design system's `.chip[aria-pressed]`.

## What could go wrong

- Sign-in is the way into the portal. A broken code field locks everyone out, administrators included. B.1, B.13 and the diff check limit this; Dillon's hand test on dev is the only full check, and it happens before Checkpoint 3.
- Autofill or a password manager may not fill a field with boxes drawn over it on some phone. B.9 keeps the real input; Dillon's phone check covers his phone only.
- Customizable selects are new. Support and behavior may differ between browsers in ways a Chromium test page cannot show; the `@supports` guard means the worst case is today's list.
- An open FLD-13 list could be clipped by a parent with `overflow` (table wraps, the frozen People title row). A.7 checks the known places.
- A chip that sends a parameter twice, or drops another filter, would show the wrong list. C.5 and its Playwright check cover it.

## How it will be checked, and as which roles

- typecheck, the app and database tests, and the build pass. No new package in package.json or package-lock.json.
- Diff check: no changes to app/(public)/sign-in/actions.ts, lib/auth/session.ts, proxy.ts or supabase/migrations.
- Playwright test pages in the session's scratchpad (pre-installed Chromium, not added to the project), loading the real app/globals.css and app/tokens.css, at 320px, 390px and 1400px:
  - FLD-13: list row height 44px, the check on the chosen item, focus ring, Escape keeps the value, reduced motion has no fade, and the closed field measures the same with the `@supports` block removed.
  - FLD-14: on a copy of the CodeInput markup with a stub form that records what it would send: typing, box selection, arrows, Home, End, Backspace, Ctrl+A, Clear code, paste of "123456" and "123 456", auto-submit at 6 digits sends `code=123456`, early Sign in shows the problem line and sends nothing, the boxes are `aria-hidden` and the input keeps its label and `autocomplete="one-time-code"`, reduced motion.
  - BTN-11: 44px chips, colors, `aria-pressed`, wrapping at 390px, Tab and Space or Enter, the spinner on the pressed chip, and the URL after pressing a chip keeps the other filters with no parameter twice.
- Playwright scripted check on the dev build as administrator: Metrics and Feedback chips filter the lists; People, Reporting and one inline-form dropdown open and choose as before.
- Roles: Feedback filters are administrator-only and Metrics is visible to all signed-in roles; the server-side filtering is unchanged (C.7), so other roles are checked in the database as a sample person only if the diff touches a query, and the report says so.
- Sign-in cannot be tested from a session (it needs a real emailed code). Dillon checks by hand on the dev deployment:
  1. Request a code; type it in the boxes; it signs in on the sixth digit.
  2. Paste a code from the email; it fills and signs in.
  3. Sign in with 3 digits; the boxes shake (or not, with reduced motion) and the problem line shows.
  4. A wrong code still shows "That code is not right or has expired."
  5. Backspace, arrows and Clear code feel right.
  6. On his phone: the keyboard is numeric, and one-time-code autofill offers the code, if his phone offers it today.
  7. With a screen reader (VoiceOver), the field reads as "6-digit code" and reads the digits.
  8. FLD-13 dropdowns in one browser other than Chrome (Safari or Firefox) still work and look like today.

## After shipping

- Release row for the new version on the Releases page (dev; production per issue #49).
- Docs: docs/design-system.md (FLD-13, FLD-14, BTN-11 status and "in code"), docs/style-guide-audit.md rows, docs/decision-log.md, docs/session-handoff.md, docs/progress.md.
- Style Guide page: FLD-13, FLD-14 and BTN-11 notes say "in the portal".
- Help guides: offer Dillon updates at Checkpoint 3: the sign-in steps in docs/guide/ describe the code field, and the Metrics and Feedback filters change.
- Progress page republished from docs/progress.md.
- Issue #38 closed with the commit; FLD-15 issue #50 stays open.
