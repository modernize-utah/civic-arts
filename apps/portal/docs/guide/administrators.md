# Administrators

Published: November 10, 2026
Last Revised: November 19, 2026
Version: 1.9
Reviewed for portal version: 0.18.0
Owner: CASWJ Executive Director

## Purpose

How CASWJ administrators (including the Executive Director) manage people and access, set up reporting, run the annual report cycle from opening to final PDF, and check what other roles see.

## Scope

People with the **System administrator** role. Administrators can do everything in the other guides as well; this guide covers what only administrators do.

## Prerequisites

- An administrator account. Keep at least one other administrator; the portal never lets the last administrator lose access.
- On the dev site, use sample data only. Real records wait for the production approval.

## People and portal access
<!-- page: /people -->
<!-- page: /people/new -->
<!-- page: /people/bulk -->

1. To add someone, open **People** and select **Register a person**. Fill in **Name**, **Email**, **City of residence (optional)**, and the **First membership** (**Organization**, **Role**, **Start date**). Tick **Give portal access now** if they should sign in. On dev, leave **Sample record** ticked (production has no such box). Select **Register**.
2. To give several people the same role, tick them on **People** and select **Bulk assign selected**, choose **Organization**, **Role**, and **Start date**, select **Preview**, then **Save all**.
3. On a person's page:
   - **Details**: change the name and select **Save details**.
   - **Contact details**: **Phone**, **Mailing address**, and **Other email**; select **Save contact details**.
   - **Portal access**: **Grant portal access**, **Revoke access**, or **Restore access**.
   - **Memberships**: **Add membership**; for an existing one, **Set end date**, **Suspend** (with an optional reason), or **Reactivate**.
   - **Positions** (for example Chair, Vice Chair, Treasurer): **Add position**, or set the position's last day.
   - **Onboarding**: **Add group**, **Add item**, **Mark done**, **Undo**, or **Not needed**.
   - **History** shows every change, who made it, and when.
4. Ending, suspending, or revoking takes effect on the person's next page load.
5. **Profiles**: new photos wait under **Photos waiting for approval**. Select **Approve**, or type an optional reason (the person sees it) and select **Decline**. You can edit anyone's profile or photo from their profile page; a photo you add is approved at once. **Clear profiles of people who left** removes the photo and answers of everyone whose last membership ended more than 30 days ago.

## Roles
<!-- page: /roles -->

1. Open **Roles** and select a role's name, or **Create a role**.
2. Set **Name**, **Description (optional)**, **Applies to** (CASWJ or artistic organizations), and tick **What this role can do**.
3. Untick **Active** to make a role grant nothing. Roles in use cannot be deleted.
4. Select **Save role**. Changes apply on everyone's next page load.
5. Use **View as** (next section) to check the result.

## View as a role or a person
<!-- page: /view-as -->

![View as page](/guide-images/view-as.jpg)

See the portal exactly as a role or a person would. The database applies their rules, not yours.

1. From **Roles**, select **View as a role or a person** (or **View as** beside a role).
2. To view a role: choose the **Role**, the **Organization** (CASWJ for CASWJ roles, an AO otherwise), and optionally Chair or Vice Chair. Select **View as this role**.
3. To view a person: choose them and select **View as this person**, or select **View as [name]** on their People page.
4. A navy banner shows on every page with what you are viewing, **Read only** or **Changes allowed (dev sample)**, and the end time. Select **Stop viewing** to return to your own access on the same page.
5. Viewing ends after 60 minutes or when you sign out. **Recent views** lists each view.

Rules: viewing a person is always read only. On the live portal, everything is read only. On the dev site, a role view can make changes as a hidden stand-in, shown in history as "Preview: [role] in [organization] (by [you])". Administrator roles and other administrators cannot be viewed as.

## Services
<!-- page: /services -->

Register an outside service that may sign people in here, read the directory, or receive events. Only system administrators see this page. Give the service the instructions in `docs/external-services.md`.

1. Select **Services**, then **Register a service**. Give it a name. Leave **Public client** unticked for a server that can keep a secret. Tick **Skip the confirmation screen** only for a service CASWJ itself runs.
2. Copy the client secret when it is shown. It is not shown again. **Rotate the client secret** replaces it.
3. On the service, tick the **Organizations** it may see and the **Scopes** it may use, then select **Save access**. With no organization ticked, it receives nothing.
4. Add an **Authorized domain**, then a **Callback URL** on that domain. The service sends people to `/oauth/authorize` and exchanges the returned code at `/oauth/token`.
5. **Create an API token** for a service that reads on its own. Reads are `GET /api/v1/people` (and organizations, roles, memberships, positions, or directory) with `Authorization: Bearer` the token. Add `snapshot=1` when the caller intends to treat the pages as the full set; follow `next_cursor` until `complete` is true.
6. **Add webhook** for the events that match the scopes. Copy the signing secret. Each POST is signed in the `CASWJ-Signature` header. **Send pending events** delivers what is waiting. A daily run does the same when `INTEGRATION_RUN_KEY` is set.

