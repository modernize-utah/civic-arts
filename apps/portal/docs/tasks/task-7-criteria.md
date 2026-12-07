# Task 7: Feedback and version display

Status: Approved by Dillon 2026-11-05 (decisions 1 to 12, criteria 1 to 10, C1 to C8, R1 to R8). Built on branch claude/task-7-comment-tool; migrations 20261104000008, 20261105000002 and 20261105000003 applied to dev. Browser-checked on dev as Sample Test Chair (comment, reply) and as Dillon (New reply marker, status change with a note, closing, reply on a closed item). Merged to main (8b31664) and pushed 2026-11-05.

## Who and what

- Every signed-in person can send a request or feedback to CASWJ administrators or to the board, and see what they have sent and its status.
- System administrators read all feedback and change its status. Only administrators read feedback sent to the board (decision 1).
- The portal shows which release a person is using, keeps a release history, and attaches the release and page to every feedback item automatically.
- Phase 1 sends no emails or notifications about feedback (notifications are out of scope for Phase 1).

## Screens

1. Send feedback: choose who it is for (CASWJ administrators or the board) and write the message. The page it came from and the release are shown on the form and attached automatically. Reached from the Feedback page and from a link on every portal page that fills in that page.
2. My feedback: the person's own items with date, who it went to, status, page, and release.
3. All feedback (administrators): every item with filters for status and who it went to; open an item to read it and change its status (new, in review, closed).
4. Releases: the current release (version, build, and environment) and the history of earlier releases with date and a short plain-language summary of what changed.

## Acceptance criteria

1. Feedback is always saved as the signed-in person. Nobody can send it as someone else or set its status when sending (already enforced by the database from Task 3).
2. The page and release are attached by the portal, not typed by the person, and are shown on every saved item.
3. A person sees only their own feedback. Administrators see all. Other people, including AO leaders, cannot read someone else's feedback, through the screens or direct API calls.
4. Only administrators can change a status. Each change writes the history with who, what, and when, and the item shows its status history.
5. A message is required and has a length limit; an empty or too-long message is refused with a clear message, and the typed text is kept on the form.
6. Sending shows a clear confirmation. A refusal or failure never looks like success and keeps the text.
7. Release history: every release shown in the portal has a row with version, build, date, and summary. The footer version links to the Releases page. The version and build on screen match the deployed build.
8. Release rows are added only by administrators, as a deliberate step for each release, never automatically from a page visit.
9. No feedback field asks for youth names or records; the form says not to include personal details of participants.
10. Automated tests cover: feedback isolation between people, only administrators change status, page and release attached, and length checks. Each screen is checked by hand in the browser with sample people.

## Addition: page comment tool (requested by Dillon 2026-11-05, draft)

Dillon asked for a comment tool for the whole portal: switch it on, pick any part of the page (like the inspect tool in Chrome), and type a feedback item about it. Comments are logged into a backlog of fixes and items to consider.

### How it works

- A "Comment on this page" button sits in the sidebar on every portal page. Pressing it turns on pick mode: a banner says "Pick the part of the page you want to comment on. Press Esc to stop."
- In pick mode, the part of the page under the pointer gets an outline and a small label naming it (for example "Table: People" or "Button: Register"). Clicking picks it; nothing on the page reacts to that click. Keyboard: Tab moves between parts of the page, Enter picks, Esc leaves pick mode.
- After picking, a small panel opens beside it: what was picked, the page, a type (Fix or Feedback), and a message box. Send or Cancel.
- The comment saves the page address, the release, who wrote it, what was picked (its label, a short piece of its text, and a technical locator so it can be found again), and the screen width. No screenshot.
- Comments go into the same feedback list as Task 7, marked as page comments, so administrators triage them in one place with the status new, in review, closed. A comment can be marked "Added to backlog".
- Opening a comment from the list goes to its page and outlines the part that was picked, if it is still there.

### Acceptance criteria (comment tool)

