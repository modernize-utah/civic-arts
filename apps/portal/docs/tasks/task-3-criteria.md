# Task 3: Schema and row-level security

Status: Approved by Dillon 2026-11-04. Built and passing locally (commits 2267075 and 9a17d17, 28 tests, `npm run test:db`), pushed to GitHub. Not yet applied to caswj-portal-dev.

Added at Dillon's request: criterion 4 also covers suspension. A suspended membership grants nothing on the next request, reactivation restores it, only administrators can do either, and both are in the history.

Clarification found while building: Postgres refuses a blocked insert with a permission error, but a blocked update or delete simply changes zero rows. The tests check that zero rows changed and the data is untouched. The server layer (Tasks 5 and 6) must report zero affected rows as "not allowed".

## Who and what

- Builds the Phase 1 tables in docs/data-dictionary.md as versioned migration files in the repository (supabase/migrations).
- No user interface in this task. Sign-in is Task 4.
- Sample data only: a seed file with fictional people in CASWJ, WJS, and WJYT. No youth records of any kind.

## Acceptance criteria

1. Every table has row-level security turned on. A table without it fails the test run.
2. For cells marked Open in docs/permissions-matrix.md, only system administrators are allowed until Dillon decides. Loosening one later is a new migration, not an edit.
3. A member of WJS cannot read, add, change, or delete WJYT people, contacts, imports, or audit rows, and the reverse. Tested by signing in as sample users, not by trusting the interface.
4. A membership with an end date in the past grants nothing on the next request. Its past audit rows still name that person.
5. audit_events is append-only: nobody, including administrators, can change or delete a row through the app's keys.
6. Every insert, update, or delete on the Phase 1 tables writes an audit_events row with who, what, and when.
7. Emails are stored lowercased and must be unique, so the same person cannot be registered twice by capitalization.
8. import_batches rejects a second import of the same file to the same organization (same file hash).
9. No table has a field for youth names, birth dates, or individual youth records.
10. Migrations apply cleanly to an empty database, and the seed loads without errors.

## Failure handling

- A refused action returns a permission error, not an empty success.
- Tests run on a local, throwaway database first. Applying migrations to caswj-portal-dev is a separate step that needs Dillon's approval.

## Open decisions this task does not make

Who may invite, assign roles, view contacts outside their AO, and read audit history (see permissions matrix). These stay administrator-only until decided.
