# Step 13: Annual reports ready, with an Organization profile and finance Google Forms

Status: Approved by Dillon at Checkpoint 1 on 2026-11-17, as written (including Claude's calls in Decisions 2). Issues: #51 (all four parts), #55 (placeholder). Database change: yes (Part B), so Checkpoint 2 applies. New package: none.

## Scope decided by Dillon (2026-11-17, question window)

- Asked for: "get whatever has to do with annual reports ready", plus Google Forms embedded "in a couple places". The 2027 event calendar and venue Google Calendars are Step 14, not here.
- Google Forms: embed only in the annual report's **Financial compliance** section: the five finance forms (Expense Card Tracking, Check Request, Reimbursement Form, General Operating Expense Tracking, Income Form). One shown at a time. Seen by AO leaders and administrators only. Administrators keep the links in the portal.
- Issue #51 starts with the **2026 report** (already open on dev since 2026-11-16, due 2027-02-01).
- Build approach: a separate **Organization profile** that carries over year to year, not new yearly questions. It holds the mission statement, communication channels and privacy, AI use, and organizational documents. The annual report gets a new first section, **Organization**, that shows the profile live and freezes a copy at submit.
- Mission statement: a required written answer. It carries over automatically because it lives on the profile (this answers "copy it forward").
- Communication: a checklist plus a written answer. Approved channels: Band App, Google Chat, CASWJ email, Google Meet, Mailchimp. Channels to avoid: Facebook Messenger, Personal email. Ticking an avoided channel marks the section "Needs attention" for staff review and never blocks submit.
- AI use: a written answer.
- Documents (bylaws and other organizational documents): none required. PDF or Word (DOCX), up to 10 MB each, kept permanently. Same readers as the report.
- Who edits the profile: the AO's current Chair or Vice Chair, and administrators.
- Where it lives: a Profile page for each organization in the Organizations area, linked from the report's Organization section.
- PDF and Board review show all of it: mission, channels (avoided ones marked), written answers, and document names. Files open from the Board screen, not inside the PDF.
- Also in: #55, the placeholder "Type or paste your answer" in empty rich-text answers.
- Not in this step: #52 (never lose typing, its own step), #53 (Drive link cards), #54 (spacing, a later style batch).

## What exists today (read 2026-11-17, main 4087b1e, 0.32.0)

- The old Leadership Portal on wjarts.org (Wix, behind a password) keeps annual reports as one Google Doc per AO, and links (does not embed) 12 Google Forms: 5 finance, 6 on Forms list, 1 Clockify. Map: shared session notes, step-13-wix-leadership-portal-map.md.
- Annual report in the portal (Tasks 4.2 to 4.6): sections data_tracking, compliance, reflection, financial_compliance, financial_planning, photos (`app.report_sections()`). Questions live in `report_questions` with versions; only reflection, financial_compliance and financial_planning hold questions. Answers autosave with history and conflict checks (`report_answers`, `report_answer_history`). Chair or Vice Chair approves and locks each section, then signs and submits. Finalize makes a frozen snapshot and PDF (`lib/annual/final-pdf.tsx`).
- Photos use a private storage bucket `report-photos` (10 MB, type list) with `app.can_upload_photo`. Documents copy this pattern.
- Rich text answers use FLD-15 (`components/RichTextEditor.tsx`, Tiptap) with a checked jsonb document and a plain copy.
- The Organizations page is an administrator list with no page per organization.
- No Content-Security-Policy header is set (`next.config.ts`), so a Google Forms frame is not blocked today.

## Part A: Organization profile page

1. Each AO has a Profile page at `/organizations/[short_name]/profile`. The Organizations list links each AO's name to it.
2. Who can open it: administrators, CASWJ staff (read only), and the AO's own leaders and contributors (read only unless Chair or Vice Chair). Other AOs: never; a direct address shows "not found". Board reviewers see the profile only through the report during the review window.
3. Who can edit: the AO's current Chair or Vice Chair, and administrators. Enforced in the database, not only on screen.
4. Fields, in this order, each a LST-04 question block:
   - **Mission statement** (required): FLD-15 rich text. Help line: "The mission statement approved by your committee."
   - **Communication channels**: an FLD-09 group of FLD-04 checkboxes in two lists. "Approved channels": Band App, Google Chat, CASWJ email, Google Meet, Mailchimp. "Other channels in use": Facebook Messenger, Personal email. Plus an "Other" text box (FLD-01, 100 characters). Ticking an avoided channel or filling in Other shows a pink-bar note (approved problem style): "CASWJ will follow up on this channel." It never blocks saving.
   - **Keeping communication private** (required): FLD-15. Prompt: "How does your organization keep members' contact details and messages private?"
   - **AI use** (required): FLD-15. Prompt: "How does your organization use AI tools, if at all? How do you protect member and youth information when you do?"
   - **Organizational documents** (optional): upload PDF or DOCX up to 10 MB, each with a short name (required, 80 characters), for example "Bylaws". Listed as CRD-10 document links with who uploaded it and when. Replacing a document makes a new version; old versions stay in history. Remove hides it from the list (kept in history, never deleted).
5. Saving: the three rich-text answers autosave like report answers (FLD-11 save-state line, Retry, warning before leaving with unsaved typing); checkboxes save on change; every change is in history with who and when.
6. Lists of channels are a fixed list in this step. Changing them later is a code change (no admin screen), because they are CASWJ policy.

## Part B: storage (database change, Checkpoint 2)

1. New table for the profile (one row per AO): mission (jsonb plus plain copy, checked like FLD-15), privacy answer, AI answer, channels (a checked list of fixed keys), other channel text, updated by, updated at, row version. History table with the old values, like `report_answer_history`.
2. New table for documents: organization, name, file path, size, type, version, uploaded by and at, removed by and at. A private storage bucket `org-documents`: 10 MB limit; PDF and DOCX types only; an upload check like `app.can_upload_photo` that allows only the Chair, Vice Chair, or an administrator for that AO.
3. Reading rules (row security): administrators and CASWJ staff every AO; the AO's own members their AO; Board reviewers only for AOs whose report is in the review window; nobody else.
4. Writing only through functions that check the role, the row version (no silent overwrite), the allowed channel keys, and the rich-text rules. View as stays read-only, as today.
5. Report section: `organization` added as the first section of `app.report_sections()`, approved and locked by the Chair like the others. "Missing" means the mission, privacy or AI answer is empty. Approving the Organization section locks profile edits until the report is submitted or the section is unapproved (the same rule as other sections).
6. Snapshot: on submit, the report keeps a frozen copy of the profile (answers, channel ticks, and the document list with versions), and the finalized report and PDF use that copy. Later profile edits do not change a submitted or finalized report. Reopening a report shows the live profile again.
7. Finance form links: a table of form links (name, address, position, active) kept by administrators, readable by AO leaders and administrators. Addresses must start with `https://docs.google.com/forms/`, which is checked in the database. The five links from the old portal are added by Dillon on the screen, not in the migration (no seed data).
8. Applied to dev only at Checkpoint 2, after the dry run shows only this step's migration.

## Part C: annual report changes

1. **Organization section** (first in NAV-05 section menu, with its status dot): shows the profile read-only in the report, with "Edit on the Profile page" (BTN-02) for the Chair, Vice Chair and administrators. After submit it shows the frozen copy. "Needs attention" shows when an avoided channel or Other is ticked.
2. **Finance forms in Financial compliance**: a short heading, "Finance forms", and one BTN-11 chip per active form. Picking one shows that Google Form embedded below (full width, 900px tall, scrolls inside; title set for screen readers), plus "Open in a new tab" (link, deep teal, underlined). Above the forms: "These forms are Google Forms. What you send goes to CASWJ's Google account, not the portal, and Google's privacy policy applies." Shown to the AO's leaders (the AO leader role), its current Chair and Vice Chair, and administrators. Decided 2026-11-17 (Dillon, at the role check): a Chair or Vice Chair sees them even without the AO leader role. Hidden from Board reviewers, other contributors and CASWJ staff, and left out of the PDF.
3. If a form does not load in the frame (for example, a browser blocks Google sign-in inside it), the "Open in a new tab" link still works. No error is invented; the link is always shown.
4. **Administrators** get a "Finance forms" list on the report years screen: add, rename, change address, reorder, turn off. Each change goes into history.
5. **Board review and PDF**: the Organization section appears first, with the mission, ticked channels (avoided ones marked "Not an approved channel"), the two written answers, and the document names. On the Board screen document names open the file (a signed link that lasts 5 minutes); in the PDF they are names only.
6. **#55 placeholder**: empty FLD-15 answers show "Type or paste your answer" in the muted color (at least 4.5:1), gone on the first keystroke and back when empty. Screen readers hear the question label, not the placeholder (the placeholder is decoration, `aria-hidden`; the label stays).

## Decisions

1. All of the scope above was answered by Dillon in the question window on 2026-11-17.
2. Claude's calls (Dillon can change them here): Profile page address `/organizations/[short_name]/profile`; the help and prompt wording in Part A.4; the privacy note wording in C.2; frame height 900px; 5-minute signed links; DOCX only (not old .doc); the "Other" channel box flags the section like an avoided channel.
3. Retention: documents are kept permanently, the same as photos (Dillon, 2026-11-10 for photos; 2026-11-17 for documents). No real documents are uploaded on dev; production use follows the data rules.

## What could go wrong

- A Google Form that only accepts wjarts.org accounts can show a blank frame or a Google sign-in when third-party cookies are blocked (Safari, Firefox strict). The new-tab link is the way around it; the check covers Safari.
- Google can change how embedded forms work. Upkeep: if a form stops showing, use the link; nothing in the portal breaks.
- Adding a section to an open 2026 report: the section menu, the "missing" counts, approval, submit and the PDF must all accept the new section without breaking reports already started. Test on the dev 2026 report.
- Approval lock and the profile: a Chair might edit the profile after approving the Organization section. The lock rule (B.5) stops it; the test covers it.
- Files: a wrong type renamed to .pdf, or an oversize file. The bucket limits and the type check refuse them, with a pink-bar message.
- Cross-AO leaks through the bucket or the snapshot. Row security and storage policy tests as each role.
- Board reviewers opening documents outside the review window. Policy test with dates either side.
- Privacy: documents may hold names of committee members (adults). No youth names; the upload help line says so.

## How it will be checked, and as which roles

- Scripted Playwright checks on dev as an administrator: profile edit and history, document upload (PDF, DOCX, refused .exe, refused 11 MB), channel ticks and Needs attention, Organization section approve and lock, submit freezes a copy, a later profile edit leaves the submitted report unchanged, the finance forms chips and frame, the admin forms list, the placeholder appearing and clearing, the PDF showing the Organization section.
- In the database, as sample people (sign-in codes are not entered): the AO Chair (edit own AO, refused for another AO), another AO leader and a contributor (read only), CASWJ staff (read every AO, no edit), a Board reviewer (sees inside the review window only, never finance forms), a person with no role (nothing). Storage upload and read as each.
- Dillon's hand check on the dev site: the Profile page, one finance form inside the report in Safari or on an iPhone, and the Organization section in the PDF.
- Before ship: /code-review on the diff, the supabase-postgres-best-practices skill for the migration, and the security advisor on dev.

## After shipping

- Release row on dev (production per #49).
- Help guides: offer updates to the AO members guide (Profile page, Organization section, finance forms) and the Administrators guide (finance form links); note in session-handoff if declined.
- Progress page republished from docs/progress.md; #51 and #55 closed with the commit.
- Style Guide page: note the finance forms frame and the placeholder under FLD-15 (Proposed until Dillon approves at the look).
- docs/data-dictionary.md and docs/permissions-matrix.md: the profile, documents and form-link tables, and who can do what.
