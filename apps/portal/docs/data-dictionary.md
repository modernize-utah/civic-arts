| budget_sheet_links | The organization's Budget & Actuals Google Sheet for a fiscal year, shown on Budgets (migration 20261112000003, 2026-11-11) | organization_id and period_id (one per pair), url (https, up to 500 characters), updated_by, updated_at |
# Data dictionary

Status: Built as migrations in the code repo (supabase/migrations, commit 2267075). Not yet applied to caswj-portal-dev. Phase 1 holds sample data only.

Additions made while building: people.auth_user_id (links to the sign-in account); contacts.created_by; audit_events.organization_id (so AO leaders see only their AO's history); import_rows are unique per batch and row number; contacts.is_sample must be true (database-enforced for Phase 1); emails are trimmed and lowercased automatically; memberships.suspended_at and suspension_reason (suspend and reactivate without ending).

## Hard rules

- No table, form, or import may hold an individual youth participant record or youth name. WJYT youth data (Phase 2) will be aggregate counts and city-of-residence breakdowns only.
- No plaintext passwords or secret keys anywhere.
- Every write records who did it and when (audit_events).
- Ending a membership revokes access but keeps attribution.

## Phase 1 tables

| Table | Purpose | Key fields |
| --- | --- | --- |
| organizations | CASWJ and each AO | id, name, short_name (WJS, WJYT), kind (society, ao), active |
| people | One identity per adult person | id, display_name, email (unique, lowercased), city_of_residence (nullable), is_sample, created_by, created_at |
| allowed_emails | Emails registered by an admin before invitation; login is refused for anything not here and active | email, person_id, registered_by, registered_at, invited_at, revoked_at |
| roles | Admin-editable roles | id, name, description, scope (society, ao), active |
| permissions | Fixed list of actions the app checks | key (for example `people.invite`), description |
| role_permissions | Which actions each role allows | role_id, permission_key |
| memberships | Person holds a role in an organization | id, person_id, organization_id, role_id, starts_on, ends_on, created_by |
| contacts | Sample adult contacts for the import foundation | id, organization_id, name, email, phone, city_of_residence, category, source_import_id, is_sample |
| import_batches | One row per import attempt | id, organization_id, file_name, file_hash (blocks duplicate imports), row_count, status (previewed, committed, failed), error_summary, created_by |
| import_rows | Row-level results so failures are visible | batch_id, row_number, status, message |
| audit_events | Append-only history | id, actor_person_id, action, table_name, record_id, before, after, occurred_at |
| releases | Deployed version shown on screen | version, git_sha, released_at, notes |
| feedback | Requests to board or CASWJ admins, and page comments from the comment tool | id, submitted_by, directed_to (board, admin), body (up to 4,000), page_path, release_version, status (new, in_review, in_backlog, closed), created_at, kind (message, page_comment), comment_type (fix, feedback), target_label, target_text, target_locator, viewport_width, issue_number (GitHub issue that tracks it, 1 or more; set by administrators only, Task 7b) |
| feedback_replies | The thread under a feedback item: sender replies while not closed, administrator replies, and status changes with an optional note. Never edited or deleted | id, feedback_id, author, body (up to 2,000; optional on a status change), status_change, created_at |

## Open

- City of residence: free text or a fixed list?
- Demographic fields (Phase 2) and how unknown or declined answers are stored.
- Retention rules (must be approved before any real records).

## Task 5b: positions and onboarding (migration 20261105000001, built 2026-11-05, not applied to dev)

| Table | Purpose | Key fields |
| --- | --- | --- |
| positions | Jobs people hold (Chair, Vice Chair, Secretary, Treasurer, Marketing/Communications, Social Media, Fundraising Representative, Director, Producer, 24-hour contact). Separate from portal access roles | name, sees_onboarding (Chair and Vice Chair only; set by migration), active |
| person_positions | A person holding a position in one organization (CASWJ or an AO) | person_id, organization_id, position_id, starts_on (default today in Utah), ends_on |
| onboarding_items | Checklist items | name, every_year, automatic ('portal_access' or blank), active |
| onboarding_groups | Admin, Staff, Board member, AO committee member, Key volunteer, Volunteer | name, chair_visible, active |
| onboarding_group_items | Which items a group starts with, in order | group_id, item_id, position |
| person_onboarding_groups | A person's group for one organization; a person can have several | person_id, group_id, organization_id |
| person_onboarding_items | The items on a person's checklist (copied from groups when given; later group edits do not change it) | person_id, item_id |
| onboarding_completions | Each time an item is marked done. Never deleted; mistakes are undone and both stay | person_id, item_id, done_on (not in the future), recorded_by, undone_at, undone_by |

Records only done and the date. No signed documents, background check results, or youth records.

## Task 6: contact import (migration 20261105000004, applied to dev 2026-11-05)

| Change | Detail |
| --- | --- |
| import_batches | status adds cancelled; added_count, skipped_count, finished_at, finished_by. The same file (by content fingerprint) is blocked while a preview is open or after it is saved; failed and cancelled attempts can be retried |
| import_rows | status is ok (ready), error (problem), skipped (already a contact), or added; field (which field the problem is about); data (the mapped fields only: name, email, phone, city_of_residence, category; the database refuses any other key) |
| contacts | one contact per email in an organization (unique index); category and city of residence are free text |
| permissions | contacts.import removed (imports are administrator-only, decision 5) |
| list_contacts() | contacts with their source file, date, and who added them, for anyone with contacts.read in that organization |

Row numbers are spreadsheet rows (the heading row is row 1). Limits: CSV only, 1 MB, 2,000 rows.

## Task 9 changes (migration 20261105000005)

| Change | Detail |
| --- | --- |
| permissions | orgs.read_all added: read people, contacts, and history in every organization. Counts only through a CASWJ membership |
| role_permissions | CASWJ staff role holds orgs.read_all |
| my_access() | adds reads_all_orgs (true for CASWJ staff), used only for page wording |

## Task 2.1 changes (migration 20261105000006)

| Table | Purpose | Key fields |
| --- | --- | --- |
| reporting_periods | Periods that reported numbers belong to | id, kind (calendar_year, fiscal_year, season, grant, custom), organization_id (empty for calendar and fiscal years, required for seasons), name, starts_on, ends_on, archived_at, created_by, created_at, updated_at |

Rules: end on or after start; calendar years January 1 to December 31 and fiscal years July 1 to June 30, one of each per year; seasons of one organization never overlap (archived ones included); grant and custom periods may overlap; an active organization is required; never deleted, archived instead.

## Task 2.2 changes (migration 20261105000007)

| Table | Purpose | Key fields |
| --- | --- | --- |
| metrics | What each reported number is (labels) | id, name (unique, any case), area (programs, attendance, participation, volunteers, finance, locations, venues, compliance, website), reported_by (each_ao, caswj), source, frequency (per_event, per_rehearsal, monthly, per_period), status (confirmed, open), current_version, retired_at |
| metric_versions | What each reported number means, numbered; never changed or deleted | metric_id, version, definition, unit (count, percent, dollars, hours, status), calculated, formula (required when calculated), period_type (calendar_year, fiscal_year, season, any), effective_on (empty for version 1), reason (required after version 1) |
| add_metric() | Adds a metric and its version 1 in one step | runs as the caller, so only administrators succeed |

Starting list: 36 metrics from docs/tasks/task-2-2-criteria.md (Appendix). Numbers added in later tasks will point at a metric version.

## Task 2.3 changes (migration 20261106000001)

| Table | Purpose | Key fields |
| --- | --- | --- |
| report_values | One number per organization, period, metric, and month (0 for per-period metrics, 1 to 12 for monthly) | organization_id, period_id, metric_id, month, metric_version_id (the version in effect for the period), value (empty means not entered; 0 is zero), is_estimate, note (up to 500), row_version (goes up on every save), created_by, updated_by, updated_at |
| report_value_history | Every saved state of every number | value_id, organization_id, row_version, metric_version_id, value, is_estimate, note, changed_by, changed_at |
| report_submissions | Whether an organization's numbers for a period are locked | organization_id, period_id, locked, submitted_by, submitted_at |
| report_submission_events | Each submit and reopen | submission_id, organization_id, action (submitted, reopened), reason (required to reopen), actor_person_id, created_at |
| save_report_value() | The only way to save a number: checks access, lock, the version the screen last saw (refuses report_conflict), unit, reported-by, frequency, and period type | runs with its own checks; tables allow reading only |
| submit_report(), reopen_report() | Lock and unlock; reopen is administrators only, with a reason | |
| my_report_orgs(), report_people() | Organizations the person may see numbers for; names of people who saved or submitted them | |

Entered in Task 2.3: per-period and monthly metrics that are entered (not calculated, not status). The screen shows the five in decision 1. WJYT: organization totals only; no person columns.

## Task 2.4 changes (migration 20261106000002)

| Table | Purpose | Key fields |
| --- | --- | --- |
| venues | Shared list of places of activity, kept by administrators | name (unique, ignoring case), street, city, zip (5 or 9 digits), county, state (UT only), capacity, retired_at |
| venue_setups | Named seating layouts at a venue, each with its own capacity (Task 2.4c); kept by administrators, retired never deleted | venue_id, name (unique within the venue, ignoring case; up to 80), capacity (0 or more), notes (up to 500), is_usual (at most one per venue, never a retired one), retired_at, created_by |
| productions | One show or concert per organization, grouping its items | organization_id, name (unique per organization while not removed), removed_at, removed_by, removed_reason |
| program_items | One dated event or rehearsal | organization_id, kind (event, rehearsal), item_date, name, activity_type (events: class, festival_day, performance, film_lecture, workshop, exhibition_day, virtual_live, audition), rehearsal_kind (rehearsals: full_group, sectional, tech_dress, member_class), venue_id or venue_other (not both), setup_id (events only; a setup of the same venue, Task 2.4c), production_id, is_free, residency_method (ticketing, sign_in, estimate), cancelled_at, removed_at, removed_reason, row_version |
| program_item_history | Every saved state of every item | item_id, organization_id, row_version, action (added, changed, cancelled, restored, removed), details (the item fields at that point), reason, changed_by, changed_at |
| item_values | One count per item and metric | item_id, metric_id (unique together), metric_version_id (the version in effect on the item date), value (empty means not entered; 0 is zero), is_estimate, note, row_version |
| item_value_history | Every saved state of every count | value_id, row_version, value, is_estimate, note, changed_by, changed_at |
| app.item_metrics | Which metric plays which role in the count rules | role (attendance, west_jordan, other_residents, capacity, free_used, sold, complimentary, checked_in), metric_id |

Functions (the only way to write; tables allow reading only): add_program_item, find_program_item, update_program_item, set_program_item_cancelled, remove_program_item, save_item_value, add_production, rename_production, remove_production, program_item_locked. Count rules in the database: residents cannot exceed attendance, free or discounted tickets used cannot exceed attendance, checked in cannot exceed issued (each only when the numbers are entered).

New metrics: Tickets sold, Complimentary tickets, Tickets issued (calculated), Tickets checked in, Participants enrolled for a rehearsal. "Participants expected at a rehearsal" renamed "Participants called to a rehearsal". Four rehearsal metrics confirmed at version 2, effective 2026-01-01.

No field holds a person's name, contact, age, or address. WJYT: totals only.

## Task 2.4b changes (migration 20261106000003)

| Table | Purpose | Key fields |
| --- | --- | --- |
| enrollment_counts | One count per organization, calendar-year period, breakdown metric, and category | organization_id, period_id, metric_id, category (all; an age range, role, or source key from the form; a 5-digit ZIP or not_valid), metric_version_id, value (empty means not entered; 0 is zero), is_estimate, note, row_version |
| enrollment_count_history | Every saved state of every count | count_id, row_version, value, is_estimate, note, source (typed or csv), import_id, changed_by, changed_at |
| enrollment_imports | Each administrator count from the website export | organization_id, period_id, fingerprint (SHA-256 of the file, never the file), rows_counted, rows_skipped, created_by, created_at; unique per organization, period, and fingerprint |
| app.enrollment_metrics | Which metric is which breakdown | role (total, west_jordan, other_residents, age_range, zip, role, heard), metric_id |

Functions: save_enrollment_count (typed, autosave) and replace_enrollment_counts (administrators; counts made on their own device). Rules in the database: calendar-year periods only; categories are the form's choices; whole numbers 0 or more; age ranges, ZIP codes, and West Jordan plus other residents each add up to no more than the total. Metric frequency gains "enrollment" (From the enrollment form); seven new metrics. Organizations of either kind may hold counts (CASWJ: General Volunteer/Participant).

No table holds a name, email, phone, address, free text from the form, accessibility information, or one row per person. Age range and ZIP are separate breakdowns, never crossed.

## Task 2.5 changes (migration 20261106000004)

| Table or column | Purpose | Key fields |
| --- | --- | --- |
| metrics.entry | How the number gets into the portal (decision 16). Only "typed" metrics get a box on the Reporting page | typed (People type it in), import (From an import), events (Worked out from events or enrollment), calculated (Calculated from other numbers). Typed only for per-period or monthly metrics |
| report_goals | One goal per organization, period, and metric | organization_id, period_id, metric_id (unique together), metric_version_id (the version in effect for the period), target (empty means no goal; 0 is a goal), at_most (false: at least, more is better; true: at most, less is better), note, row_version |
| report_goal_history | Every saved state of every goal | goal_id, row_version, metric_version_id, target, at_most, note, changed_by, changed_at |
| app.total_metrics | Which total metric plays which part | role (activities, free_activities, rehearsals, attendance, west_jordan, other_residents, unknown, free_used, sold, complimentary, issued, checked_in, site_visits_year), metric_id |

Functions: save_report_goal (AO leaders and administrators; autosave with the conflict check; refuses Open, monthly, per-event, status, wrong period type, and the other organization kind) and item_totals (counts and sums from events and rehearsals for one organization and a span of dates, for anyone who may see its numbers). save_report_value now refuses metrics not set to "People type it in" (Volunteer hours, an import, can no longer be typed). add_metric takes the new setting.

Totals rules: Activities are events that are not auditions, not cancelled, and not removed; Rehearsals held leaves out cancelled and removed rehearsals; each sum counts only activities with that number entered, and reports how many were entered, missing, or estimated. Comparisons, goal status, and the yearly website site visits are worked out on the page (lib/reporting/compare-format.ts, lib/reporting/totals.ts).

New metrics (version 1, calendar year, per period, confirmed): Attendance, period total; West Jordan residents at events, period total; Non-West Jordan residents at events, period total; Residency unknown at events, period total; Free or discounted tickets used, period total; Tickets sold, period total; Complimentary tickets, period total; Tickets issued, period total; Tickets checked in, period total (all calculated from events); Website site visits, yearly (calculated, CASWJ); Website unique visitors, yearly (typed from Wix's yearly report, CASWJ).

No field holds a person's name, contact, age, or address. WJYT: totals only.

## Tasks 2.6 to 2.8 (built 2026-11-06)

| Table | Purpose | Key fields |
| --- | --- | --- |
| budget_lines | The Budget Template's lines (59), administrator-maintained | category (earned, public, private, expense, inkind), grp, name, match_names (sheet spellings), is_other, sort, active |
| budget_imports | Each budget file imported for an organization and fiscal year; the newest (highest seq) is current | seq, fingerprint (unique per organization and year), file_name, rows_ready, rows_problem, problems (row and reason), total_warnings, notes (2,000 characters), created_by |
| budget_import_lines | The General Operating figures of one import | line_id, item_name (itemized Other lines), proposed, projected, actual (blank is null, not zero), row_number |
| budget_approvals | The Board's approval (number 1) and amendments (2 and up) | kind, decided_on, note, reason (required for amendments), from_import_id |
| budget_approval_lines | The approved or amended amount per line | line_id, item_name, amount |
| volunteer_task_categories | The 13 task categories from the Volunteer Hours template | name, sort, active |
| volunteer_imports | Each volunteer file (Volunteer Log or Clockify) for a calendar year | kind, fingerprint (unique per year), organizations, rows_ready, rows_problem, problems |
| volunteer_entries | One time entry | organization_id, entry_date, project, task_category_id, hours (more than 0, at most 24), volunteer_name and volunteer_email (adults only), youth_label ("Youth N", never with a name or email), entered_by, row_number |
| volunteer_current | Which import is the year's entries for each organization | organization_id, period_id, import_id |

## Phase 4: monthly check-in and annual report (Tasks 4.1 to 4.3, migrations 20261110000001 and 000002)

| Table | What it holds | Key fields |
| --- | --- | --- |
| monthly_checkins | One AO's check-in for a month; locked once submitted | organization_id, year, month, locked, submitted_by, submitted_at |
| checkin_answers | The five written answers (story, went_well, caswj_help, coming_up, budget), up to 3,000 characters | checkin_id, question, body, row_version |
| checkin_answer_history | Every saved state of an answer | answer_id, row_version, body, changed_by, changed_at |
| checkin_events | Each submit and reopen (reopen needs a reason) | checkin_id, action, reason, actor_person_id |
| report_photos | Photos for a check-in or an annual report; the file is in the private Storage bucket report-photos; removing hides it | organization_id, checkin_id or report_year, storage_path, content_type (JPG, PNG, HEIC), byte_size (up to 10 MB), photographer (required to submit or approve), caption |
| report_years | A report year's dates (Utah time) | year, opens_at, deadline_at, board_review_starts_on, board_review_ends_on, board_meeting_on, finalized_on |
| report_questions | The question list per year, with versions | year, key, version, section, position, label, title, prompt ({year}, {next_year}, {fy_current}, {fy_next}), factors, answer_type (text, number, entries, venue_capacity), max_entries, required, shows, retired_at |
| annual_reports | One AO's report for a year: lock, acknowledgment, earlier report link | organization_id, year, locked, open_after_deadline, submitted_by, submitted_at, ack_name, ack_role, ack_date, prior_report_url |
| report_answers | One answer, tied to the question version it was saved against | report_id, question_key, question_id, text_value, number_value, list_value, row_version |
| report_answer_history | Every saved state of an answer | answer_id, row_version, question_id, values, changed_by, changed_at |
| report_section_approvals | Each section's approval and lock | report_id, section, approved, approved_by, approved_at |
| annual_report_events | Each approve, unlock, submit, and reopen | report_id, action, section, reason, actor_person_id |

## Step 12: formatted written answers (FLD-15, migration 20261116000007)

| Table | What it holds | Key fields |
| --- | --- | --- |
| checkin_answers, report_answers (new field) | The formatted answer as a small document (FLD-15): paragraphs (indent 0 to 3), bulleted and numbered lists up to three levels (a top-level list may be indented 0 to 3, from 0.31.1), line breaks, bold, italic, underline and links (https, http or mailto, up to 2,048 characters). Up to 30,000 bytes. Null for answers saved before Step 12, which show as plain text | checkin_answers.body_doc, report_answers.text_doc (jsonb) |
| checkin_answer_history, report_answer_history (new field) | The document of each saved state, so history keeps the formatting | body_doc, text_doc (jsonb) |
| body, text_value (changed meaning) | With a document, the plain-text copy made by the database from it (paragraphs on their own lines, list items starting with "• " or "1. ", two spaces per level). The 3,000-character limit applies to it; the browser's text is not used | |
| Refusal bad_format | save_checkin_answer (new last argument p_doc) and save_report_answer (p_value.doc) refuse any document outside the allowed parts, or over 30,000 bytes: "Not saved. The formatting could not be read. Your typing is kept." | app.rich_text_plain |
| annual_finals.snapshot (new entry) | Each answer carries "doc" in snapshots finalized after Step 12; earlier snapshots have none and show as plain text | answers.<key>.doc |

## Phase 4: staff review, board scoring, and final reports (Tasks 4.4 to 4.6, migration 20261111000001)

| Table | What it holds | Key fields |
| --- | --- | --- |
| annual_reports (new fields) | Ready for the Board, and the Board's results recorded by administrators | ready_for_board, ready_by, ready_at, board_feedback (up to 6,000 characters), funding_percent (0 to 100), results_updated_by, results_updated_at |
| report_comments | Staff comments on a submitted report (section or question) and replies from staff or the AO; resolved comments stay | report_id, organization_id, year, section, question_key, reply_to, body (up to 3,000), is_staff, row_version, author_id, resolved_at, resolved_by |
| report_comment_history | Every saved state of a comment or reply | comment_id, row_version, body, changed_by, changed_at |
| rubric_criteria | The Board Member Rubric per year (18 criteria for 2026, from the template); a new year copies the previous one | year, key, score (wellness or impact), position, title, prompt |
| board_scorecards | One member's scorecard for one AO and year, with the recommendation; administrators' cards are not counted | organization_id, year, member_id, counted, conflict, full_funding, rationale, conditions, priorities, row_version |
| board_scores | One criterion score, 0 to 10 | scorecard_id, criterion_key, score |
| board_score_history | Every change to a scorecard (scores and recommendation) | scorecard_id, field, value, changed_by, changed_at |
| board_places | Where each member left off (Next, Save and exit) | member_id, year, organization_id |
| annual_finals | Frozen, versioned final reports; the snapshot holds the report, numbers, compliance, photos, rubric, and the Board's averages, feedback, and percentage (never individual scores); the PDF is in the private bucket final-reports | organization_id, year, version, status (final or not_submitted), snapshot, reason (required from version 2), pdf_path, finalized_by, finalized_at |

Score math: each score is the average of its 9 criteria; overall is 40% Wellness plus 60% Impact; one decimal. Averages count only complete (18 of 18), counted, non-conflict scorecards.

## View as (issue #22, migration 20261111000002)

| Table | What it holds | Key fields |
| --- | --- | --- |
| view_as_sessions | Each time an administrator views the portal as a role or a person; history kept | admin_id, mode (role or person), person_id (the stand-in or the viewed person), role_id, organization_id, position_id (Chair or Vice Chair, optional), label, writable (dev role views only), environment, started_at, expires_at (60 minutes), ended_at, end_reason (stopped, replaced, signed_out) |
| people (new field) | stand_in_for: set on an administrator's hidden stand-in account (no sign-in, never listed) | stand_in_for |
| app.settings | Per-project settings, not readable through the API; environment = development on dev only (missing means production) | key, value |

## Board meetings (Task 5.1, migrations 20261115000001 to 000003; approved 2026-11-15; on dev and production in 0.24.0)

Named board_* on purpose: production already has the agenda builder's public tables (agendas, agenda_items, ...; issue #25). Every change goes through a database function that checks permission and row version and writes history; nothing is deleted.

| Table | What it holds | Key fields |
| --- | --- | --- |
| positions.board_seat (new column) | Holding this position at CASWJ is a board seat (read access, minutes roll call). Set by migration: President, Vice President, Secretary, Treasurer, Board Member | boolean |
| board_meetings | A meeting, its agenda approval (the President, or an administrator for the President), and its minutes state | title, meeting_on, start_time (Utah), location, notes, cancelled_at, agenda_approved_on, agenda_approved_by, agenda_approved_for_president, minutes_version, minutes_approved, row_version |
| board_agenda_items | Ordered, timed agenda items | meeting_id, position, title, item_type (report, decision, discussion, consent), presenter_id or presenter_name, minutes, details, source_kind (report_section or feedback) with source_org_id, source_year, source_section or source_feedback_id, removed_at, row_version |
| board_meeting_documents | Document links (https) on a meeting or one item | meeting_id, agenda_item_id, label, url, added_by, removed_at |
| board_minutes_versions | Every saved version of the minutes; approved_on set by a Passed vote | meeting_id, version, body, saved_by, saved_at, approved_on, approved_by, approved_recorded_at |
| board_minutes_votes | The board's roll-call vote on one minutes version; Failed votes kept; one Passed per version | meeting_id, version, voted_on, motion, mover_id, seconder_id (different seat holders), result (passed or failed), recorded_by, recorded_at |
| board_minutes_vote_members | Each seat holder's vote on the vote date | vote_id, person_id, vote (yes, no, abstain, absent) |
| board_action_items | Action items with an owner (a portal account or a typed name) and due date | meeting_id, agenda_item_id, title, owner_id or owner_name, due_on, done_at, done_by, removed_at, row_version |
| board_meeting_history | One line per change, approvals included (no minutes text) | meeting_id, action, details, note, changed_by, changed_at |

## Launch checklist (migration 20261112000007)

| Table | What it holds | Key fields |
| --- | --- | --- |
| launch_ticks | Hand ticks on the Launch page; never deleted: unticking fills the untick fields, ticking again adds a row | step_key (one of the 11 hand steps in lib/launch.ts), ticked_by, ticked_at, unticked_by, unticked_at, untick_reason (required to untick, up to 500 characters) |
| allowed_emails (existing field, newly filled) | invited_at is set to the moment "Announcement sent" is ticked, for every current entry without one | invited_at |

Automatic steps store nothing: public.launch_facts() reads organizations, roles, reporting periods, report years, memberships, budget imports and sheet links, volunteer imports and entries, enrollment counts, venues, onboarding items and groups, View as sessions, and the sign-in list.

## Fishbone tool (migration 20261113000001)

Public, no-login board at /fishbone-tool. All tables carry the history and View as triggers and are published for Realtime.

- fishbone_boards: one row per board, found by `slug` (`main` for the meeting). `title`, `session_date`, `problem` (the goal in the head), `saved_id` (saved copy last opened), `seeded`, `updated_at` editable by visitors while unlocked. `locked` only from the SQL editor: true makes the board read-only.
- fishbone_bones: the angled ribs. `name` (40 characters), `sort_order`.
- fishbone_notes: one cause on a bone of the same board. `body` (1 to 280), `author_name` and `color` as typed by the visitor, `client_id` (random per browser).
- fishbone_color_claims: one color per person per board (primary key board and color). Ten allowed colors.
- fishbone_saved: saved copies of the whole board as `payload` (JSON under 200 KB), `title`, `session_date`, `saved_by`.
- Migration 20261113000002: fishbone_boards.created_at (when the board was started; counts toward the daily cap). public.fishbone_new_board() starts a board with six empty bones and returns its slug (8 characters from a-z and 2-9 without look-alikes); at most 20 boards started in any 24 hours.
- Migration 20261114000001: public.fishbone_new_board() starts a board with no bones (same daily cap, lock, and grants). `seeded` is now always true and no longer read by the page; it only keeps pages loaded before 0.22.2 from adding six bones to an empty board.

## Email reminders Part 1 (migrations 20261116000001 and 000002; criteria approved 2026-11-15; on dev, not shipped)

| Table | Field | Meaning |
| --- | --- | --- |
| reminder_settings | (one row) | Portal-wide reminder settings. emails_on (On or Paused; starts Paused), checkin_on, annual_on, onboarding_on, weekly_on (each type on or off), checkin_days_before (0 to 30, starts 7), checkin_due_today (starts on), checkin_days_after (0 to 30, starts 3), weekly_day (0 Sunday to 6 Saturday, starts Monday), dev_test_list (addresses dev may email; ignored on production), run_key_set_at and run_key_set_by (when the scheduled run key was last made), row_version, updated_by, updated_at |
| reminder_ticks | reminder_type, role_id or position_id | One row per tick: which role gets check-in, annual report or weekly summary reminders, or which position (Chair, Vice Chair) gets onboarding reminders. No rows at start |
| reminder_log | person_id, email | Who the email went to and the address used |
| reminder_log | organization_id, reminder_type, item_key, step | Which AO and item (checkin:<org>:<yyyy-mm>, annual:<org>:<year>:<section>, onboarding:<person>:<item>, weekly:<date>) and which step (due_soon, due_today, overdue, admin, weekly) |
| reminder_log | details, note | What the email said: item name, AO, due date, page path (weekly: counts by AO). The administrator's note, up to 500 characters. No answers, no youth data |
| reminder_log | sent_by, sent_on | The administrator who sent it (empty for the daily run) and the Utah day |
| reminder_log | status, reason, finished_at | pending, sent, failed (with the reason) or skipped (paused, type_off, dev) |
| reminder_log | retry_of | The failed line this one retries (each line retried at most once) |

The scheduled run's key is kept only as a SHA-256 hash in app.settings (reminder_run_key_sha256). The key itself is CRON_SECRET in Vercel. Sending uses REMINDER_SMTP_USER and REMINDER_SMTP_PASSWORD in Vercel.

## Email reminders Part 2: personal reminders (migration 20261116000005; criteria approved 2026-11-16)

| Table | Column | Meaning |
| --- | --- | --- |
| reminder_settings | personal_on | Personal reminders On or Off for everyone (starts On; nothing goes out while Paused) |
| personal_reminders | person_id | The owner. Only they read or change the row |
| personal_reminders | kind, ref, item_key | Which item: checkin {org, year, month}, annual {org, year, section}, onboarding {person, item, org}, action {id}; item_key as in reminder_log, or action:<id> |
| personal_reminders | details | Item name, AO, due date and page path, kept for display when the item cannot be read. No answers |
| personal_reminders | start_on, frequency | The date (Utah) and once, daily, or weekly on that weekday |
| personal_reminders | note | The owner's note, up to 200 characters. Never copied to the log or the change history |
| person_preferences | person_id | The person (primary key). Removed with the person. Only they read the row, by their real sign-in; administrators cannot read or change anyone else's (Style batch 5) |
| person_preferences | theme | device (Match my device, the default; also when there is no row), light or dark. Changed only through set_my_theme, refused during View as |
| person_preferences | updated_at | When the choice last changed |
| personal_reminders | status, last_sent_on, ended_at | active, paused (no access right now), sent (a once reminder went out), done (item done or removed), missed (once, more than 7 days late), removed |
| personal_reminders | row_version, created_at, updated_at | Stale-page check and times |
| reminder_log | reminder_type, step | Also personal (one line per person per item per Utah day; no note stored) |

## Step 13: Organization profile, documents and finance forms (migrations 20261117000004 to 000006; live in 0.33.0)

| Table | Column | Meaning |
| --- | --- | --- |
| org_profiles | organization_id | The AO (primary key). One row per AO; it carries over year to year |
| org_profiles | mission, privacy, ai | The plain-text copy of each written answer (up to 3,000 characters), made by save_org_profile |
| org_profiles | mission_doc, privacy_doc, ai_doc | The FLD-15 formatted answer (allow-listed document) |
| org_profiles | channels | Ticked channels from the fixed list: band_app, google_chat, caswj_email, google_meet, mailchimp (approved); facebook_messenger, personal_email (to avoid) |
| org_profiles | other_channel | The Other box, up to 100 characters. Filled in, or an avoided tick, marks the report's Organization section Needs attention |
| org_profiles | mission_version, privacy_version, ai_version, channels_version | One version per field, so two fields saving at once never refuse each other |
| org_profiles | row_version, updated_by, updated_at | Any change to the profile, who and when |
| org_profile_history | field, version, text_value, text_doc, channels, other_channel, changed_by, changed_at | Every saved change to one field |
| org_documents | document_key, version | One row per version; versions of one document share a key; the newest version not removed is listed |
| org_documents | name, storage_path, content_type, byte_size | Short name (up to 80), the file in the private bucket org-documents (<organization id>/<random>.pdf or .docx), PDF or DOCX, up to 10 MB |
| org_documents | uploaded_by, uploaded_at, removed_by, removed_at | Who added it and when; Remove hides it (kept permanently, never deleted) |
| finance_form_links | name, url, position, active | A finance Google Form (address starts with https://docs.google.com/forms/), its order, and whether it shows. No rows are seeded; administrators add them |
| finance_form_links | row_version, created_by, created_at, updated_by, updated_at | Stale-page check and attribution; every change is also in the change history |
| finance_form_links | icon | Added in 0.35.0 (Step 15, see below): the chip icon, one of the 8 keys in app.finance_form_icons(); default receipt |
| annual_reports | organization_snapshot | The Organization profile as it was at submit (answers, channel ticks, documents with versions). Cleared on reopen; finals use it |

The annual report's sections now start with organization (app.report_sections()). Documents may name adult committee members; never youth.

## Step 14: season calendar (0.34.0, migration 20261117000007)

Dates and logistics only. No field holds a person's name, contact, or a youth's details.

| Table | Field | Meaning |
| --- | --- | --- |
| season_events | organization_id or partner_id | Exactly one: an AO or CASWJ, or a calendar partner |
| season_events | name, venue_id, venue_note | Event name (up to 120), a venue from the Venues list, and the space or a place not on the list (up to 120) |
| season_events | start_date, end_date, start_time, end_time | One day or a run of days; all day when the times are blank |
| season_events | start_week | Worked out by the database (app.portal_week): Sunday to Saturday, week 1 contains January 1. Not taken from the sheet |
| season_events | status, changed_after_confirm | Tentative, Confirmed, or Cancelled; set when an AO leader changes a Confirmed event (it goes back to Tentative) |
| season_events | notes | Up to 1,000 characters; never sent to Google |
| season_events | import_id, removed_at, removed_by, removed_reason, row_version, created_by, updated_by | Which import added it; a wrong entry is removed with a reason, never deleted; attribution |
| season_event_history | row_version, action, details, reason, changed_by, changed_at | Every add, import, change, confirm, set back, cancel, and removal |
| season_event_imports | file_name, rows_added, rows_skipped, rows_failed, problems, dismissed_at | One row per import; problems (row number and reason) stay shown until dismissed |
| season_event_sync | event_id, target, calendar_id, google_event_id, sent_version, cancelled, last_sent_at, last_problem | One row per event and Google copy (venue or CASWJ Events); written only by the server during an administrator's request |
| calendar_partners | name, short_name, retired_at | Groups that are not organizations in the portal (Sky Island Quartet), used only on the Calendar |
| calendar_settings | google_sync_on, caswj_events_calendar_id, marketing_planner_url | One row: sending to Google (starts Paused), the CASWJ Events calendar ID, the planner address (https) |
| venues | google_calendar_id | The venue's Google calendar, if it has one |

## Step 15: Finance forms page (0.35.0, migration 20261118000001)

The finance Google Forms left the annual report and have their own page, /finance-forms. No new table; no seed data.

| Table or function | Field | Meaning |
| --- | --- | --- |
| finance_form_links | icon | The chip icon (Lucide name), picked by administrators. Must be one of app.finance_form_icons(): credit-card, file-check, arrow-left-right, banknote, trending-up, receipt, file-text, hand-coins. Default receipt. Kept in the change history with the rest of the row. The migration set the five production forms by name: Expense Card Tracking credit-card, Check Request file-check, Reimbursement Form arrow-left-right, General Operating Expense Tracking banknote, Income Form trending-up |
| app.finance_form_icons() | | The fixed list of 8 icon keys; one place, used by the column check and save_finance_form |
| public.sees_finance_forms() | | True for an active person who is an administrator, CASWJ staff, has a current membership or position in an active AO, or holds a finance position (such as Treasurer) in any active organization. Board reviewers with no AO role: false. Follows the viewed person during View as |
| public.my_finance_forms() | id, name, url, icon, form_position | The active forms in order, for the Finance forms page; no rows unless sees_finance_forms(). The table itself stays administrator-only |
| public.save_finance_form(p_id, p_name, p_url, p_position, p_active, p_expected, p_icon) | | Administrators add or change a form. p_icon null keeps the current icon (receipt on a new form). Refusals: bad_form, bad_icon, form_conflict, not_allowed. Replaces the six-argument version |
| public.report_finance_forms(report id) | | Removed in 0.35.0: the annual report no longer shows finance forms |

## External services (migration 20261119000001, built 2026-11-19, not applied to dev)

A registered service may sign people in, read the published directory, and receive events. Each grant is separate. An empty organization allow-list grants nothing. No youth record is a resource. Portal permission keys are not copied into another service's token.

| Table or function | Purpose |
| --- | --- |
| service_scopes | Fixed list: openid, profile, email, memberships, and the five read scopes |
| service_clients | One external service. client_id is public. status is active or revoked. public_client has no secret. skip_confirmation is only for a service CASWJ runs. secret_hash is sha256; the secret is shown once |
| service_domains | Host names a callback or webhook may use. localhost is allowed for a callback |
| service_redirect_uris | Exact callback URLs. https, or http on localhost. The host must be an authorized domain |
| service_client_organizations | Organizations the service may see |
| service_client_scopes | Scopes the service may request |
| service_api_tokens | Hashed bearer tokens for a service reading on its own, with no person attached |
| oauth_authorization_codes | One-time codes, 5 minutes, PKCE S256, stored as a hash |
| oauth_access_tokens | Person access tokens, 15 minutes, stored as a hash |
| oauth_refresh_tokens | 14 days, rotated on use, stored as a hash |
| webhook_subscriptions | HTTPS URL on an authorized domain, event types, optional organization, and the signing secret as ciphertext (v1:) |
| webhook_events | Public event envelope written in the same transaction as the directory change |
| webhook_deliveries | Pending, delivered, or failed. Retried with backoff, then failed after 8 attempts |
| public.integration_list | Read API. Checks the bearer token again, then the client, scope, and organizations. A person token is also limited to organizations that person may read |
| public.exchange_service_code, public.refresh_service_token | Token endpoint. Callable without a portal session |
| app.project_directory_event | Turns a change to people, allowed emails, organizations, roles, memberships, or position holdings into a public event |

Sign-in JWTs are signed in the app (RS256) and are not the portal's session cookie. The private key stays in OIDC_SIGNING_KEY. Webhook ciphertext needs INTEGRATION_SECRET_KEY. The daily delivery run needs INTEGRATION_RUN_KEY, created on the Services page.
