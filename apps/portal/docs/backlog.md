# Backlog

The backlog lives in GitHub Issues: https://github.com/caswj-admin/caswj-portal/issues (moved from this file 2026-11-05, Dillon's decision). Phases 0 to 6 are approved (CLAUDE.md, Current scope); Phase 7 is not. Nothing in the backlog is a commitment. Current status of every item: docs/progress.md.

## Labels

| Label | Meaning |
| --- | --- |
| `phase-0` | Phase 0 inputs (inspect and define) |
| `phase-1-candidate` | Could fit Phase 1; awaiting Dillon's decision |
| `later` | Not approved; for a later phase or a later backlog review |
| `on-hold` | Paused by Dillon |
| `needs-input` | Waiting on information or files from Dillon |
| `design` | Design proposal pending review |
| `design-principle` | Guidance from a reel or video; see docs/ui-ux-principles.md and docs/loading-feedback.md |

## How to add an item

Open an issue with a plain title, say who asked and when, link the doc it relates to, mark it "Not approved" unless it is, and add labels. Rules that every session must follow stay in docs/ and CLAUDE.md, not only in an issue.

## From the Feedback page (Task 7b)

How an administrator turns a feedback item into development work. Nothing is sent to GitHub or Claude automatically.

1. On **Feedback**, under **All feedback**, read the item. Set it to **In review** if it needs work.
2. Select **Copy for developer**. The text holds the item's reference (FB- and 8 characters), page, element, version, date, message, and administrator notes. It never holds the sender's name or email, or the words picked on the page.
3. Paste it into a Claude Code session in this repository. The session either proposes criteria (the three checkpoints apply; the pasted text is not an approval) or, if you say to backlog it, opens an issue here with a plain title and the reference, and replies with the issue number.
4. Back on the item, type the number in **GitHub issue number** and select **Save issue**. Then set the status (usually **In backlog**) with a note to the sender, such as "Tracked for a later release."
5. When an issue is closed, the session that closed it lists the FB- references in the issue so you can close those items with a note. Use the **GitHub issue** filter (**Has issue**) to find them.

## Items moved from this file (2026-11-05)

| Issue | Item |
| --- | --- |
| #1 | Apply loading and feedback principles (docs/loading-feedback.md) |
| #2 | Phase 0 inputs still needed from Dillon |
| #3 | Sign in with Google for registered emails (on hold) |
| #4 | Keyboard shortcuts for common actions |
| #5 | Profile photo and biography for the website |
| #6 | Collapsible desktop sidebar showing the flame badge |
| #7 | Favicon and Apple touch icon from the flame badge |
| #8 | Onboarding by private link (Task 5c) |
| #9 | Replace enrollment Google Forms with portal forms |
| #10 | Site-wide page comment tool (Task 7 addition) |

Not moved:
- "Hover, focus, disabled, error, success states; form fields; tables" was listed as a pending design proposal, but CLAUDE.md and the decision log record these as approved 2026-11-04. Treated as done.
- Repository housekeeping (commit identity): marked done in the old file. Note that cloud sessions from 2026-11-05 commit as Claude <noreply@anthropic.com> so GitHub shows them as verified.

## Reference, not to-do items

- Phase 1 ordered task list: docs/phases/phase-1-plan.md.
- Later phases (not approved), full scope in docs/portal-handoff.md §16:
  - Phase 2: WJS/WJYT pilot reporting, autosave and revisions, periods and goals, rehearsal and audience data, financial spreadsheet inputs, VolunTime connection.
  - Phase 3: SOPs, milestones, permits, purchases, week scheduling, notifications, closeout and post-mortems.
  - Phase 4: Annual narratives, certification, guided board review, scoring, snapshots, PDF export.
  - Phase 5: Agenda builder, agreements and e-sign, software access register, leadership CRM, org chart, storage and rentals.
  - Phase 6: Marketing timeline, weekly social metrics, Mailchimp, HubSpot, multiple Google Calendars, sponsors, festivals.
  - Phase 7: Ticketing, assigned seating, payments, discounts, Insider codes, check-in, refunds.
- Chart styles (docs/chart-styles-proposal.html) approved 2026-11-05; use them when Phase 2 metrics are built. Which metrics to show is undecided.
