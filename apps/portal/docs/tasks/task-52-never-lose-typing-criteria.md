# Step 20: Never lose typing (issue #52)

Status: Approved by Dillon at Checkpoint 1 on 2026-11-20, as written (including Claude's calls in Decisions 2). Database change: none. New package: none. Version: 0.38.0 (Claude's call). App code only, plus design and guide records.

## Scope decided by Dillon (2026-11-20, question window)

- Asked for on 2026-11-17 (issue #52): "I never want someone to lose anything they type or paste." Chosen as Step 20 on 2026-11-20.
- **Long-text boxes that save only on a button: a kept browser draft plus a leave warning.** Nothing is sent or saved until the person presses the button, as today.
- **Short-field forms that save only on a button: a leave warning only.** No browser copy.
- **The three autosaving boxes with no browser copy get one** (staff comments and replies, Board scoring recommendations, Organization profile Other channels). Board scoring also gets the leave warning it lacks.
- **Fishbone tool (public, no sign-in): a leave warning only** while a note is typed but not added. No browser copy.
- **Portal links ask too:** a confirm step (Leave / Stay) when a portal link or the browser Back button would leave a page with unsaved typing, not only the browser's own warning on close or reload.
- **Kept drafts expire after 7 days**, and are always cleared on sign-out and once the save is confirmed.
- Never autosaved, never kept (rule in issue #52 and this step): sign-in email and code, the reminder run key, search and filter boxes.

## What exists today (read 2026-11-20 from main bc2a6b0, 0.37.1)

- `components/AnswerField.tsx` is the model: saves 1.2 s after typing stops and on leaving the box; keeps typing in this browser (`localStorage`, key prefix `caswj-report-draft:`) until the server confirms; restores it on the next visit with "Restored typing you had not saved"; warns before closing or reloading; Retry on a failed save; version conflict choice. `components/ReportEntry.tsx` and `components/ItemDetails.tsx` work the same way.
- `components/Sidebar.tsx` clears every `caswj-report-draft:` key on sign-out.
- `components/CommentThreads.tsx` and `components/ChannelsField.tsx` autosave and warn on close, but keep no browser copy. `components/ScoringPanel.tsx` autosaves with Retry, but keeps no copy and gives no warning.
- Every other form saves only when its button is pressed and has no draft and no warning. No form today warns on a portal link (the browser warning does not fire for links inside the portal).
- Fishbone tool: writes straight to the database on leaving a box or pressing Enter; a note being typed lives only in memory.

## Part A: one shared piece for kept drafts and leave warnings

1. One small client helper (a React hook plus a wrapper for server-action forms) gives any form: a browser copy of its text fields while they differ from what the page loaded, a "Restored typing you had not sent" notice with a **Discard** button, and the leave warning. No new package. AnswerField, ReportEntry and ItemDetails keep their own code in this step (it works and is tested); only their leave warnings join the shared portal-link check in Part D.
2. Browser copies use the existing `caswj-report-draft:` prefix, so sign-out already clears them. Each key also names the signed-in person, so a copy is only ever restored for the person who typed it.
3. Each copy records when it was saved. A copy older than 7 days is deleted the next time any portal page loads, without being restored.
4. A copy is deleted when the server confirms the save (the page returns without a problem, or the redirect after saving happens), and when the person presses Discard.
5. If the browser blocks storage (some private windows), the form still works and the leave warning still works; only the restore is lost. No message is shown for this, as today.
6. A refusal from the server (for example a required field missing) keeps the copy and the typed text on screen.
7. Autosave never replaces submit, approve or finalize: kept drafts never send anything. Pressing the button is still the only way to save, send or submit.

## Part B: which boxes get what

Kept browser draft plus leave warning (long text saved only by a button):

| Page | Box |
| --- | --- |
| Feedback | message; reply; status note (admin) |
| Page comment tool (every page) | comment |
| Board meetings, one meeting | minutes; agenda item details; meeting notes (also on the new-meeting form) |
| Board results | board feedback |
| Report years | question prompt |
| Metrics | definition; formula; version reason |
| Profiles | bio; why the arts; day job; fun fact |
| Person | mailing address |
| Calendar event (new and edit) | notes |
| Venues | setup notes |
| My reminders | note |
| Send a reminder | note |
| Reminder settings | dev test list |
| Reason boxes (remove item, reopen report, amend budget, launch step) | reason |

Browser copy added to boxes that already autosave: staff comments and replies (annual report and Board screen), Board scoring recommendations (also gets the leave warning), Organization profile Other channels.

Leave warning only (short fields saved only by a button): every other form in the inventory with text, date, number or URL fields, including Reporting add item and productions, enrollment ZIP rows, prior report link, photo photographer and caption, check-in and report reasons, Report years dates and question details, Board results percent and finalize reason, Periods, meeting dates, documents, motions and action items, Finance forms, Roles, Budgets, Onboarding setup, Venues, Calendar settings, import notes and remove reason, People register, Person edit, People bulk, Profiles withdraw reason, Feedback issue number, Organization documents name. A form warns only when something in it was changed.

Fishbone tool: leave warning only, while a note (add or edit) or a problem, title or bone name is typed but not yet saved.

No change: sign-in email and code, run key, search and filter boxes, month and year pickers, file pickers (a chosen file is not typing), and the read-only feedback handoff copy box.

The builder checks this list against the code again before starting and adds any text box it missed to the right row, saying so in the checkpoint report.

## Part C: what the person sees

1. Restored copy: a line above the form, "Restored typing you had not sent, from [time]. Press [button name] to save it." with a **Discard** button (BTN-02 secondary, small). For the boxes that autosave, the line stays as AnswerField's: "Restored typing you had not saved. It is being saved now."
2. Leave warning on close or reload: the browser's own message (wording cannot be changed).
3. Leave warning on a portal link or Back: a confirm panel, "Leave this page? What you typed has not been saved." with **Stay** (primary, focused first) and **Leave** (secondary). Esc means Stay. Keyboard focus returns to where it was on Stay. A new style, **DLG-01 Leave confirm** (Proposed), built on the approved MSG-04 confirmation look and the brand button styles; shown on the Style Guide page for Dillon's review.
4. Leave confirm does not appear after a form's own button is pressed (the save is under way), or when nothing was changed.

## Part D: portal links and Back

1. One listener in the signed-in layout catches clicks on portal links (sidebar, header, in-page links) while any form on the page has unsaved typing, and shows the DLG-01 confirm first. Links that open a new tab, and downloads, are not stopped.
2. The browser Back button on a page with unsaved typing shows the same confirm (by holding one history entry while the page is changed; released when the typing is saved or discarded).
3. AnswerField, ReportEntry, ItemDetails, CommentThreads, ChannelsField and ScoringPanel tell the same listener when they have unsaved typing, so report pages are covered too.
4. The fishbone tool has no portal menu; its warning is the browser's own on close or reload, plus Back.

## Decisions

1. Dillon (question window, 2026-11-20): kept draft plus warning for long text; warning only for short fields; browser copy for the three autosaving boxes; warning only for the fishbone tool; confirm on portal links too; 7-day expiry.
2. Claude's calls, which Dillon can change at Checkpoint 1: reason boxes count as long text (Part B); the copy is keyed to the person (A.2); a Discard button on restored copies (C.1); the DLG-01 style ID and wording (C.3); existing autosave components keep their own draft code (A.1); version 0.38.0.

## What could go wrong

- **Private text left on a shared computer.** Feedback, comments and minutes can hold sensitive wording, and a browser copy is plain text in that browser until it is saved, discarded, expires (7 days) or the person signs out. Someone who closes the tab without signing out on a shared computer leaves a copy. Mitigation: keys name the person, so another person who signs in never sees it; the 7-day expiry; sign-out clears it. The Privacy page should say that unsent typing is kept in the browser for up to 7 days; the wording is offered to Dillon at Checkpoint 3.
- **An old copy overwrites newer saved text.** On a form that edits an existing record (for example minutes), a restored copy from a stale visit could replace what someone else saved since. Mitigation: a copy is only restored if the record has not changed since the copy was made (the copy stores the record's last-updated time or version; otherwise the restore line says "This was changed by someone else since. Your copy:" and shows the text to copy, without filling the box).
- **A copy restored after a successful save.** If the redirect after saving is missed (for example the tab closes mid-save), the text may come back though it was saved. Discard handles it; the server's duplicate checks still apply.
- **The portal-link confirm blocks a navigation it should not**, or appears after a save. Covered by checks in the next section.
- **Back-button handling** is the most fragile part (browser history differs by browser). If it cannot be made reliable in Chrome, Safari and Firefox, the builder stops and asks Dillon whether to keep only link and close warnings.
- **Storage blocked** in some private windows: restore silently does nothing (as today).
- **Page weight**: one more client listener in the layout; no new package.

## How it will be checked, and as which roles

- Unit tests for the helper: copy saved while changed, removed on save and on Discard, ignored and deleted after 7 days, keyed to the person, not restored over a changed record, storage blocked.
- Playwright on the dev server against dev, as administrator: for each long-text box in Part B, type, reload, see the restore line and text; press the button, reload, no restore line. For a sample of short-field forms (Periods, Venues, Person edit, Calendar event): type, click a sidebar link, see DLG-01; Stay keeps the text, Leave navigates. Back button on the same pages. Close-tab warning checked by script (`beforeunload` handler present).
- Keyboard: DLG-01 opens with focus on Stay; Esc stays; Tab stays inside it; focus returns afterwards. Light and dark themes, 1280px and 375px.
- Sign-out clears every copy (script reads storage before and after).
- Non-administrator views, checked in the database and browser as sample people where no sign-in code is needed (otherwise as administrator with View as, and said so): an AO member on Feedback, the page comment tool and a check-in comment reply; a board reviewer on Board scoring.
- Fishbone tool on dev: type a note, reload, browser warning shown.
- Sign-in, run key and search boxes: no copy and no warning (script).
- `npm run test:app`, typecheck and the build pass. /code-review on the diff before Checkpoint 3. No migration, so no Checkpoint 2.
- Dillon's look on the dev site: one long-text box and one short-field form.

## After shipping

- Release row 0.38.0 on dev (production per #49).
- Help guides: offer at Checkpoint 3 (Getting started: restored typing and the leave confirm). If declined, note it in docs/session-handoff.md.
- Style Guide page: DLG-01 shown as Proposed, built in 0.38.0; docs/design-system.md row.
- docs/loading-feedback.md: a status row for kept drafts and leave warnings.
- Privacy page: offer the sentence about unsent typing kept in the browser for up to 7 days.
- Close issue #52 with the commit.
- Progress page republished from docs/progress.md.
