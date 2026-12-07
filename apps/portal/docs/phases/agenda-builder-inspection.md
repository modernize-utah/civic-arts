# Agenda builder inspection (Task 5.0, agenda part)

Status: Built ahead of approval at Dillon's request (2026-11-12); awaiting Dillon's review (Checkpoint 1). Draft. Documents only.

Scope: the board agenda builder part of Task 5.0 (docs/phase-5-plan.md). The wider Task 5.0 criteria (agreements, software, storage, rentals) were drafted in another session on branch claude/draft-phase-5-0 (docs/tasks/task-5-0-criteria.md there). This note reuses that draft's "What is already known" facts and its agenda builder questions 8 to 13 (marked "from the 5.0 draft" below) so Dillon sees one version.

## Result in one line

The prototype's source code was not found, and its data could not be read. Everything below about what the prototype does is inferred from table names only and is marked as such. Task 5.1 was therefore designed from the brief (docs/portal-handoff.md §15) and issue #25, not from the prototype.

## Where I looked

| Source | Result |
| --- | --- |
| Repositories this session can attach (list_repos, 2026-11-12) | Only caswj-admin/caswj-portal. No agenda builder or "web software tools" repository is reachable. |
| GitHub issue #25 | Table list, the storage bucket name, the open-access gap, and Dillon's access rule (below). Says the code and hosting are "not in the caswj-admin GitHub account". |
| supabase/production/tools-access.sql, legacy-move.sql, tests/db/production-start.test.mjs | The twelve tool tables keep public-key access on production; organizations and people moved to "legacy". The test builds stand-in tables with only id and name, so it says nothing about real columns. |
| docs/phase-2-inputs.md (Task 2.0, Volunteer hours note) | A separate intern prototype ("caswj-platform") had a database dump (internship-schema.sql) with board meeting and agenda item tables. Read in 2026-11-05 for structure only; its columns were not written down, and the dump is in the archived Shared Drive copy, which CLAUDE.md says not to rely on. Whether it is the same tool as the agenda builder is unknown (from the 5.0 draft). |
| The production database | Not queried. This session must not touch any database, and the connector is refused here. |

## What the prototype appears to do (inferred from table names only, not confirmed)

- agendas, agenda_sections, agenda_items: an agenda made of sections, each with items. Likely the heart of the tool.
- templates, template_sections, template_items: reusable agenda layouts that a new agenda is copied from.
- goals: unknown; possibly organizational goals shown on or linked to agendas.
- events, performances, event_tasks, template_tasks, settings: unknown; these look like event planning (possibly the intern prototype's event and milestone model, Phase 3), not agendas.
- agenda-attachments (public storage bucket): files attached to agendas or items. Public bucket means anyone with a file's address can open it.
- Access today (confirmed, issue #25): no row-level security on seven tables and "Allow all" on the rest; the public key is the portal's, so it is visible in the browser.
- Not known: minutes, approval, sign-in, who uses it, whether it is still in use, how agendas are shared or printed.

## Data model, as far as known

| Prototype table | Known columns | Portal record it would map to (Task 5.1) |
| --- | --- | --- |
| agendas | Not known | board_meetings (one agenda per meeting) |
| agenda_sections | Not known | No table: sections become agenda items of type "discussion" or a title prefix, or a later "section" field if Dillon wants it (decision 5 in the 5.1 criteria) |
| agenda_items | Not known | board_agenda_items (order, minutes, presenter, type) |
| templates, template_sections, template_items | Not known | Not built in 5.1 (see "What to drop"); later "Copy agenda from an earlier meeting" if wanted |
| goals | Not known | None; Open |
| agenda-attachments bucket | Not known (file types, count) | board_meeting_documents as links (5.1 stores links, not files) |
| events, performances, event_tasks, template_tasks, settings | Not known | Phase 3 event records, if they are the intern model; not part of 5.1 |

Name clash to avoid (confirmed): production already has public tables named agendas, agenda_items, agenda_sections, templates, goals, events, settings, and others. Every portal migration also runs on production, so the 5.1 tables are named board_meetings, board_agenda_items, board_meeting_documents, board_minutes_versions, board_action_items, and board_meeting_history. tests/db/production-start.test.mjs catches a clash.

## What to reuse

- The idea of an agenda as an ordered list of items, with attachments. Reused as board_agenda_items and board_meeting_documents.
- Dillon's access rule from issue #25 (board president, secretary, treasurer, and executive director change agendas; other board members view only). Reused as a new permission key, meetings.manage, that Dillon can give to a role for those officers; board reviewers read.
- Nothing from the prototype's code (not found) or its access rules (open to anyone; not reusable).

## What to drop

- Public-key access and the public storage bucket: every portal table has row-level security and the View-as guard.
- Templates, for now: one bounded task. Smaller option kept for later: "start from an earlier meeting's agenda" (one function, no template tables).
- goals, events, performances, tasks, settings: not part of agendas. Events belong to Phase 3.
- Agenda sections as a separate table, unless Dillon says sections matter (decision 5 in the 5.1 criteria).

## How existing agenda data could be migrated later (outline only, for Dillon's approval)

Nothing here is run. Every step needs Dillon's approval, and the production steps need Checkpoint 2.

1. Inputs from Dillon: where the code lives (question 8 below), whether the tool is still used, and an OK for a read-only look at the production agenda tables (structure and row counts only, as the 5.0 draft's decision 3 proposes).
2. Map: write the real columns of agendas, agenda_sections, agenda_items, and the bucket's file types into this note, with a column-by-column mapping to the 5.1 tables. Decide what to do with templates and goals.
3. Script (a file in supabase/production/, like legacy-move.sql): copy each agenda into board_meetings and its items into board_agenda_items, in order; sections become a title prefix or the section field (decision 5); attachments become board_meeting_documents links once the files are moved to a private location Dillon chooses (the bucket is public today). Mark every copied row with its source (a note "Imported from the agenda builder, agenda <id>") and the person who ran it. Refuse to run twice (as start.sql does).
4. Test the script in tests/db on stand-in tables with the real column names and made-up rows, as production-start.test.mjs does.
5. Dry run on production (counts only), then apply, each with Dillon's OK (Checkpoint 2). Check that counts match.
6. Close the gap in issue #25: once Dillon confirms nothing uses the old tables, remove the public key's access (revert tools-access.sql for agenda tables) and make the bucket private or move the files. Keep the old tables, unreadable from the website, until Dillon says to drop them (like the legacy section).
7. Real agendas are real records: retention rules (docs/retention-rules.md) must be approved before the import.

## Questions for Dillon

From the 5.0 draft (questions 8 to 13), still open:

8. Where do the agenda builder's code and hosting live, and who owns those accounts? Are they under admin@wjarts.org?
9. Who uses it today, and how do they sign in (if at all)?
10. How is an agenda built, approved, and shared? Are minutes kept in it?
11. What are templates, goals, events, performances, and tasks used for in it?
12. Which portal positions match "board president", "board secretary", and "board treasurer"? (The portal's positions are Chair, Vice Chair, Secretary, Treasurer, and others; there is no Executive Director position.)
13. Is it still in use, and must it keep working until Task 5.1 replaces it?

Added here:

14. May a session look at the production agenda tables read only (structure and row counts, no contents)?
15. Are agenda sections (for example "Reports", "Old business", "New business") important to keep as headings?
