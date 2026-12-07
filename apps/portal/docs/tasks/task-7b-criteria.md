# Task 7b: Feedback handoff to development

Status: Approved by Dillon 2026-11-11, criteria and decisions 1 to 6 as proposed. Built on branch claude/task-7b-feedback-handoff-criteria (migration 20261112000005_feedback_issue_number.sql, applied to caswj-portal-dev 2026-11-11 with Dillon's OK; not on production); version 0.18.0. Browser-checked on dev; results below. An addition to Task 7 (docs/tasks/task-7-criteria.md).

Dillon asked (2026-11-11) how an administrator starts development work on an item from the Feedback page. Today there is no way: feedback and page comments stay in the portal's `feedback` table, and "In backlog" is only a status label. No step connects an item to a GitHub issue or to a Claude Code session.

## How it works today

- Everyone signed in sends feedback (message box or page comment tool). Administrators read all of it on the Feedback page, change the status (New, In review, In backlog, Closed), and add a note with each change (Task 7, R1 to R8).
- The backlog is GitHub Issues on caswj-admin/caswj-portal (private repository; docs/backlog.md).
- Development happens in Claude Code sessions that Dillon starts. A session can read the dev database read-only without approval. It has no access to production, and production will hold the real feedback once the portal goes live.
- Every change to a feedback row is already kept in the change history (audit trigger on `feedback`).

## Proposed approach

No new connection to GitHub or to Claude. The administrator copies a prepared handoff text from the feedback item and pastes it into a Claude Code session. The session opens the GitHub issue (or fixes the problem through the usual three checkpoints) and returns the issue number. The administrator records the number on the item. This works the same on dev and production. It never gives a development session access to production data.

## Acceptance criteria

1. Each feedback item in the administrator list has a **Copy for developer** button. It copies a plain text handoff to the clipboard and confirms with "Copied" (busy and problem states per docs/loading-feedback.md; if the clipboard is refused, the text is shown in a box to select by hand).
2. The handoff text holds: the feedback reference (short ID), the kind (message, or page comment with Fix or Feedback), the page path, the element label for a page comment, the release version, the date sent, the message body, and the administrator notes in the thread. It does **not** hold the sender's name or email (see decision 3 for the picked text).
3. The handoff text starts with one line telling the session what to do, e.g. "Portal feedback for development. Propose criteria or open a backlog issue; follow CLAUDE.md." Nothing in the text grants approval. The three checkpoints still apply.
4. Administrators can record a GitHub issue number on an item (a whole number, 1 or more), change it, or clear it. Only administrators can set it, enforced in the database. The change is kept in the change history.
5. When an item has an issue number, the administrator list shows it as a link, "Issue #12", to that issue on GitHub (deep teal, underlined). The list can be filtered to "Has issue" and "No issue".
6. Recording an issue number does not change the status by itself, and changing the status does not need an issue number.
7. The sender does not see the issue number or link (see decision 4).
8. A short routine is written in docs/backlog.md ("From the Feedback page"), covering: copy, paste into a session, the session opens the issue or proposes criteria and replies with the number, the administrator records it and sets the status with a note. When an issue is closed, the session that closed it lists the linked feedback references so the administrator can close those items with a note.
9. Nothing else changes: who can send, read, reply, and change the status stays as in Task 7. WJYT rules unchanged (feedback has no youth records).

## Automated tests

- Database: an administrator sets, changes, and clears an issue number; a non-administrator (sender, AO leader, CASWJ staff) is refused; 0 and negative numbers are refused; the change appears in the change history; status unchanged by setting the number.
- App: the handoff text for a message and for a page comment contains each field in criterion 2 and never the sender's name or email; text with line breaks and quotation marks comes through unchanged.
- Existing feedback, page comment, and reply tests still pass. Typecheck and build pass.

## Browser checks (localhost against dev, as administrator)

- Copy for developer on a message and on a page comment; paste into a text editor and compare with the item.
- Record, change, and clear an issue number; the link opens the right issue; the filters work; status unchanged.
- Sender's view (Dillon signs in as a sample person, only if wanted): no issue number shown.

## Build plan

- One migration: add `issue_number` (whole number, null allowed, 1 or more) to `feedback`, and an administrator-only database function to set or clear it. The dry run should show this migration only.
- Feedback page: the button, the issue field, the link, the filter. Shared rules in lib/feedback.ts. Docs: data dictionary, permissions matrix, decision log, backlog.md routine, handoff.
- Version 0.18.0 (planned as 0.12.0 when drafted on an out-of-date copy; main was already at 0.17.1). Production needs the migration at ship time, with its own dry run.

## Open decisions (proposed answer for each)

1. Copy a handoff text, or let the portal open GitHub issues itself? Proposed: copy for now. Having the portal create issues needs a GitHub key stored in Vercel and a new outside connection, and it would send feedback text to GitHub without a person reading it first. Revisit later as a backlog issue if copying turns out to be too slow.
2. One issue number per item, or several? Proposed: one. Several items can share the same issue number.
3. Include the picked text from a page comment (the words on the page that were clicked, which can include names; Task 7 decision 12)? Proposed: no. The element label and page path are enough to find it, and a session can open the page on dev. The administrator can add the text by hand if it is needed.
4. Should senders see the issue link? Proposed: no. The repository is private, so the link would not open for them. The administrator's note with the status change ("In backlog: tracked for the next release") tells them what happened.
5. Does this wait for production, or ship with the next push? Proposed: build it with the next batch and push it with 0.11.1, which is waiting on main. (Correction 2026-11-11: 0.11.1 had already shipped; the draft was written from an out-of-date local copy. Ships with the next push instead.)
6. Should a scheduled Claude routine also review new feedback each week and propose triage (no changes without approval)? Proposed: not now. It could read only dev, not production. Add it as a backlog issue labeled `later`.

## Results (2026-11-11)

- Dev: dry run showed only 20261112000005_feedback_issue_number.sql (no seeds, no roles); applied. Read-only check: 31 of 31 migrations match; issue_number is an integer with the 1-or-more check; set_feedback_issue runs as the caller and only signed-in users can call it; feedback keeps its audit and View-as guard triggers; 0 items had an issue number.
- Tests: 273 database (5 new, tests/db/feedback-issue.test.mjs) and 110 app (8 new, tests/app/feedback-handoff.test.ts) pass; typecheck and build pass.
- Browser, as administrator on localhost:3004 against dev:
  - Copy for developer on a message: "Copied FB-b887cf4b" shown.
  - Clipboard blocked on purpose for a page comment: the text appeared in a box, all of it selected. It held each criterion 2 field and the administrator notes, with no sender name and none of the picked page text.
  - Issue: "#29" saved and shown as "Issue #29" linking to issue 29; status stayed Closed; no thread entry added. "0" refused with the problem message, typed value kept. Cleared again afterwards. Filters: Has issue and No issue each listed the right item.
  - Phone width (375 px): no sideways scroll; button 44 px tall.
- Fix found during the check: dates in the handoff text were UTC, so an evening item would show the next day; now Utah dates, with a test.
- Not checked: a real clipboard paste (the page cannot read the clipboard back; Dillon can paste one to confirm); the sender's view (covered by code: the link and field are only in the administrator list).
- 2026-11-11, after shipping: Dillon pasted a real handoff from production (FB-a0390574), confirming the clipboard copy. It showed "Part of the page: Part of the page: …" because the comment tool names unrecognized parts "Part of the page"; the handoff line is now "Element:" (not pushed yet).
