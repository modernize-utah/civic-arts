# Task: Design fixes 2 (narrow-window menu, three page fixes, style guide audit)

Status: Approved by Dillon 2026-11-12 (Checkpoint 1): decisions 1 to 3 yes; decision 3 with a progress indicator and the animated checkmark from the style guide (C.4).

Source: Dillon's screenshots and notes, 2026-11-12: "the alignment of the logo", "the full page menu at this window size is kinda akward", and "it's looking less refined than the style guide shows". Style IDs are from docs/design-system.md.

## Part A: Logo alignment (done, ships with this task)

A.1 The wordmark's first letter lines up with "CASWJ Portal" and the menu icons at every window width, including the narrow layout with the Menu button. The file's empty left edge measures 6.1px at 160px wide; the image moves left 6px.
A.2 The navy wordmark on the public pages (sign in, privacy, terms) gets the same offset. In 0.19.1 a public-page rule (`margin: 8px 0`) cancelled it; that is fixed.
A.3 This replaces criterion 2.3 of design fixes 1 ("the phone top bar is not changed"), at Dillon's request.

## Part B: The menu in a narrow window (under 768px wide)

Today the open menu fills the whole window width. The highlighted row stretches about 1,000px. The list scrolls inside its own box with a second scroll bar. The top bar is tall because "CASWJ Portal" sits under the logo.

B.1 Top bar: the wordmark on the left and the Menu button on the right, in one row about 64px tall. "CASWJ Portal" moves into the open menu.
B.2 Open menu: a navy panel from the left edge, up to 320px wide (the full width under 400px). The page behind is dimmed with the existing scrim, as the collapsed desktop menu already does.
B.3 One scroll: the panel scrolls as a whole when it is taller than the window. There is no inner scroll box and no second scroll bar.
B.4 Closing: the Menu button reads "Close" while open. Escape, choosing a page or selecting the dimmed page closes it, and focus returns to the Menu button. Focus moves into the panel when it opens and stays there until it closes.
B.5 Motion: the panel slides in over 200ms (`--dur-quick`). With reduced motion on, it appears without sliding.
B.6 Desktop (768px and wider) is unchanged: the sidebar, collapse button and wordmark work as they do now.

## Part C: Three page fixes from the screenshots

C.1 Monthly check-in list on a narrow window (TBL-01 phone cards, shipped in 0.17.0): the month name is a card title. It uses heading type and a link without the mist band. The teal bar marks only the current month. Before building, this is compared with the style guide's TBL phone cards and any difference is listed for Dillon.
C.2 "The month's numbers" tiles: a missing number shows as "Not entered" in normal body text, muted, at 16px, so it does not look like a figure. Real numbers keep the large bold style.
C.3 Submit confirmation (ConfirmSubmit, every report that uses it):
- The message, the question and the buttons get even 16px spacing.
- The question ("Submit anyway? …") is bold.
- The confirmation sits in the existing card with no second card inside it.
- While submitting, the button turns gray today because it reuses the disabled look. Proposed (a new style, so open decision 3): it keeps its navy color and shows the busy label, so it reads as working, not unavailable.

C.4 Busy and done (LDG-01 changed, MOT M6 success check; Dillon 2026-11-12: "need some sort of progress indicator with an animated checkmark like in the design-system and portal style guide"):
- While a form is sending, every submit button (SubmitButton) keeps its own color, shows the style guide's spinner before the busy label ("Submitting…"), and cannot be pressed twice. Screen readers hear the busy label.
- When a submit finishes and the page shows its result, the result carries the style guide's drawn check: circle then tick, 470ms (CRD-07 thank-you card and a new success message, MSG-02 with the check). It is used for submitting a check-in, submitting the annual report, and approving a budget.
- With reduced motion on, the spinner does not spin (it shows as a still ring) and the check appears drawn, without animation.

## Part D: Style guide audit (read-only, before more building)

