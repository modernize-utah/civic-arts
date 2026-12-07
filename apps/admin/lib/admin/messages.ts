// Plain-language results for admin actions, shown after a save. Codes travel in the address bar (?msg=).

import { ITEM_PROBLEMS } from "../reporting/items-format.ts";
import { ENROLLMENT_PROBLEMS } from "../reporting/enrollment-format.ts";
import { BUDGET_PROBLEMS } from "../finance/budget-format.ts";
import { VOLUNTEER_PROBLEMS } from "../volunteers/volunteer-format.ts";
import { MEETING_PROBLEMS } from "../meetings/format.ts";

// done: a finished submit or approval; the message shows the drawn check (design fixes 2, C.4).
export const MESSAGES: Record<string, { tone: "info" | "problem"; text: string; done?: boolean }> = {
  saved: { tone: "info", text: "Saved." },
  "contact-saved": { tone: "info", text: "Contact details saved." },
  "profile-saved": { tone: "info", text: "Profile saved." },
  "photo-removed": { tone: "info", text: "Photo removed." },
  "photo-approved": { tone: "info", text: "Photo approved. Everyone signed in can see it now." },
  "photo-declined": { tone: "info", text: "Photo declined. They see your reason on their profile." },
  "profiles-cleared": { tone: "info", text: "Profiles of people who left more than 30 days ago are cleared." },
  "profile-invalid": { tone: "problem", text: "Not saved. One of the answers is longer than allowed." },
  "contact-invalid": {
    tone: "problem",
    text: "Not saved. Check that the other email is a full email address, the phone is under 40 characters, and the address is under 300.",
  },
  registered: { tone: "info", text: "Person registered." },
  "access-granted": { tone: "info", text: "Portal access granted. They can now sign in with a code." },
  "access-revoked": { tone: "info", text: "Portal access revoked. They have been signed out and cannot get a code." },
  "access-restored": { tone: "info", text: "Portal access restored. They can sign in with a code again." },
  "membership-added": { tone: "info", text: "Membership added." },
  "membership-ended": { tone: "info", text: "End date saved. Access through this membership stops after that day." },
  suspended: { tone: "info", text: "Membership suspended. It stops working on their next page load." },
  reactivated: { tone: "info", text: "Membership reactivated." },
  "role-saved": { tone: "info", text: "Role saved. Changes apply to everyone with this role on their next page load." },
  "position-added": { tone: "info", text: "Position added." },
  "position-ended": { tone: "info", text: "End date saved for the position." },
  "group-added": { tone: "info", text: "Group added. Its items are now on this person's checklist." },
  "group-removed": {
    tone: "info",
    text: "Group removed. Items that came only from that group and were never done came off the checklist.",
  },
  "item-done": { tone: "info", text: "Marked done." },
  "item-undone": { tone: "info", text: "Check undone. The original stays in the history." },
  "item-added": { tone: "info", text: "Item added to this person's checklist." },
  "item-removed": { tone: "info", text: "Item taken off this person's checklist." },
  "group-saved": {
    tone: "info",
    text: "Group saved. New checklists use it; existing checklists are not changed.",
  },
  "items-saved": { tone: "info", text: "Item saved." },
  "positions-saved": { tone: "info", text: "Position saved." },
  "already-there": { tone: "problem", text: "Not saved. That is already there." },
  "future-date": { tone: "problem", text: "Not saved. The date done cannot be in the future." },
  "not-on-checklist": {
    tone: "problem",
    text: "Not saved. That item is not on this person's checklist. Add it first.",
  },
  "automatic-item": {
    tone: "problem",
    text: "Not saved. Portal access granted is checked automatically from the person's portal access.",
  },
  "duplicate-item": { tone: "problem", text: "Not saved. The same item is in the list twice." },
  "admin-only": { tone: "problem", text: "Only administrators can open that page." },
  "not-allowed": { tone: "problem", text: "Not saved. You are not allowed to make that change." },
  conflict: {
    tone: "problem",
    text: "Not saved. This was changed by someone else. Reload to see the latest, then try again.",
  },
  "last-admin": {
    tone: "problem",
    text: "Not saved. At least one system administrator must stay active, with no end date, not suspended, and not revoked.",
  },
  duplicate: { tone: "problem", text: "Not saved. That email is already registered." },
  invalid: { tone: "problem", text: "Not saved. Something is missing or not valid. Check the form and try again." },
  "end-before-start": { tone: "problem", text: "Not saved. The end date cannot be before the start date." },
  failed: { tone: "problem", text: "Not saved. Something went wrong. Please try again." },
  "feedback-sent": { tone: "info", text: "Thank you. Your feedback was sent." },
  "feedback-empty": { tone: "problem", text: "Not sent. Please write a message first." },
  "feedback-too-long": { tone: "problem", text: "Not sent. The message is longer than 4,000 characters." },
  "status-saved": { tone: "info", text: "Status saved." },
  "reply-sent": { tone: "info", text: "Reply sent." },
  "reply-empty": { tone: "problem", text: "Not sent. Please write a reply first." },
  "reply-too-long": { tone: "problem", text: "Not sent. The reply is longer than 2,000 characters." },
  "note-saved": { tone: "info", text: "The status did not change. Your note was added." },
  "import-reopened": {
    tone: "info",
    text: "This file already has an unfinished preview, so it was reopened. Save it or cancel it.",
  },
  "import-committed": { tone: "info", text: "Import saved. The counts and any rows that were not added are below." },
  "import-failed": {
    tone: "problem",
    text: "Not imported. Saving failed, so nothing from this file was kept. The reason is below. You can try the same file again.",
  },
  "import-cancelled": { tone: "info", text: "Preview cancelled. Nothing was saved. The same file can be tried again." },
  "import-not-open": { tone: "problem", text: "Not saved. This import is no longer an open preview. It may have been saved or cancelled already." },
  "no-change": { tone: "info", text: "Nothing changed. The status is already that, and there was no note." },
  "issue-saved": { tone: "info", text: "Issue number saved." },
  "issue-cleared": { tone: "info", text: "Issue number cleared." },
  "issue-no-change": { tone: "info", text: "Nothing changed. The issue number is already that." },
  "issue-invalid": { tone: "problem", text: "Not saved. The issue number must be a whole number, 1 or more. Leave it empty to clear it." },
  "period-added": { tone: "info", text: "Period added." },
  "period-saved": { tone: "info", text: "Period saved." },
  "period-archived": { tone: "info", text: "Period archived. It stays in the list and its history is kept." },
  "period-restored": { tone: "info", text: "Period restored." },
  "period-year-exists": { tone: "problem", text: "Not saved. That year is already on the list. Restore it if it is archived." },
  "period-dates": {
    tone: "problem",
    text: "Not saved. A calendar year runs January 1 to December 31, and a fiscal year July 1 to June 30.",
  },
  "period-owner": { tone: "problem", text: "Not saved. A season belongs to one organization. Choose the organization." },
  "season-overlap": {
    tone: "problem",
    text: "Not saved. Those dates overlap another season of the same organization, including archived ones.",
  },
  "inactive-org": { tone: "problem", text: "Not saved. That organization is not active." },
  "metric-added": { tone: "info", text: "Metric added at version 1." },
  "metric-saved": { tone: "info", text: "Saved. The meaning did not change, so the version stays the same." },
  "metric-version-added": { tone: "info", text: "New version saved. Earlier versions stay below and keep their numbers." },
  "metric-retired": { tone: "info", text: "Metric retired. It stays in the catalog and its versions are kept." },
  "metric-restored": { tone: "info", text: "Metric restored." },
  "metric-name-exists": { tone: "problem", text: "Not saved. A metric with that name is already in the catalog." },
  "metric-reason-required": { tone: "problem", text: "Not saved. Say why the meaning is changing." },
  "metric-effective-required": { tone: "problem", text: "Not saved. Choose the date the new meaning takes effect." },
  "report-submitted": { tone: "info", text: "Report submitted. Its numbers are now read-only.", done: true },
  "report-already-submitted": { tone: "problem", text: "Not submitted again. This report was already submitted." },
  "report-reopened": { tone: "info", text: "Report reopened. Its numbers can be changed again, and the reason is in the history." },
  "report-reason-required": { tone: "problem", text: "Not reopened. Say why the report is being reopened." },
  "report-not-submitted": { tone: "problem", text: "Not reopened. This report is not submitted." },
  // Task 4.1: monthly check-ins.
  "checkin-submitted": { tone: "info", text: "Check-in submitted. It is now read-only. Thank you.", done: true },
  "checkin-already-submitted": { tone: "problem", text: "Not submitted again. This check-in was already submitted." },
  "checkin-photographer-missing": { tone: "problem", text: "Not done. Every photo needs the photographer's name first." },
  "checkin-empty-answers": { tone: "problem", text: "Not submitted. Some questions have no answer. Confirm that you want to submit anyway." },
  "checkin-reopened": { tone: "info", text: "Check-in reopened. It can be changed again, and the reason is in the history." },
  // Tasks 4.2 and 4.3: the annual report.
  "section-approved": { tone: "info", text: "Section approved and locked." },
  "section-unlocked": { tone: "info", text: "Section unlocked. It is a draft again, and both steps are in the history." },
  "section-answers-missing": { tone: "problem", text: "Not approved. Answer every required question in this section first." },
  "section-already-approved": { tone: "problem", text: "Already approved." },
  "section-not-approved": { tone: "problem", text: "Not unlocked. This section is not approved." },
  "annual-submitted": { tone: "info", text: "Annual report submitted. It is now read-only. Thank you.", done: true },
  "annual-already-submitted": { tone: "problem", text: "Not done. This report has been submitted, so it is read-only." },
  "annual-closed": { tone: "problem", text: "Not done. The report closed at its deadline. Only a CASWJ administrator can reopen it." },
  "annual-not-open": { tone: "problem", text: "Not done. The report is not open for answers yet." },
  "annual-sections-not-approved": { tone: "problem", text: "Not submitted. Every section must be approved first." },
  "annual-reopened": { tone: "info", text: "Report reopened for this organization. The reason is in the history." },
  "annual-nothing-to-reopen": { tone: "problem", text: "Not reopened. This report is open already." },
  "annual-bad-url": { tone: "problem", text: "Not saved. Use a full link that starts with https://." },
  "year-saved": { tone: "info", text: "Report year saved." },
  "year-dates-order": { tone: "problem", text: "Not saved. Opens must be before the Deadline." },
  "year-board-order": { tone: "problem", text: "Not saved. The board review must start before it ends." },
  "form-saved": { tone: "info", text: "Finance form saved." },
  "form-invalid": { tone: "problem", text: "Not saved. Give the form a name (up to 80 characters) and an address that starts with https://docs.google.com/forms/." },
  "form-icon": { tone: "problem", text: "Not saved. Choose one of the icons in the list." },
  "form-conflict": { tone: "problem", text: "Not saved. Someone else changed this form first. Your changes were not kept; the form below shows theirs." },
  "question-saved": { tone: "info", text: "Question saved. If anyone had answered it, their answer keeps the wording they answered." },
  // View as (issue #22).
  "view-as-read-only": { tone: "problem", text: "Not saved. You are viewing the portal as someone else, read only." },
  "view-as-started": { tone: "info", text: "You are now viewing the portal as someone else. Use Stop viewing in the banner to go back." },
  "view-as-stopped": { tone: "info", text: "Stopped viewing. You are back to your own access." },
  "view-as-admin-role": { tone: "problem", text: "Not started. Administrator roles cannot be viewed as." },
  "view-as-bad-org": { tone: "problem", text: "Not started. Choose CASWJ for a CASWJ role, or an artistic organization for an AO role." },
  "view-as-bad-position": { tone: "problem", text: "Not started. Chair or Vice Chair applies to artistic organizations only." },
  "view-as-bad-person": { tone: "problem", text: "Not started. That person has no current portal access, or is an administrator." },
  // Tasks 4.4 to 4.6: staff review, board review, and final reports.
  "review-ready": { tone: "info", text: "Marked ready for the Board. It shows on Board review once the board review window opens." },
  "review-not-ready": { tone: "info", text: "No longer marked ready for the Board." },
  "review-window-open": { tone: "problem", text: "Not changed. The board review window has opened, so this report stays ready for the Board." },
  "review-not-submitted": { tone: "problem", text: "Not changed. This report has not been submitted." },
  "board-results-saved": { tone: "info", text: "The Board's feedback and funding percentage are saved." },
  "board-bad-percent": { tone: "problem", text: "Not saved. Enter a funding percentage from 0 to 100." },
  "board-too-long": { tone: "problem", text: "Not saved. The feedback is longer than 6,000 characters." },
  "final-done": { tone: "info", text: "Report finalized, and its PDF is ready." },
  "final-done-no-pdf": { tone: "problem", text: "Report finalized, but the PDF could not be made. Use Make the PDF to try again." },
  "final-pdf-done": { tone: "info", text: "PDF made." },
  "final-pdf-failed": { tone: "problem", text: "The PDF could not be made. Try again in a moment." },
  "final-too-early": { tone: "problem", text: "Not finalized. Reports can be finalized on or after the finalized date set on Report years." },
  "final-reason-required": { tone: "problem", text: "Not done. Give a reason for the amendment." },
  "question-invalid": { tone: "problem", text: "Not saved. Check the key, section, wording, and answer type." },
  "metric-entry-frequency": { tone: "problem", text: "Not saved. Only per-period or monthly numbers can be typed on the Reporting page. Choose another way the number gets in, or change the frequency." },
  "metric-formula-required": { tone: "problem", text: "Not saved. A calculated metric needs its formula in plain words." },
  // Task 2.4: events, rehearsals, productions, venues.
  ...Object.fromEntries(Object.entries(ITEM_PROBLEMS).map(([k, text]) => [`program-${k}`, { tone: "problem" as const, text }])),
  "program-missing": { tone: "problem", text: "Not added. Fill in the date, the name, and the type." },
  "program-added": { tone: "info", text: "Added. Its counts save on their own as you type." },
  "program-cancelled": { tone: "info", text: "Marked Cancelled. It stays on the list but does not count as an activity." },
  "program-restored": { tone: "info", text: "No longer cancelled. Its counts can be entered again." },
  "program-removed": { tone: "info", text: "Removed. It is off the lists and counts, and stays in the history with the reason." },
  "production-added": { tone: "info", text: "Production added." },
  "production-renamed": { tone: "info", text: "Production renamed." },
  "production-removed": { tone: "info", text: "Production removed. Items linked to it keep its name." },
  "venue-added": { tone: "info", text: "Venue added." },
  "launch-ticked": { tone: "info", text: "Step ticked. Your name and today's date are kept with it." },
  "launch-announced": { tone: "info", text: "Announcement recorded. Everyone on the sign-in list now has today as their invited date. No email was sent." },
  "launch-unticked": { tone: "info", text: "Step unticked. The reason is kept in the history." },
  "launch-already": { tone: "problem", text: "Not saved. Someone already ticked that step. The page now shows who." },
  "launch-not-ticked": { tone: "problem", text: "Not saved. That step is not ticked, so there is nothing to untick." },
  "launch-reason": { tone: "problem", text: "Not saved. Give a reason for unticking (up to 500 characters)." },
  "venue-saved": { tone: "info", text: "Venue saved." },
  "venue-retired": { tone: "info", text: "Venue retired. It stays on past events but cannot be chosen for new ones." },
  "venue-restored": { tone: "info", text: "Venue restored." },
  "venue-name-exists": { tone: "problem", text: "Not saved. A venue with that name is already on the list." },
  "setup-added": { tone: "info", text: "Setup added." },
  "setup-saved": { tone: "info", text: "Setup saved. Events that already have a capacity keep it." },
  "setup-retired": { tone: "info", text: "Setup retired. It stays on past events but cannot be chosen for new ones." },
  "setup-restored": { tone: "info", text: "Setup restored." },
  "setup-name-exists": { tone: "problem", text: "Not saved. This venue already has a setup with that name." },
  "setup-invalid": {
    tone: "problem",
    text: "Not saved. A setup needs a name (up to 80 characters) and a capacity (a whole number, 0 or more). Notes can be up to 500 characters.",
  },
  // Task 2.4b: enrollment counts.
  ...Object.fromEntries(Object.entries(ENROLLMENT_PROBLEMS).map(([k, text]) => [`enrollment-${k}`, { tone: "problem" as const, text }])),
  "enrollment-counted": { tone: "info", text: "Enrollment counts saved from the file. The earlier counts are in each count's history." },
  "enrollment-zip-added": { tone: "info", text: "ZIP code added." },
  "enrollment-zip-invalid": { tone: "problem", text: "Not added. Enter a 5-digit ZIP code and a count." },
  "enrollment-copied": { tone: "info", text: "Copied into the participant numbers above." },
  "enrollment-copy-missing": { tone: "problem", text: "Not copied. Enter both enrolled resident counts first." },
  "enrollment-copy-conflict": { tone: "problem", text: "Not copied. Someone changed the participant numbers since this page loaded. Reload and try again." },
  // Task 2.6: budgets and actuals.
  ...Object.fromEntries(Object.entries(BUDGET_PROBLEMS).map(([k, text]) => [`budget-${k}`, { tone: "problem" as const, text }])),
  "budget-imported": { tone: "info", text: "Imported. These are now the current Projected and Actual figures; the earlier import is in the history." },
  "budget-approved": { tone: "info", text: "Approval recorded. Later imports will not change the approved budget.", done: true },
  "budget-amended": { tone: "info", text: "Amendment recorded as a new version. The earlier versions are in the history." },
  "budget-amend-amount": { tone: "problem", text: "Not saved. Each amount must be a number of dollars and cents, 0 or more, or empty." },
  // Task 2.7: volunteer hours.
  ...Object.fromEntries(Object.entries(VOLUNTEER_PROBLEMS).map(([k, text]) => [`volunteer-${k}`, { tone: "problem" as const, text }])),
  "volunteer-imported": { tone: "info", text: "Imported. These entries are now the year's hours for each organization in the file; earlier imports are in the history." },
  // Task 5.1: board meetings.
  "meeting-added": { tone: "info", text: "Meeting added." },
  "meeting-saved": { tone: "info", text: "Meeting saved." },
  "meeting-cancelled": { tone: "info", text: "Meeting cancelled. It stays in the list, marked Cancelled." },
  "meeting-restored": { tone: "info", text: "Meeting restored." },
  "meeting-item-saved": { tone: "info", text: "Agenda item saved." },
  "meeting-item-removed": { tone: "info", text: "Agenda item removed. It stays in the history." },
  "meeting-document-added": { tone: "info", text: "Document link added." },
  "meeting-document-removed": { tone: "info", text: "Document link removed. It stays in the history." },
  "meeting-agenda-approved": { tone: "info", text: "Agenda approved. The agenda and its documents are locked.", done: true },
  "meeting-agenda-reopened": { tone: "info", text: "Agenda reopened. The reason is in the approval history." },
  "meeting-minutes-saved": { tone: "info", text: "Minutes saved as a new version." },
  "meeting-minutes-approved": { tone: "info", text: "Vote recorded: the motion passed. The minutes are approved and locked.", done: true },
  "meeting-vote-failed": { tone: "info", text: "Vote recorded: the motion failed. The minutes stay a draft; the vote is in the approval history." },
  "meeting-minutes-reopened": { tone: "info", text: "Minutes reopened. The approved version stays in the history." },
  "meeting-action-saved": { tone: "info", text: "Action item saved." },
  "meeting-action-removed": { tone: "info", text: "Action item removed. It stays in the history." },
  "meeting-action-done": { tone: "info", text: "Action item marked done." },
  "meeting-action-reopened": { tone: "info", text: "Action item opened again." },
  // Email reminders Part 1.
  "reminder-settings-saved": { tone: "info", text: "Reminder settings saved.", done: true },
  "reminder-ticks-saved": { tone: "info", text: "Reminder emails for this role saved.", done: true },
  "reminder-bad-email": { tone: "problem", text: "One of the test list addresses is not an email address." },
  "reminder-note-long": { tone: "problem", text: "The note is too long. Keep it to 500 characters." },
  "reminder-sent": { tone: "info", text: "Reminder sent. Each email is in the log below.", done: true },
  "reminder-some-failed": { tone: "problem", text: "Some reminder emails could not be sent. The reason is in the log below, with a Retry button." },
  "reminder-none-sent": { tone: "info", text: "No email was sent. The log below says why for each person." },
  "reminder-not-failed": { tone: "problem", text: "Only a failed email can be retried." },
  "reminder-already-retried": { tone: "problem", text: "This email has already been retried once." },
  "reminder-not-recipient": { tone: "problem", text: "This person no longer gets this reminder, so it was not sent again." },
  "reminder-paused": { tone: "problem", text: "Reminder emails are paused or this type is off, so nothing was sent." },
  "reminder-retried": { tone: "info", text: "Email sent again.", done: true },
  "reminder-retry-failed": { tone: "problem", text: "The retry failed too. The reason is in the log below." },
  "reminder-retry-skipped": { tone: "info", text: "The retry was skipped on dev: that address is not on the test list." },
  "reminder-too-many-tests": { tone: "problem", text: "That is 5 test emails today. Try again tomorrow." },
  "reminder-test-sent": { tone: "info", text: "Test email sent to your sign-in address. It is in the log below.", done: true },
  "reminder-test-failed": { tone: "problem", text: "The test email could not be sent. The reason is in the log below." },
  "reminder-test-skipped": { tone: "problem", text: "The test email was not sent: on dev, your address must be on the dev test list in Reminder settings." },
  "reminder-gone": { tone: "problem", text: "The person has removed this reminder, it is paused, or the item is done, so it was not sent again." },
  // Email reminders Part 2: My reminders.
  "my-reminder-added": { tone: "info", text: "Reminder added.", done: true },
  "my-reminder-saved": { tone: "info", text: "Reminder saved.", done: true },
  "my-reminder-removed": { tone: "info", text: "Reminder removed.", done: true },
  "my-reminder-not-visible": { tone: "problem", text: "You cannot see that item right now, or it is already done, so no reminder was added." },
  "my-reminder-too-many": { tone: "problem", text: "You have 20 reminders. Remove one before adding another." },
  "my-reminder-note-long": { tone: "problem", text: "The note is too long. Keep it to 200 characters." },
  "my-reminder-bad-date": { tone: "problem", text: "Choose today or a later date, and how often." },
  "my-reminder-not-found": { tone: "problem", text: "That reminder was not found. It may have been removed." },
  "my-reminder-viewing": { tone: "problem", text: "Personal reminders cannot be changed while viewing as someone else." },
  "reminder-not-found": { tone: "problem", text: "That item was not found, or it cannot get a reminder." },
  // Step 14: the season calendar.
  "calendar-no-access": { tone: "problem", text: "The calendar is for administrators, CASWJ staff and AO leaders." },
  "calendar-not-found": { tone: "problem", text: "That event was not found." },
  "calendar-added": { tone: "info", text: "Event added.", done: true },
  "calendar-saved": { tone: "info", text: "Event saved.", done: true },
  "calendar-saved-tentative": {
    tone: "info",
    text: "Event saved. It was Confirmed, so it is Tentative again until an administrator confirms the change.",
  },
  "calendar-confirmed": { tone: "info", text: "Event confirmed.", done: true },
  "calendar-tentative": { tone: "info", text: "Event set back to Tentative." },
  "calendar-cancelled": { tone: "info", text: "Event cancelled. It stays on the calendar, marked Cancelled." },
  "calendar-removed-done": { tone: "info", text: "Event removed. It stays in the change history with your reason." },
  "calendar-google-sent": { tone: "info", text: "Google calendars updated.", done: true },
  "calendar-google-paused": { tone: "info", text: "Saved. Sending to Google is Paused, so the Google calendars were not changed." },
  "calendar-google-problem": {
    tone: "problem",
    text: "Saved in the portal, but Google could not be updated. The event shows the reason under Google calendars, with Try again.",
  },
  "calendar-imported": { tone: "info", text: "Import finished.", done: true },
  "calendar-import-dismissed": { tone: "info", text: "Import problems dismissed." },
  "calendar-import-file": { tone: "problem", text: "Not imported. The file could not be read again. Choose it again and preview." },
  "calendar-import-venues": { tone: "problem", text: "Not imported. Match every venue name from the sheet to a venue first." },
  "calendar-import-row": { tone: "problem", text: "Not imported. One row was refused by the database; nothing was saved. Preview again to see the problem." },
  "calendar-duplicate": { tone: "problem", text: "Not saved. That organization already has an event with this name on this start date." },
  "calendar-removed": { tone: "problem", text: "That event was removed, so it cannot be changed." },
  "calendar-owner": { tone: "problem", text: "Choose an organization or partner you may add events for." },
  "calendar-name": { tone: "problem", text: "Give the event a name of up to 120 characters." },
  "calendar-dates": { tone: "problem", text: "Enter a start date (and an end date for a run of days)." },
  "calendar-end-before-start": { tone: "problem", text: "The end date is before the start date." },
  "calendar-times": { tone: "problem", text: "Check the times: an end time needs a start time, and on one day it must be later." },
  "calendar-venue": { tone: "problem", text: "Choose a venue from the list, or leave it blank and describe the place in Venue note." },
  "calendar-notes": { tone: "problem", text: "Notes can be up to 1,000 characters." },
  "calendar-reason": { tone: "problem", text: "Give a reason for removing the event (up to 1,000 characters)." },
  "calendar-url": { tone: "problem", text: "The marketing timeline planner address must start with https://." },
  "calendar-calendar-id": { tone: "problem", text: "A Google calendar ID has no spaces (for example abc123@group.calendar.google.com)." },
  "calendar-partner-exists": { tone: "problem", text: "That partner is already on the list." },
  "service-saved": { tone: "info", text: "Service saved." },
  "service-revoked": { tone: "info", text: "Service revoked. It can no longer sign people in, read, or receive events." },
  "secret-shown": { tone: "info", text: "Copy the secret below. It is shown only this once." },
  "domain-added": { tone: "info", text: "Domain added." },
  "redirect-added": { tone: "info", text: "Callback added." },
  "token-revoked": { tone: "info", text: "API token revoked." },
  "webhook-revoked": { tone: "info", text: "Webhook revoked." },
  "delivery-key": { tone: "info", text: "Copy the delivery key below and save it as INTEGRATION_RUN_KEY. The previous key no longer works." },
  "events-sent": { tone: "info", text: "Pending events were sent. Any that failed stay pending and will be tried again." },
  "integration-key-missing": {
    tone: "problem",
    text: "Not saved. Webhook secrets need INTEGRATION_SECRET_KEY set on the server (at least 32 characters).",
  },
  "bad-domain": { tone: "problem", text: "Not saved. Use a public host name, or localhost for a callback during development." },
  "bad-redirect": { tone: "problem", text: "Not saved. A callback must be https, or http on localhost, and its host must be an authorized domain." },
  "bad-url": { tone: "problem", text: "Not saved. A webhook must be https on an authorized domain, not a private address." },
  "invalid-scope": { tone: "problem", text: "Not saved. That event needs a read scope this service does not have." },
  ...Object.fromEntries(Object.entries(MEETING_PROBLEMS).map(([k, text]) => [`meeting-${k}`, { tone: "problem" as const, text }])),
};

