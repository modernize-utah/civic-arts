# Email reminders (Step 4): Checkpoint 1 answers

Applied to docs/tasks/task-email-reminders-criteria.md on 2026-11-15 (Decisions section there is now the source). Dillon's answers to the 9 open decisions in docs/tasks/task-email-reminders-criteria.md (on branch claude/draft-email-reminders), asked on 2026-11-12 while Step 1 waited on Vercel. Recorded only: nothing built, nothing pushed. The Step 4 session applies these to the criteria and shows Dillon the changed criteria for one Checkpoint 1 approval before any code.

1. Sending: "preferably something that doesn't cost anything". Read as: option A (Google Workspace SMTP from portal@wjarts.org with its own app password), which adds no new account or cost on the existing Workspace. One new mail package (for example nodemailer) still needs Dillon's approval at Checkpoint 1. Before build, confirm on Google's current pages that sending needs no extra cost and check the daily limit (unverified).
2. Daily run: a Vercel scheduled job calling a protected portal address with a narrowly scoped database function (as recommended).
3. Frequency: once a day (as recommended). Check the free plan's current scheduled-job limits before build.
4. Run time: early morning Utah time, fixed in UTC, accepting the one-hour daylight-saving shift (as recommended).
5. Starting recipients: none ticked. Nobody receives anything until an administrator ticks roles in settings (not the recommended starting ticks).
6. Repeat administrator sends: one per item per person per Utah day (as recommended).
7. Log retention: delete log lines after 1 year (as recommended). Add this to docs/retention-rules.md; Dillon approves that entry with the criteria.
8. Opting out, changed from the draft (scope change): people cannot turn off reminders that administrators set up, and cannot change administrator-level reminders. They can set up and remove their own personal reminders, and adjust how often their own reminders come "in some cases". Open for the Step 4 session to ask: which reminders allow a frequency change, and what personal reminders can be about. This replaces criterion-level "profile opt-out" and the unsubscribe question; it adds personal reminders, which makes the task larger (the session should offer a smaller first version). Not checked: whether any rule requires an opt-out for this kind of email.
9. Administrators: weekly summary only, unless a role they hold in an AO is ticked (as recommended).
