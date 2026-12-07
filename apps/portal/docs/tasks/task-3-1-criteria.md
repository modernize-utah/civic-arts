# Task 3.1: Week scheduling

Status: Criteria approved by Dillon 2026-11-10 (Checkpoint 1). Phase 3 (docs/phases/phase-3-plan.md, approved 2026-11-10, built after Phase 4). No code yet. A migration is expected (decision 7).

CASWJ plans its year by calendar week, so the same events land in the same weeks each year (handoff §7). This task gives every event its week number, shows the year week by week, and suggests next year's dates for review. Weeks run Sunday to Saturday; week 1 is the week that contains January 1 (Dillon 2026-11-07).

## Acceptance criteria

### Week numbers

1. Every event (from Task 2.4) shows its calendar week and week-year beside its date, for example "Week 15, 2027 (Sun Apr 4 to Sat Apr 10)". Worked out by the portal from the date; never typed.
2. Week rule: Sunday to Saturday; week 1 is the week containing January 1; a week that crosses into the next year belongs to the year it starts in (Dillon 2026-11-07). Years that end with a 53rd week show it as week 53.

### The year by week

3. A "Year by week" page shows weeks down the side (week number and dates) and organizations across the top, with each event in its week. Filters: organization, event type, and venue.
4. Each week also shows the same week of last year, so year-to-year patterns stand out (for example "Week 15: Spring concert in 2026, nothing yet in 2027").
5. Holidays appear on their weeks with their type (federal, Utah, school break, religious) from the holiday list (criterion 9).

### Next year's suggestions

6. "Suggest next year" takes this year's events (for one AO or all) and proposes each one's date next year: the same week number and the same weekday, which people can change to another weekday or date before accepting (Dillon 2026-11-10). Nothing is created until someone accepts it.
7. Each suggestion is flagged when: it falls on a holiday or in a school break; the week does not exist next year (week 53), with the nearest weeks offered; the same venue already has an event that day; the AO has another event that day. Flags warn but never block (Dillon 2026-11-10).
8. Accepting a suggestion creates next year's event as a draft (status Planned, Task 3.2) linked to this year's event; people can change the date before accepting. Suggestions can be accepted one by one or all at once for an AO. CASWJ staff and administrators accept, for every organization; AO leaders and contributors see their own AO's suggestions and can add a note (Dillon 2026-11-10).
9a. Venue not available (Dillon 2026-11-10: keep events in the same week each year, but venues are not always free; the order below confirmed by Dillon 2026-11-10). A suggestion can be marked "Venue not available" with a short note. The portal then offers, in order: other days in the same week at the same venue; the same day at another venue the AO has used; the nearest weeks. The chosen date keeps a link to the usual week, and the year-by-week page shows the event as "moved from week 15" so the pattern is not lost and it returns to its usual week next year.

### Holiday list

9. Administrators keep a holiday list by year with each date or date range, its name, and its type: US federal, Utah state, school break (Jordan School District), religious (Dillon 2026-11-10). The portal pre-fills federal and Utah holidays that follow a fixed rule (for example July 4, or Thanksgiving as the fourth Thursday of November) for administrators to confirm; administrators add the rest, or paste a list (decision 3). Jordan School District breaks are entered each year by administrators or AO leaders (decision 5). The portal does not invent dates.

### Checks

10. Permissions in the database; cross-AO isolation for accepting suggestions.
11. Checked at desktop and 375 px (the week page scrolls inside its box), keyboard only.
12. Automated tests: week numbers across year ends (December 27 to January 3 in several years), 53-week years, the same week next year, holiday and venue conflict flags, accepting creates a draft and never overwrites. Existing tests pass.

## Open decisions (proposed answer for each)

1. Who accepts suggestions. Proposed: AO leaders for their own AO; CASWJ staff for CASWJ events; administrators for all. Contributors see suggestions only. Answered by Dillon 2026-11-10: CASWJ staff and administrators accept suggestions for every organization; AO leaders and contributors see their own AO's suggestions only (with notes).
2. Same weekday. Proposed: suggestions keep the weekday (a Saturday concert stays on Saturday). Answered by Dillon 2026-11-10: same week number and same weekday, and people can change the weekday or date before accepting.
3. Holiday dates. Proposed: administrators type each year's holidays (or paste a list); the portal suggests the next year's federal and Utah holidays from fixed rules only where the rule is certain (for example July 4), and asks for the rest. Answered by Dillon 2026-11-10: as proposed; fixed-rule holidays pre-filled for administrators to confirm.
4. Religious holidays. Answered by Dillon 2026-11-10: Easter, Christmas Eve and Day, and General Conference weekends (April and October), plus any others administrators add each year.
5. School breaks. Proposed: administrators enter Jordan School District breaks each year from its published calendar. Answered by Dillon 2026-11-10: administrators and AO leaders can both enter school breaks.
6. Venue conflicts. Proposed: flagged, not blocked; two events can share a venue on the same day if that is intended. Answered by Dillon 2026-11-10: flagged, not blocked.
7. Migration. Proposed: the holiday list, week numbers worked out by a database function, and the link between an event and next year's copy.