C1. Every signed-in person can send page comments; the same isolation as criterion 3 applies (you see your own; administrators see all).
C2. Pick mode never triggers the page's own buttons, links, or forms. Leaving pick mode (Esc or the banner's Stop button) restores the page exactly.
C3. Pick mode works with the keyboard alone, and the outline meets the focus contrast rule.
C4. What was picked is stored as plain text and a locator; never form values typed on the page, and never anything from a password or code field. The portal does not record what is inside input fields.
C5. The picked text snippet is limited (proposed 200 characters) and the message follows criterion 5.
C6. Administrators can filter the feedback list to page comments and by type, and open a comment to see its page with the part outlined.
C7. Works on phone width: tapping picks; the panel fills the bottom of the screen.
C8. Automated tests: comment isolation, only administrators change status, locator and snippet saved, no input values captured.

### Decisions (comment tool), answered by Dillon 2026-11-05

7. Who can use it: everyone signed in. Confirmed.
8. Types: **Fix** and **Feedback** (Dillon changed "To consider" to "Feedback"). Confirmed.
9. "In backlog" is a fourth status after new and in review. Confirmed.
10. Not on public pages (sign-in, privacy). Confirmed.
11. Keep the picked text, including names shown on the page. Confirmed; Phase 1 has sample names only, and this is looked at again before real records.
12. Position-based locator is acceptable for a review tool; the saved label and text are the backup. Confirmed.

The comment tool criteria C1 to C8 are still part of the Task 7 draft, which waits on decisions 1 to 6 above.

### Prototype status (2026-11-05)

Update later on 2026-11-05: with Dillon’s OK, migrations 20261104000008 (last-administrator fix) and 20261105000002 (page comments, types now Fix and Feedback) were applied to dev. A sample comment sent as Sample Test Chair from the People page saved and shows in that person’s feedback list with its target and "Show it on the page" link.


Built on local branch claude/task-7-comment-tool (commit 22c2232, on top of main dd227d7 and the Task 7 prototype fbe318e, which also carries the last-administrator fix 06ed04f). Migration 20261105000002 adds the comment fields; it is not applied to any database, so sending a comment on dev is refused ("Something went wrong") until it is. Checked in the browser against dev: pick mode with the mouse, Tab and Enter, Esc, tap on phone width; clicking a link or button in pick mode does not trigger it; the panel keeps typed text after a refusal; "Show it on the page" outlines the saved part. Not checked: a comment actually saved and listed (needs the migration). Styles marked proposed.

## Addition: replies on a feedback item (decisions 2 and 3)

Each feedback item gets a short thread under it. The sender can add to their item while it is not closed. Administrators can reply, and can add a note when they change the status. Phase 1 sends no notification: people see replies when they open the Feedback page.

### Acceptance criteria (replies)

R1. The sender can add a reply to their own item while its status is new, in review, or in backlog. Once it is closed, the sender cannot add more; the form is replaced by "This item is closed."
R2. Administrators can reply to any item, closed or not.
R3. When an administrator changes the status, they can add a note in the same step. The note shows in the thread with the status change ("Status changed to In backlog: ..."). A status change without a note still shows in the thread.
R4. Replies are read only by the sender and administrators. Nobody else, including AO leaders and board reviewers, can read them, through the screens or direct API calls.
R5. A reply cannot be edited or deleted once sent, and is always saved as the signed-in person. Every reply writes the history.
R6. A reply is required and limited (proposed 2,000 characters); an empty or too-long reply is refused with a clear message, and the typed text is kept.
R7. A sender's reply does not change the status. Administrators see which items have a reply from the sender that is newer than the last administrator reply ("New reply" marker in the list).
R8. Automated tests cover: sender can reply while open and not after closed, other people cannot read or reply, administrators can reply to anything, no edits or deletes, status note saved with the change, length checks.

## Out of scope

Email or other notifications, attachments or screenshots, board review workflows (Phase 4), and the Open board permissions.

## Decisions (feedback), answered by Dillon 2026-11-05

1. Feedback sent to the board is read by administrators only. Confirmed.
2. The sender can add comments to their feedback while it is not closed (Dillon changed the proposal of one message per item). See replies, R1 to R8.
3. Administrators can write a reply the sender sees, including a note with each status change. Confirmed.
4. Message length limit 4,000 characters. Confirmed (already applied to dev).
5. Version history on screen means the Releases page plus the version in the footer. Confirmed.
6. Release summaries are written by the developer when a release is made and reviewed by Dillon in the release step (Task 8). Confirmed.
