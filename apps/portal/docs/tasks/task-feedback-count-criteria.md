# Task: Unresolved feedback count in the menu

Status: Approved by Dillon 2026-11-12 (Checkpoint 1). Decision 1: In backlog does not count. Decision 2: only feedback directed to administrators.

Source: Dillon, 2026-11-12: "add an alert icon next to feedback for the administrator equal to the number of unresolved feedback."

## Acceptance criteria
1. For system administrators only, the Feedback link in the main menu shows an alert icon (Lucide CircleAlert) and the number of unresolved feedback items, for example "Feedback (alert) 3". At 0 nothing shows. Over 99 it shows "99+".
2. Unresolved means status New or In review (decision 1). Closed items never count.
3. The count is worked out on the server for each page load, under the same database rules as the Feedback page. Other roles do not get the number, and it is not sent to their browser.
4. Screen readers hear "Feedback, 3 unresolved". The icon is decorative.
5. Collapsed menu: a small numbered dot on the Feedback icon; the name label reads "Feedback, 3 unresolved".
6. Style: a navy-on-gold count pill (navy text on gold, about 8.5:1), 20px tall, Helvetica bold 12px. It is a new style (proposed BDG-11), for Dillon's OK.
7. No database change, no email.

## Open decisions
1. Does "In backlog" count as unresolved? Recommended: no. It has been triaged into a GitHub issue, so it stays visible on the Feedback page but does not alert.
2. Count only feedback directed to administrators, or Board feedback too? Recommended: everything an administrator can see on the Feedback page.

## How it will be checked
An app test for the count rule (statuses, 99+). Browser check as administrator, plus View as Contributor (no count). typecheck, tests and build pass.

## Build results (2026-11-12, branch claude/gracious-bardeen-0be7uh, not shipped)
- app/(portal)/layout.tsx counts feedback with directed_to = admin and status New or In review, for administrators only, under row-level security (a head-only count; no rows sent). lib/feedback-count.ts holds the rule; components/Sidebar.tsx shows the pill and the full link name for screen readers; .nav-count in app/globals.css.
- Checked: typecheck; 116 app tests (3 new) and the database tests; the pill and the collapsed dot screenshotted with the real CSS. To check on dev: with feedback waiting, the count matches the Feedback page's New and In review items for administrators; View as Contributor shows no count.

## Addition: tooltip with the statuses (Approved by Dillon 2026-11-12, Checkpoint 1; decisions 3 and 4: no, as recommended)

Source: Dillon, 2026-11-12, after seeing the count on the preview: "a small tooltip that says 'one item needs your attention' would be helpful; you could delineate statuses there as well."

8. Pointing at or tabbing to the Feedback link while it shows a count opens a small tooltip beside it, using the collapsed menu's existing name label (no new style). Wording: "1 item needs your attention: 1 new" or "3 items need your attention: 2 new, 1 in review". A status with 0 is left out. Over 99 the total reads "99+ items".
9. Open and collapsed menu both show it. In the collapsed menu it replaces the plain name label for Feedback and starts with the word "Feedback" so the page name is not lost.
10. Screen readers hear the same sentence as the link's name ("Feedback: 3 items need your attention: 2 new, 1 in review"), replacing "Feedback, 3 unresolved" (criterion 4). The tooltip itself is hidden from them so it is not read twice.
11. The two numbers come from the same server count, split by status (two head-only counts, no rows sent). Still administrators only; still no database change.

Open decisions for the addition:
3. Include In backlog as a third line ("and 4 in backlog") for information, without counting it in the alert? Recommended: no, keep the tooltip to what needs attention.
4. Should clicking the pill go to the Feedback page already filtered to New and In review? Recommended: no; the link goes to the Feedback page as it does now (smallest change).

### Build results for the addition (2026-11-12, branch claude/progress-audit-2026-11-12, not shipped)
- lib/feedback-count.ts: attentionText and feedbackLabel take the two counts; app/(portal)/layout.tsx makes two head-only counts (New, In review); components/Sidebar.tsx shows the existing name label (.nav-tip) beside Feedback in the open menu too; app/globals.css shows .nav-tip on desktop whether or not the menu is collapsed (phones unchanged).
- Checked: typecheck; 125 app tests (feedback count tests rewritten for the sentence) and 287 database tests; build. The open-menu tooltip rendered in Chromium with the real CSS at 1280 px: navy label 10 px right of the menu, white text; hidden at 390 px. Not checked: signed in on the preview (Dillon).
