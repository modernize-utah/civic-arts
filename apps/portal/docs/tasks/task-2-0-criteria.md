# Task 2.0: Inputs and inspection

Status: Done 2026-11-05. Approved by Dillon, decisions as proposed; files read; map in docs/phase-2-inputs.md; all 22 questions answered (four by Dillon in his own words, the rest as proposed). Documents only; no code, no database changes.

Dillon shared what he collects today in the Drive folder "CASWJ Portal Phase 2" (2026-11-05): the annual report template, Google Sheets, data analysis, marketing records, social media records, and Wix data. This task turns that into a map of what the portal must hold, where each number comes from, and what is still unclear.

## How Dillon shares the files

- One Google Drive folder (proposed name: "CASWJ Portal Phase 2 inputs"), with the files or shortcuts to them, shared with the account the session reads Drive through. Wix data as CSV exports or screenshots of its reports, in the same folder.
- A short note per file is welcome but not required: what it is, who fills it in, how often.

## How the data is handled

- Real records are read only to learn their structure: tabs, column headings, formats, formulas, how often rows are added, and a few rows to understand the format. No real names, emails, amounts, or other values are copied into the repository, the docs, the dev database, or tests. Examples in the docs use made-up values.
- Phase 2 builds on dev with sample data (Phase 2 plan, decision 1). Real numbers enter only after the production task and the retention rules are approved.
- WJYT: if a file has youth names or individual youth rows, that tab is skipped and noted; only its headings are recorded. The portal stays counts only.
- Finance: Google Sheets that AOs already see are read for layout only. Nothing here touches QuickBooks or widens who sees it.
- Files are read through the Drive connector only. Nothing is moved, edited, shared, or deleted in Drive.

## Acceptance criteria

1. Inventory (docs/phase-2-inputs.md): every shared file listed with its owner, purpose, how often it changes, who fills it in, and which organization it covers.
2. Template map: every question and KPI in the annual report template mapped to its source file and column (or "no source yet"), frequency, owner, reporting period type, and review need (handoff §18 step 1).
3. Metric list for 2.2: each metric with a plain definition taken from the files or the template, marked confirmed or open. Nothing invented: anything unclear (formula, unit, period) is listed as an open question.
4. Phase fit: each item marked Phase 2 (pilot reporting), a later phase (for example marketing, social, and Wix metrics are Phase 6 unless the template needs them for the annual summary), or not needed.
5. Minimum pilot data: what WJS and WJYT must enter for the milestone, with WJYT counts only.
6. VolunTime note: what it stores, whether hours can be exported, and the proposed method for 2.7. Needs read access to the VolunTime code or database; if not given, marked open.
7. Open questions: one list, each with a proposed answer, for Dillon in one sitting.
8. No real values appear in any committed file (checked before each commit).

## Out of scope

Building anything, importing any real data, connecting any service, and marketing or Wix features (Phase 6).

## Open decisions (proposed answer for each)

1. Where the inventory lives. Proposed: docs/phase-2-inputs.md in the repository, with no real values.
2. Marketing, social, and Wix data. Proposed: mapped now so nothing is lost, built in Phase 6, except any number the annual report template needs, which Phase 2 enters by hand.
3. Data analysis Dillon already does (formulas, charts). Proposed: each formula is recorded as Dillon's definition and marked confirmed only after he reads it back.