The Portal Style Guide was approved on 2026-11-11, but most of it is not in the code yet. Only design fixes 1 (0.19.1) has been built from it so far. CLAUDE.md says the rest comes in through bounded tasks. That is why the portal looks less refined than the guide.

D.1 The agent compares every style ID in docs/design-system.md with the portal's CSS and components, page by page. The result is a table: ID, in the code (yes, partly, no), and what differs.
D.2 The gaps are grouped into three to five build batches, ordered by how much of the portal each one improves. For example: type and spacing scale; cards and tables; forms and messages; color tokens and dark theme.
D.3 Each batch then gets its own criteria (Checkpoint 1) before any code. The audit itself changes no code.
D.4 The style guide was built with the portal's own class names. So each batch mostly copies the guide's CSS for its IDs into app/globals.css and app/tokens.css; it is not a redesign. The target look is the guide's Overview example (the People page built only from the approved styles: https://claude.ai/artifact/B2xsv5F7bkUVCdkUymi8C9#overview).
D.5 Also found in the audit so far:
- BTN-08 (collapse button) is approved as a 36px circle in a 48px target; the code still has a 30px circle in a 44px target.
- BTN-09 (large call to action) is not in the code.

## Open decisions

1. Part B: should 768 to 1023px wide (small tablets, narrow windows) also use the narrow layout? Recommended: no. Keep the desktop sidebar from 768px and start it collapsed below 1024px, so the menu never covers the page there. The layout under 768px is as in B.1 to B.5.
2. Part C.1: if the style guide's phone card differs from what is described here, which wins? Recommended: the style guide, since it is approved.
3. Part C.3: a busy state for buttons (navy kept, busy label) as a new Proposed style. Recommended: yes. Gray means "you can't use this", which is wrong while it is working.

## How it will be checked

- typecheck, the app and database tests, and the build pass.
- Measured in a test page with the real CSS at 390px, 740px and 1400px: logo alignment, panel width, one scroll, the focus trap, Escape, reduced motion.
- Dillon's browser check on dev after the push (sign-in needs his code).

## Docs to update

docs/design-system.md (NAV-04 phone top bar, LOG-01, TBL-01, MSG, BTN-01 busy state), docs/decision-log.md, docs/session-handoff.md, release notes. Offer Help guide updates for the narrow-window menu at Checkpoint 3 (getting-started.md describes the Menu button).

## Build results (2026-11-12, branch claude/gracious-bardeen-0be7uh, not shipped)

- Part A: logo at every width, public pages fixed (measured 28px = 28px at 390px and 1400px).
- Part B:
  - Top bar 70px, one row.
  - Open menu: a 320px panel below the top bar (full width under 400px) with "CASWJ Portal" at its top and the page dimmed. One scroll box, no inner one.
  - Close: "Close" label; Escape returns focus to Menu; choosing a page or the dimmed page closes it. The page behind is made inert while open.
  - Slide-in only without reduced motion.
  - 768 to 1023px starts collapsed unless the person has chosen.
- Part C.1: the desktop row hover (mist band, teal bar) no longer shows on phone cards. Not done: marking the current month, because the table has no current-month flag. Left for the audit batch on tables.
- Part C.2: "Not entered" in 16px body text, muted.
- Part C.3: the confirmation inside a card has no second card, 16px spacing, and a bold question.
- Part C.4:
  - Every SubmitButton shows a spinner and its busy label and keeps its color.
  - The drawn check (470ms, still with reduced motion) shows on the success message after submitting a check-in, a report or the annual report, and after approving a budget. It also shows on the annual report's thank-you card.
- Checked:
  - typecheck, build, 281 database and 113 app tests pass.
  - Measured with the real CSS at 390px and 740px (panel x 0, width 320 or 390, one scroll box, scrim below the top bar, busy opacity 1 on navy, check styles).
  - Escape, focus and inert are React behavior: to check in Dillon's browser check on dev.
- Part D (audit): not started.
