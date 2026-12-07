# Task 4.6: Finalize and PDF

Status: Approved by Dillon 2026-11-10 (Checkpoint 1). Every decision answered by Dillon on 2026-11-10 except the migration, which comes back at Checkpoint 2. Phase 4 (docs/phases/phase-4-plan.md, approved 2026-11-10). No code yet. Part of the Phase 4 migration batch (decision 7).

After the board meeting, an administrator finalizes each AO's annual report. A finalized report is a frozen, versioned snapshot: later changes to the source numbers never change it. Each finalized report has a PDF in the approved design.

## Who

| Action | Administrator | CASWJ staff | AO Chair or Vice Chair and members | Board reviewer |
| --- | --- | --- | --- | --- |
| Finalize a report | Y | N | N | N |
| Amend a finalized report (new version, with a reason) | Y | N | N | N |
| See a finalized report and its PDF | Y | Y | Own AO, decision 2 | Decision 3 |

## Acceptance criteria

1. On or after the finalized date (4.2 decision 1), an administrator finalizes each AO's report from the results screen (4.5). Finalizing asks for confirmation and records who and when.
2. The snapshot holds everything the final report shows at that moment: the answers and photos, the portal numbers with goals and comparisons as they stood, the compliance table, the acknowledgment and submit record, and the Board's results (decision 2): averages, the summarized feedback, and the funding percentage. Later changes to events, budgets, or other numbers never change it.
3. The finalized report shows "Final" and its version and date. A report that was not submitted by the deadline is finalized as "Not submitted", with whatever was saved.
4. Amendments: an administrator can make a new version with a required reason; earlier versions stay readable, with what changed and why.
5. PDF (decision 4): one PDF per AO and year in the approved design: the cover with the gradient and wordmark, each section, photos with their credits, and, if decision 2 allows, the Board's results. The file name is "[AO short name] [year] Annual Report v[version].pdf".
6. The PDF matches the snapshot exactly and is made from it, not from live data.
7. The rubric and question list used are kept with the snapshot (handoff §10: retain the rubric used each year).
8. Isolation in the database; finalized snapshots cannot be changed except by an amendment; ended or revoked access stops on the next request.
9. Checked: a finalized report and its PDF at desktop and on a phone; the PDF opens and prints on Letter paper; an amendment shows both versions.
10. Automated tests: finalize allowed and refused per role; snapshots unchanged when source numbers change; amendments keep history; who can see the Board's results. Existing tests pass.

## Out of scope

Publishing reports outside the portal; emailing PDFs; the combined CASWJ annual summary PDF (later).

## Open decisions (proposed answer for each)

1. When to finalize. Proposed: on or after the finalized date set for the year; an administrator finalizes each AO separately. Answered by Dillon 2026-11-10: as proposed.
2. What the AO sees. Proposed: the AO sees its own final report with the Board's averages, the summarized feedback, and the funding percentage, but not individual members' scores or recommendations. Answered by Dillon 2026-11-10: as proposed.
3. Board after finalizing. Proposed: board reviewers can read every finalized report and its PDF. Answered by Dillon 2026-11-10: as proposed.
4. How the PDF is made. Proposed: the portal makes the PDF on the server from the snapshot and keeps it with the report, so everyone gets the same file. This needs one PDF tool added to the app (free and open source), to approve with the build. Option: a print-ready page that people save as PDF from the browser (no new tool, but the file can vary by browser). Answered by Dillon 2026-11-10: as proposed.
5. Where finals live. Proposed: in the portal permanently (like photos); optionally also copied to the AO's Google Drive folder for the year once a Drive connection is approved. Answered by Dillon 2026-11-10: as proposed.
6. Paper size. Proposed: US Letter, portrait. Answered by Dillon 2026-11-10: as proposed.
7. Migration. Proposed: snapshots with versions, the PDF file records, and their access rules, in the Phase 4 migration batch.

## Results (2026-11-10, built with Tasks 4.4 and 4.5; not pushed yet)

- Same migration as 4.4 (20261111000001), applied to dev: annual_finals snapshots with versions, the private bucket final-reports, set_final_pdf. Database tests cover finalize per role, too early, amendments needing a reason, snapshots unchanged when source numbers change, and who reads finals.
- Added one PDF tool, @react-pdf/renderer (free, open source, MIT), as approved. The PDF is made on the server from the snapshot only, US Letter portrait: a cover with the gradient and the official white wordmark (drawn from the official SVG file's own shapes), the Board's results, each section, photos with credits (HEIC photos listed but not shown), and the acknowledgment; page numbers in the footer. Stored as final-reports/[AO id]/[year]/v[version].pdf; downloads as "[AO short name] [year] Annual Report v[version].pdf".
- Built: Finalize and Amend on Board results (a confirmation checkbox; amendments need a reason; Make the PDF retries if a PDF failed); the final report page (/annual/final) drawn from the snapshot, showing Final, version, date, why this version, what changed from the previous version, links to every version, the PDF download, and the Board's averages, feedback, and funding percentage (never individual scores). The annual report page links to the latest final.
- Browser check as administrator on dev (sample finalized date November 10, 2026): finalized WJS (version 1 and its PDF), changed the percentage to 90%, amended (version 2 with a reason); the final page showed both versions and "Changed from version 1: the Board's results". The version 1 PDF is 7 US Letter pages with the cover gradient and the sample photo.
- Not checked yet: the PDF looked at by eye and printed (no PDF viewer here could open it; open v1 or v2 from the final report page), the final page on a phone, an AO member's and a board member's view of finals.

### PDF fixes after Dillon's review (2026-11-10)

- Page numbers: "[AO] [year] Annual Report, Final v[n]" and "Page X of Y" now show at the bottom of every page after the cover (the page-number line was misplaced by the PDF tool when positioned from the bottom; it is now placed from the top of the Letter page).
- A question's title, wording, and first answer stay together on one page, and a section heading never ends a page alone (no more stranded titles or stray grey bars).
- Financial planning shows question 1 (Budget Completion Status) with "See Budgets in the portal (finance readers only)." (Dillon chose this quick line; the budget status is not kept in the frozen snapshot.) The final report page shows the same.
- "1 volunteer" (singular) in the PDF, the final report page, the annual report, and the monthly check-in.
- Checked: sample version 4 on dev (finalized with these fixes, reason "PDF layout fixes check") and a local render of the same frozen data: 8 US Letter pages, footer on pages 2 to 8.
