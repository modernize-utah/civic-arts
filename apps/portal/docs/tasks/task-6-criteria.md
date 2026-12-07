# Task 6: Sample contact import

Status: Approved by Dillon 2026-11-05 (decision 5 changed to administrators only, the rest as proposed). Built 2026-11-05; migration 20261105000004 applied to dev with Dillon's OK; browser-checked as administrator and as Sample Test Chair. Merged and pushed (main e04052d).

## Who and what

- Only system administrators import in Phase 1 (decision 5). They upload a CSV file of sample adult contacts into one organization. Everyone else, AO leaders included, is refused by the database. The AO leader role loses contacts.import.
- People with contacts.read see the imported contacts for their own organization (administrators see all).
- Sample data only. Every contact row is marked sample and the database refuses anything else (already enforced in Task 3). No real contacts until retention and access rules are approved.
- Adults only. No youth names, birth dates, ages, grades, schools, or guardian fields. WJYT contacts are adult contacts only (for example volunteers or parents acting as volunteers), never participants.
- Fields are limited to the data dictionary: name, email, phone, city of residence, category.

## Steps on screen

1. Upload: choose the organization and a CSV file.
2. Mapping: the portal shows the file's column headings and a guess for each field. The person can change any match, or leave a column unused. Unused columns are never stored.
3. Preview: every row is checked. The screen shows how many rows are ready, how many have problems, and the problem rows with the row number and a plain reason. Nothing is saved yet except the record of the attempt.
4. Commit: saves all ready rows in one step. The screen then shows how many were added and lists any rows that were skipped and why.
5. Import history: a list of past attempts for the organization with file name, who, when, status, and counts. Each attempt opens to its row-by-row results.
6. Contacts: a read-only list of the organization's contacts with search by name or email, and each contact's source import.

## Acceptance criteria

1. Only system administrators can upload, preview, commit, cancel, or see import attempts. Others are refused by the database even if they call it directly. Contacts stay readable only within the reader's own organization: a WJS member cannot see WJYT contacts, and the reverse.
2. The same file cannot be imported twice into the same organization. The check uses the file's content (a fingerprint), not its name, so a renamed copy is still blocked. The refusal names the earlier import (date and who). A failed or cancelled attempt can be retried. Uploading the same file while its earlier preview is unfinished reopens that preview (decision 7).
3. Preview never saves contacts. Commit saves all ready rows or none: if the save fails partway, nothing from that file is kept and the attempt shows as failed with the reason.
4. Row checks before commit: a name is required; an email, if given, must look like an email; a row whose email repeats an earlier row in the same file is flagged; a row whose email is already one of the organization's contacts is skipped and listed as already a contact (decision 1). Each problem names the row number and the field. The checks are repeated in the database at commit, so a contact added between preview and commit is still skipped, not duplicated.
5. Rows with problems are never saved silently. They are listed on the preview and in the import history with their reason.
6. Every contact keeps its source: which import it came from, who imported it, and when. The contact's screen shows this.
7. A file with a column that looks like youth data (for example birth date, age, grade, school, or guardian) is refused before preview with a message explaining that youth records are not allowed. This is a guard, not a guarantee, so the mapping step also has no field that could hold them.
8. Every import attempt, commit, and contact change writes the history with who, what, and when (already true for these tables from Task 3).
9. A blocked or failed action never looks like success.
10. Large or wrong files are refused with a clear message: not a CSV, empty, no heading row, or over the size limit.
11. Automated tests cover: duplicate file refused (including renamed), all-or-nothing commit, cross-AO isolation for imports and contacts, row checks, youth-column refusal, and non-importers refused. Each screen is checked by hand in the browser with fictional example.com rows.

## Out of scope

Real contacts, importing people or portal users (people are registered in Task 5), editing or merging contacts after import (administrators can edit through the database rules but there is no screen yet), exports, Google Sheets or other live connections, and demographics (Phase 2).

## Decisions (answered by Dillon 2026-11-05)

1. Contacts that already exist: the row is skipped and listed as already a contact. The existing contact is not changed.
2. Category: free text in Phase 1, shown exactly as imported.
3. City of residence: free text in Phase 1.
4. File size limit: 1 MB and 2,000 rows.
5. Who imports: system administrators only for now. AO leaders lose import rights (changed from Task 3).
6. File types: CSV only.
7. Unfinished preview (added 2026-11-05): uploading the same file again reopens that preview; a preview can be cancelled, and a cancelled attempt can be retried.

Build note: the preview keeps each checked row (mapped fields only, sample data) with its result, so commit saves exactly what was previewed without a second upload.