Revoking the service stops new sign-ins, reads, and deliveries immediately.

## Launch checklist
<!-- page: /launch -->

Every step before announcing the portal to the artistic organizations. Only system administrators see this page.

1. Select **Launch** in the menu. The top shows how many steps are done and, under **left**, what is still to do.
2. Steps marked **Done (automatic)** tick themselves from the portal's records (organizations, roles, periods, report dates, imports, venues, onboarding, View as, and the sign-in list). Select a step's name to go to the page where it is done. **Needs attention** means the last import had rows with problems.
3. For the other steps, check the page yourself, then select **Tick as done**. Your name and the date are kept.
4. To undo a tick, open **Untick**, write **Why it is being unticked**, and select **Untick**. **History** keeps every tick and untick.
5. **Announcement sent**: send the welcome email yourself first. Ticking it records today as the invited date for everyone on the sign-in list. The portal sends no email.

## Reminder emails
<!-- page: /reminders -->

The portal emails reminders through Resend from `Portal <noreply@artsis.org>`. Nothing is sent until reminder emails are switched **On** and a role is ticked.

1. Open **Reminders**, then **Reminder settings**. Choose **On** or **Paused** for everyone, turn each reminder type on or off, and set the check-in timing (days before, a due-today email, days after) and the weekly summary day. Select **Save settings**. **Settings history** lists every change with who made it.
2. Choose who gets each type on each role's page under **Roles** (**Reminder emails**), and the onboarding positions under **Who gets onboarding reminders**.
3. Monthly check-in reminders and the weekly summary go out automatically each morning. Each step goes to each person once.
4. To send one yourself, select **Send a reminder** on a check-in month or an annual report section, or **Remind** on an onboarding item. Check who it goes to and the preview, add a note if you like, and select **Send**. Each person gets at most one a day for the same item.
5. **Reminders** lists every email: sent, skipped (with why), or failed (with the reason). Select **Retry** to send a failed one again, once.
6. To check sending, select **Send me a test email** in **Reminder settings**. It works while reminder emails are Paused.
7. **Personal reminders** is the switch for the reminders each person sets on **My reminders**. Off stops those emails for everyone; people keep their reminders, and administrators never see their notes.

## Imports, periods, venues, and metrics
<!-- page: /imports -->
<!-- page: /periods -->
<!-- page: /venues -->
<!-- page: /metrics -->
<!-- page: /onboarding -->

1. **Imports**: under **Import sample contacts**, choose the **Organization** and **CSV file**, match each **Column in the file** to a **Portal field**, and select **Check rows**. Review the preview, then save the ready rows or **Cancel preview**. **Import history** lists every attempt.
2. **Reporting periods**: **Add a calendar or fiscal year** (fiscal years run July to June), or **Add a season, grant period, or custom period**. Periods are archived, never deleted.
3. **Venues**: **Add a venue** with its **Usual capacity (optional)**; edit with **Save venue**; retired venues stay listed under **Retired**.
4. **Metrics**: **Add a metric**; on a metric's page, **Change labels**, or **Change the meaning (new version)** with **Takes effect on** and **Why it is changing**.
5. **Onboarding**: **Items and groups** sets up the checklist items, groups, and positions.

## Calendar
<!-- page: /calendar -->

