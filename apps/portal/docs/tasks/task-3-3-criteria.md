# Task 3.3: Procedure templates and milestones

Status: Criteria approved by Dillon 2026-11-10 (Checkpoint 1). Phase 3 (docs/phases/phase-3-plan.md, approved 2026-11-10, built after Phase 4). No code yet. A migration is expected (decision 10).

CASWJ runs similar events the same way each year. This task keeps reusable milestone templates, each milestone set a number of days before or after the event, and copies them onto each event's workspace (Task 3.2). Marketing dates move with the event (handoff §7); a template update never rewrites an event already in progress (handoff §8).

The template creator is modeled on the Productions and Scripts screens in Dillon's Cue Command app (Dillon 2026-11-10; export read 2026-11-10, summary in docs/inputs/cue-command-planner.md). Dillon builds the actual templates later with input from the groups; Cue Command's nine saved templates are not imported (Dillon 2026-11-10).

## Who

| Action | Administrator | AO leader (own AO) | Contributor (own AO) | CASWJ staff | Board reviewer |
| --- | --- | --- | --- | --- | --- |
| See templates | Y | Y | Y | Y | N |
| Create, change, publish, retire master templates | Y | N | N | N | N |
| See an event's milestones | Y | Y | Y | Y (every organization) | N |
| Add, change, mark done an event's milestones | Y | Y | Y | CASWJ events only | N |

Uses the 3.2 workspace rules. Enforced in the database.

## Acceptance criteria

### Templates

1. Administrators keep any number of named templates (for example "Music Concert", "Theatre Production", "Plein Air Festival"), each with a short description and tagged with one or more activity types from Task 2.4 (decision 1). Templates are CASWJ-wide.
2. Each milestone has: a name, what "done" means, the role responsible (for example AO leader, Marketing, Treasurer), notes, and its timing: an amount, a unit (days, weeks, or months), and before or after the event (as in Cue Command). The portal stores the timing in days; months count as 30 days; the editor shows weeks when the days divide evenly by 7.
3. The template editor lists milestones in date order with a timeline preview. Changes autosave as a draft; the administrator presses Publish to make a new version. Autosave never publishes.
4. Templates are versioned like the metric catalog: each publish is a new version; old versions stay readable; a template can be retired but never deleted while an event uses it.

### Milestones on an event or production

5. Milestones belong to the production when events share one (a three-night run has one set), and to the event otherwise (decision 2). "Before" milestones count back from the first date (opening night or first day); "after" milestones count from the last date (closing night). This also gives productions one operations workspace (adjusts Task 3.2 criterion 1).
6. When an event or production is created (or accepted from next year's suggestions, Task 3.1), the person picks a template; templates tagged with its activity type are listed first. The workspace copies the published version's milestones and records which version. Picking "No template" is allowed.
7. Applying a template a second time never adds duplicates (unlike Cue Command): the portal shows which milestones are already there and adds only the missing ones, after a preview that says how many fall in the past.
8. Each milestone on the event shows its due date (worked out from the dates), owners (one or more people, defaulting to the co-owners), status (Not started, In progress, Done, Not needed with a reason), and who marked it done and when.
9. People can add milestones to one event, change a due date by hand, or mark a copied milestone Not needed; none of this changes the template.
10. A new template version never changes events already created. An administrator can apply the new version to events that have not started any milestone yet, one AO or all, with a preview first.

### Date changes

11. When the dates change, milestones that are not done move with them (unlike Cue Command, which does not move them). Done milestones keep their dates. Milestones whose date was set by hand are flagged ("set by hand, not moved") for review (handoff §7).
12. Milestones whose new due date is already past are flagged as overdue right away, not hidden. Due dates stay on the exact day, even on a weekend or holiday, with the Task 3.1 holiday flag beside it.

### The 45-day marketing milestone

13. Every public event or production gets "Marketing materials submitted" due 45 days before the first date (Dillon 2026-11-05), whether or not a template is used, so the annual report count works for every event.
14. Until the portal's own event submission replaces the Google Form (after the annual reports launch), an AO member marks it done with the date the materials were submitted; CASWJ staff can correct it (decision 4).
15. The portal counts, per AO and reporting period, the events whose marketing milestone was done on or before its due date, for the annual report item "events with complete details and promotional materials 45 days ahead" (phase-2-inputs).

### Checks

16. Permissions and cross-AO isolation in the database.
17. Checked at desktop and 375 px, keyboard only, failing network.
18. Automated tests: timing in days, weeks, and months; before from the first date and after from the last; publishing versions; template edits never change existing events; no duplicates on a second apply; date changes move only open, not-hand-set milestones; the 45-day milestone on every public event and its count, including late and missing; isolation. Existing tests pass.

## Open decisions (proposed answer for each)

1. Templates. Answered by Dillon 2026-11-10: any number of named templates, as in Cue Command, each tagged with activity types (replacing the earlier "one per activity type"). An AO can add milestones on its own events but not change the masters; administrators edit masters (answered earlier the same day).
2. Productions with several dates. Answered by Dillon 2026-11-10: one set of milestones per production; "before" counts from opening night and "after" from closing night.
3. Starting templates. Answered by Dillon 2026-11-10: Dillon builds the templates later with the groups in the template creator; the Cue Command templates are not imported.
4. Marking the 45-day milestone. Answered by Dillon 2026-11-10: the Google Form retires once the portal launches; the portal's own event submission (marking this milestone itself) comes after the annual reports launch. Until then it is marked by hand.
5. Weekends. Answered by Dillon 2026-11-10: due dates stay on the exact day, with the holiday flag shown.
6. Applying a new template version. Answered by Dillon 2026-11-10: only by an administrator, only to events with no milestone started, with a preview.
7. Weekly marketing posts ("This Week in the Arts"). Answered by Dillon 2026-11-10: not an event template; belongs with Phase 6 marketing.
8. Template import. Proposed: no spreadsheet import in this task, since the Cue Command templates are not imported; templates are typed in the editor. A spreadsheet import (like Cue Command's) can be added later if needed. Answered by Dillon 2026-11-10: skip for now.
9. Reuse of the internship prototype. Proposed: reuse its milestone template table design; rewrite every access rule (plan decision 7).
10. Migration. Proposed: templates with versions, activity type tags, and milestones; production and event milestones with history; the 45-day count; access rules.
