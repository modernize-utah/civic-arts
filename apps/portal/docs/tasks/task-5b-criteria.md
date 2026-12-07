# Task 5b: Onboarding checklists

Status: Approved by Dillon 2026-11-05. Built locally the same day (commit 4fef003).

## Who and what

- Administrators track each person's onboarding. Each item records only that it is done and the date (plus who recorded it, which the portal always keeps).
- Administrators see and change every checklist. An AO chair and vice chair can see, but not change, the checklists of the other leaders, key volunteers, and volunteers in their AO (Dillon, 2026-11-05). The portal knows the chair and vice chair from their positions (see Positions).
- Sample people only in Phase 1. No real onboarding records until retention rules are approved.
- Adults only. Youth volunteers and participants are never tracked by name; WJYT stays counts only.
- No deadlines, reminders, or emails. The private onboarding link is a later task (see the backlog).

## Onboarding groups and default items

Groups are separate from portal roles: a volunteer can have an onboarding checklist without any portal access, and a portal role does not decide the checklist. A person can be in more than one group (Dillon, 2026-11-05). Each group is given together with the organization it is for, for example "AO committee member, WJS" or "Board member, CASWJ". Their checklist holds every item from all of their groups; an item that is in two of their groups appears once.

| Item | Admin | Staff | Board member | AO committee member | Key volunteer | Volunteer |
|---|---|---|---|---|---|---|
| VolunTime access | yes | yes | yes | yes | yes | yes |
| wjarts.org email | yes | yes | yes | yes | no | no |
| Added to ops chat | yes | yes | no | yes | no | no |
| Added to announcements chat | yes | yes | no | yes | yes | no |
| Added to internal newsletter | yes | yes | yes | yes | yes | yes |
| Background check consent | yes | yes | yes | yes | yes | no |
| Code of conduct and ethics policy signed (every year) | yes | yes | yes | yes | yes | no |
| Conflict of interest form signed (every year) | yes | yes | yes | yes | yes | no |
| Attended CASWJ orientation | yes | no | yes | yes | no | no |
| Participant enrollment form | yes | yes | yes | yes | yes | yes |
| Committee Member Enrollment & CASWJ Email Request form | no | no | no | yes | no | no |
| Portal access granted | yes | yes | yes | yes | yes | no |

Key volunteer: someone generally always active and involved. Source: Dillon's questionnaire, 2026-11-05.

## Positions

Positions are the jobs people hold in an organization. They are separate from portal access roles, which decide what someone can do in the portal (Dillon, 2026-11-05). An administrator sets each one on its own.

- Starting list: Chair, Vice Chair, Secretary, Treasurer, Marketing/Communications, Social Media, Fundraising Representative, Director, Producer, 24-hour contact. Administrators can add, rename, or turn off positions.
- A position is always held in one organization: CASWJ or an AO (for example "Treasurer, CASWJ" or "Treasurer, WJS"). A person can hold several positions, in one or more organizations, each with a start date and an optional end date.
- Positions do not grant portal access or permissions, with one exception in this task: a current Chair or Vice Chair of an AO gets the read-only onboarding view for that AO (if they also have portal access).
- The portal access roles built in Task 5 (System administrator, CASWJ staff, AO leader, Contributor, Board reviewer) stay as they are.

## Screens

1. **Onboarding list**: everyone with a checklist. One row per person, one column per item in the group's order, a check and date where done, a dash where the item is not on their list. Filters: group, organization, "has items left". Shows how many items are done out of how many apply.
2. **Person's checklist** (a new section on the Person page): each item with Done and date, or Mark done. Administrators can add an item that is not in the person's group, or take one off ("not needed for this person"). Any item can be unmarked if it was checked by mistake; the history keeps both.
3. **Positions on the Person page** (administrators): a section separate from portal access and memberships to add a position with its organization and start date, set an end date, and see past positions.
4. **Items and groups** (administrators): add or rename items, mark an item as "every year", turn an item off (it stays in past records), and for each group choose its items and their order with number boxes and drag and drop. The order sets the column order on the onboarding list and the row order on each checklist.

## Acceptance criteria

1. Only administrators can create, change, check off, or unmark checklists, items, and groups. Everyone else is refused by the database even if they call it directly.
2. A person with portal access who currently holds the Chair or Vice Chair position in an AO sees, read-only, the checklists of people with an AO committee member, key volunteer, or volunteer group for that AO, and no one else's (not admin, staff, or board checklists unless that person also has a group for their AO). A WJS chair cannot see WJYT checklists, and the reverse. An ended or suspended membership loses this view on the next request.
3. Giving a person a group copies in that group's items at that moment. Later changes to the group do not change existing checklists unless an administrator adds or removes items for that person. Removing a group from a person keeps the items already done in the history.
4. Marking an item done records the date (default today in Utah time, may be set to an earlier date, never a future date) and who marked it.
5. "Every year" items run by calendar year (Dillon, 2026-11-05): signed first when the person is onboarded, then again in January or February each year. Each signing is kept. A signing counts for the calendar year it was made in. On January 1 the item shows "Due for [year], January to February". From March 1 an unsigned item shows "Late" (Dillon, 2026-11-05). No reminder or email is sent.
6. "Portal access granted" is checked automatically from the person's actual portal access, with the date access was granted; it cannot be checked by hand. If access is revoked, it shows as not granted (Dillon, 2026-11-05).
7. Finishing every item does not grant portal access or change anything else.
8. Every change writes the history with who, what, and when, in the same plain language as Task 5.
9. Changing the item order is saved with Save, not autosave. Number boxes and drag and drop give the same result, and drag and drop has a keyboard way to do it.
10. A blocked or failed action never looks like success. A stale save (someone else changed it first) is refused with the Task 5 conflict message.
11. On a phone, the onboarding list follows the open phone-table decision (R1, T4); until then it scrolls sideways inside its card.
12. Automated tests cover: non-administrators refused, chair view limited to their own AO, ended membership loses the view, every-year items lapse after a year, checklist copy not changed by later group edits, history written. Each screen is checked by hand in the browser with sample people.

## Out of scope

The private one-time onboarding link and any email; storing the signed documents themselves or background check results (the portal records only consent and the date); replacing the Google Forms; reminders and due dates; real people.

## Decisions needed

Answered 2026-11-05 by Dillon: chairs and vice chairs see leaders, key volunteers, and volunteers in their AO; portal roles are Chair, Vice Chair, Secretary, Treasurer, Marketing/Communications, Social Media, Fundraising Representative, Director, Producer, and 24-hour contact, and a person can hold more than one; "every year" means once per calendar year (at first onboarding, then January to February); portal access granted is automatic; a person can be in more than one group. The organization question is settled by giving each group with its organization (see above).

Also answered 2026-11-05: the ten are positions, separate from portal access roles, and set separately; positions can be CASWJ-wide or in an AO; an every-year item unsigned on March 1 shows "Late".

No decisions left. Ready for Dillon's approval.