1. **Calendar** shows every organization's season events. Choose **List**, **Month**, or **Google calendars**, and filter by **Year**, **Venue**, **Status** (Cancelled is hidden unless you choose it), and **Organizations**. Week numbers run Sunday to Saturday; week 1 contains January 1, so they can differ from the YoY sheet's.
2. **Add an event**: you can add for any organization or calendar partner, as **Tentative** or **Confirmed**. AO leaders can only propose Tentative events for their own organization.
3. **Import events**: in the YoY CASWJ Event Calendar sheet, download the Event Calendar Schedule tab as CSV. Choose the **Year to import** and the file, select **Preview**, match each venue name from the sheet to a venue (the **Venue note** keeps the space, such as Full), check the rows, then select **Import**. Rows with a question, an option, a backup date, or no event name come in as Tentative. Duplicates are skipped. Problem rows stay listed under **Import problems** on the Calendar until you select **Dismiss**.
4. On an event: **Confirm**, **Set back to Tentative**, or **Cancel event**. "Changed after confirming" means an AO leader changed a Confirmed event; select **Confirm the change**. **Remove a wrong entry** (with a reason) is only for mistakes; the event stays in **Change history**.
5. **Google calendars** on an event shows each copy: Sent, Waiting, Problem, or Not sent. A problem gives Google's reason; fix it (usually a calendar not shared with the portal's service account) and select **Try again**. **Send to Google now** on the Calendar sends every event that is waiting.
6. **Calendar settings**: **Send Confirmed events to Google** (off means Paused), the **CASWJ Events calendar ID**, the **Marketing timeline planner address** (the Plan marketing links stay hidden until it is set), each venue's **Google calendar ID**, and **Calendar partners** (groups such as Sky Island Quartet that are not organizations in the portal).

## Finance forms
<!-- page: /finance-forms -->

The Google Forms on **Finance forms** (under **Finance** in the menu) are shown one at a time to every AO member, CASWJ staff and administrators. Board reviewers with no AO role do not see them.

1. At the bottom of the page, under **Finance forms list**, select **Add a finance form**.
2. Enter the **Name** and the **Google Form address** (it must start with https://docs.google.com/forms/), choose an **Icon** (Card, Check request, Reimbursement, Cash or expense, Income, Receipt, Invoice or Payment; the picked icon shows beside the list), set the **Order**, and select **Add form**.
3. Use **Change** on a form to rename it, change its address or icon, reorder it, or untick **Shown on this page** to turn it off. Every change is kept in history.

## Budgets and volunteer hours
<!-- page: /budgets -->
<!-- page: /volunteers -->

1. **Budgets**: import the AO's budget sheet, then **Record approval** (with the **Date of the Board meeting**) or **Record amendment** (with **Why it is being amended**). The first approved import becomes the approved budget; amendments are new numbered versions.
2. **Budgets**: to link the AO's Google Sheet for the fiscal year, paste its link (it must start with https://) into the dashed **Add the Budget & Actuals sheet** card and select **Save link**. The sheet then shows as a **[fiscal year] Budget & Actuals** card marked **Open** (it opens in a new tab), with an **Imported budget in the portal** card marked **View** beside it once a budget is imported. Only people who can see the AO's budget see the link.
3. **Budgets**: to change or remove the link, select **Change the sheet link** under the cards, edit the link (or leave it empty to remove it), and select **Save link**.
4. **Volunteer hours**: import the volunteer file for an organization and year. Only administrators import.

## Reports: reopening
<!-- page: /reporting -->
<!-- page: /checkins -->

1. **Reporting**: on a submitted period, give **Why it is being reopened** and select **Reopen report**.
2. **Monthly check-in**: on a submitted month, give the **Reason for reopening** and select **Reopen**.
3. **Annual report**: on a submitted or closed report, give the **Reason for reopening** and select **Reopen**. The reason stays in the history.

## Annual report cycle: Report years
<!-- page: /annual/years -->

1. Open **Annual report**, then **Report years**. Choose the year (or **Add a report year**).
2. Under the year's dates, set **Opens (AOs can start answering)**, **Deadline (the report closes)**, **Board review starts**, **Board review ends**, **Board meeting**, and **Finalized** (Utah time). Select **Save dates**.
3. Under the year's questions, edit or add questions: **Key**, **Section**, **Order**, **Number shown (optional)**, **Title (optional)**, **Question**, the **Wellness** and **Impact** factors, **Answer type**, **Required**, and **Portal numbers shown beside it**. Changing a question's wording keeps earlier answers with the wording they answered. Tick **Remove from the report** to retire a question.
4. On an AO's annual report, you can save the **Link to [AO]'s earlier report (administrators)**.

Administrators are not held to the dates. Until a final report exists for an AO and year, you can answer questions, add photos, approve or unlock sections, and submit before **Opens**, after the **Deadline**, or when the dates are not set. A note at the top of the report says when you are outside the dates. A submitted report still needs **Reopen** first. AO leaders and CASWJ staff always follow the dates.

**Organization profiles.** Each AO's profile opens from its name on **Organizations**. Administrators can change any AO's profile, the same as its Chair or Vice Chair.

## Annual report cycle: staff review
<!-- page: /review -->

Administrators can do everything CASWJ staff do on **Staff review** (see the CASWJ staff guide).

## Annual report cycle: board review and results
<!-- page: /board -->
<!-- page: /board/results -->
<!-- page: /board/present -->

![Board results](/guide-images/board-results.jpg)

1. You can open **Board review** any time (read only outside the window) and score during the window. Your scores are shown apart and never counted in the averages.
2. Open **Board results** (link on Board review). Choose **Organization** and **Report year** and select **Open**.
3. Read the averages (complete, counted, no-conflict scorecards only), **Each member's scores** with your own in a separate table, and every member's **Recommendations**.
4. After the meeting, fill in **Summarized feedback** and **Recommended funding percentage** under **The Board's feedback and funding** and select **Save feedback and funding**. The portal never calculates the percentage.
5. Select **Presentation view for the board meeting** to show one AO at a time on a screen: averages, a Yes and No count of full-funding recommendations, the feedback, and the percentage. Use **Next** and **Previous** to move between AOs.

## Annual report cycle: finalize and amend
<!-- page: /annual/final -->

![Final report with its PDF](/guide-images/final.jpg)

1. On or after the **Finalized** date, open **Board results** for the AO.
2. Under **Final report**, tick **I have checked the results and want to freeze this version.** and select **Finalize [AO]'s report**. The portal freezes the report (answers, photos, numbers, compliance, and the Board's results) and makes the PDF.
3. If a PDF could not be made, select **Make the PDF** beside that version.
4. To correct a finalized report, fill in **Reason for the amendment**, tick the confirmation, and select **Make an amended version**. Earlier versions stay readable, with what changed and why.
5. Open a version to see the final report and **Download the PDF** (US Letter, named "[AO] [year] Annual Report v[version].pdf").