type PgError = { code?: string; message?: string; details?: string } | null | undefined;

// Maps a database refusal to a message code.
export function errorCode(error: PgError): string {
  if (!error) return "failed";
  const text = `${error.message ?? ""} ${error.details ?? ""}`;
  if (/view_as_read_only/.test(text)) return "view-as-read-only";
  if (/last_admin/.test(text)) return "last-admin";
  if (/invalid_issue/.test(text)) return "issue-invalid";
  if (/conflict/.test(text)) return "conflict";
  if (/future_date/.test(text)) return "future-date";
  if (/not_on_checklist/.test(text)) return "not-on-checklist";
  if (/automatic_item/.test(text)) return "automatic-item";
  if (/duplicate_item/.test(text)) return "duplicate-item";
  if (/season_overlap/.test(text)) return "season-overlap";
  if (/person_contact_details_/.test(text)) return "contact-invalid";
  if (/person_profiles_/.test(text)) return "profile-invalid";
  if (/reason_required/.test(text)) return "metric-reason-required";
  if (/effective_required/.test(text)) return "metric-effective-required";
  if (/metric_versions_formula/.test(text)) return "metric-formula-required";
  if (/metrics_entry_frequency/.test(text)) return "metric-entry-frequency";
  if (/inactive_org/.test(text)) return "inactive-org";
  if (/reporting_periods_(calendar|fiscal)_dates/.test(text)) return "period-dates";
  if (/reporting_periods_owner/.test(text)) return "period-owner";
  if (error.code === "23505") return "duplicate";
  if (error.code === "23514" && /"(memberships_check|person_positions_dates|reporting_periods_order)"/.test(text)) return "end-before-start";
  if (/bad_domain/.test(text)) return "bad-domain";
  if (/bad_redirect/.test(text)) return "bad-redirect";
  if (/bad_url/.test(text)) return "bad-url";
  if (/invalid_scope/.test(text)) return "invalid-scope";
  if (error.code === "42501" || /row-level security|not_allowed|permission denied/.test(text)) return "not-allowed";
  if (error.code === "22P02" || error.code === "23514" || error.code === "23502") return "invalid";
  return "failed";
}
