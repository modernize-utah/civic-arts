# Cue Command production planner: reference for Task 3.3

Source: Dillon's export "cue-command-production-planner-export" (code from Cue Command commit 9c8a633, Oct 29, 2026; data pulled Nov 10, 2026), shared 2026-11-10. Read for the design of the portal's template creator only. The export's code and data are not copied here, and its templates are not imported (Dillon 2026-11-10).

## How it works

- Production: one event or project with a name, area, status (Planning, Active, On hold, Done), an event date (opening night or day of), and an optional target date. Cards show progress (tasks done of total) and the next open task.
- Script (template): a name, description, and a list of milestones. Each milestone has a title and a timing in days (positive before the event, negative after, 0 the event day), with optional per-milestone defaults (area, workstream, energy, time needed, time of day, notes).
- Editor: each row has a name, an amount, a unit (days, weeks, months) and before or after. Months count as 30 days; weeks are shown when the days divide by 7. Changes autosave about half a second after typing stops.
- Apply: needs an event date; confirms how many tasks will be added and how many are already past; each milestone becomes a task with deadline = event date minus days. The production remembers the last template applied.
- Import: CSV or pasted cells, with column guessing, matching, preview, and skipping names that already exist.

## Known gaps the portal fixes (Task 3.3)

- Applying the same template twice adds duplicates. The portal adds only missing milestones.
- Moving the event date does not move tasks already made. The portal moves milestones that are not done and flags those set by hand.
- One anchor date only. The portal counts "before" from the first date and "after" from the last (Dillon 2026-11-10).
- No versions. The portal publishes versions and never rewrites active events.

## Templates in the export (not imported)

City Hall Exhibit (8 milestones), Festival / Art in the Park (16), Music Concert (CASWJ) (14), Plein Air Festival (15), RSVP Art Class (9), Season Launch (9), Symphony Concert (empty placeholder), Theatre Production (CASWJ) (15 of 16; from the Into the Woods timeline in the Marketing Timeline Planner), This Week in the Arts (4; weekly post, Phase 6). Seven are marked as Claude drafts not yet checked against how CASWJ runs these events. None includes the 45-day marketing milestone.