A report that was not submitted by the deadline is finalized as "Not submitted" with whatever was saved.

## Feedback and releases
<!-- page: /feedback -->
<!-- page: /releases -->

1. **Feedback**: **All feedback** lists everyone's messages. Under **Sent to**, **Kind**, and **GitHub issue**, select a choice and the list updates at once; the other filters stay as they are. For **Status**, choose from the list and select **Filter**. Open one to **Reply to the sender** or change its **Status** (**Save status**).
2. To hand an item to development, select **Copy for developer** and paste the text into a Claude Code session. The text leaves out the sender's name and email. If the browser does not allow copying, the text appears in a box; select it and copy it yourself.
3. When the session gives you an issue number, type it in **GitHub issue number** and select **Save issue**. The item then shows a link such as **Issue #12**. Leave the box empty and save to clear it. Saving a number does not change the status, and senders never see it.
4. **Releases**: each release is recorded here after it ships.

## Troubleshooting

- **"Not saved. At least one system administrator must stay active…"** Add another administrator first.
- **"Not finalized. Reports can be finalized on or after the finalized date."** Set **Finalized** on Report years.
- **A board member cannot open Board review.** Check the board review dates and that the report is marked ready on Staff review.

## Related documents

Every other guide on the **Help** page; docs/permissions-matrix.md and docs/decision-log.md in the project.

## Revision history

| Version | Date | Changed by | Summary of changes |
| --- | --- | --- | --- |
| 1.0 | November 10, 2026 | CASWJ Executive Director (drafted with Claude) | Initial version, portal 0.14.1 |
| 1.1 | November 11, 2026 | CASWJ Executive Director (drafted with Claude) | Budgets sheet link; administrators work outside the report dates; new Board results screenshot, portal 0.17.0 |
| 1.2 | November 11, 2026 | CASWJ Executive Director (drafted with Claude) | Feedback: Copy for developer and the GitHub issue number, portal 0.18.0 |
| 1.3 | November 12, 2026 | CASWJ Executive Director (drafted with Claude) | Budget cards say Open and View, portal 0.19.1 |
| 1.4 (draft) | November 12, 2026 | Drafted with Claude, for the Executive Director's review | Launch checklist section, for the release that ships it (not yet reviewed by Dillon) |
| 1.5 | November 16, 2026 | CASWJ Executive Director (drafted with Claude) | Reminder emails section, portal 0.26.0 |
| 1.6 | November 17, 2026 | CASWJ Executive Director (drafted with Claude) | Finance forms list on Report years; Organization profiles, portal 0.33.0 |
| 1.7 | November 17, 2026 | CASWJ Executive Director (drafted with Claude) | Calendar: views, adding, import, confirming, Google copies, settings, portal 0.34.0 |
| 1.8 | November 18, 2026 | CASWJ Executive Director (drafted with Claude) | Finance forms list and icons moved from Report years to the Finance forms page, portal 0.35.0 |
