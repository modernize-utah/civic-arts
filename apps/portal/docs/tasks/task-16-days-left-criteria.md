# Step 16: Days left to the annual report deadline

Status: Approved by Dillon at Checkpoint 1 on 2026-11-18, as written (including Claude's calls in Decisions 2). Database change: none. New package: none. Version: 0.36.0 (Claude's call).

## Scope decided by Dillon (2026-11-18, question window)

- Asked for (Step 13 hand check, 2026-11-18): days remaining to the annual report deadline, shown on the annual report. Chosen from Parked as Step 16.
- Where: **on the report cover (CRD-05), in the date row right after the Deadline date.** Nothing else on the page changes.
- Wording: **"12 days left"**; one day reads **"1 day left"**; the last day reads **"Due today"**.
- Counting: **calendar days in Utah time**: today's date in Utah to the deadline's date in Utah. The number changes at midnight Utah time.
- When: **only while the report is open and not yet submitted.** Hidden once submitted, after the deadline, and before the report opens.
- Look: bold white like the dates beside it, **turning brand gold in the last 7 days** (7 days left through "Due today").

## What exists today (read 2026-11-18, main 2eb5389, 0.35.1)

- Each year's dates are set by administrators on Report years (`public.report_years.deadline_at`, a timestamp). The portal invents no deadline; the count comes only from that field.
- The report page `app/(portal)/annual/(report)/page.tsx` shows the cover with "Opens …", "Deadline …" (Utah date and time) and "N of M sections approved" in `.cover .due`, on the navy cover (`--caswj-fill-brand`). The cover kicker already uses `--caswj-gold` on the same navy.
- Utah date helpers already exist (`utahToday` in `lib/annual/review.ts`; `utahDay` in `lib/reporting/reporting-format.ts`).
- The page already works out whether the report is open (`win`), submitted (`locked`), reopened after the deadline (`open_after_deadline`) and, for administrators, outside the dates.

## Part A: the count

1. One small function in `lib/annual/` takes the deadline and "now" and returns the whole number of calendar days between today's Utah date and the deadline's Utah date. Daylight saving changes do not shift it (it compares dates, not hours).
2. Claude's call: a deadline set at exactly 12:00 AM counts as due the day before (the report closes as that day begins), so the count uses the Utah date of one minute before the deadline.
3. A unit test in `tests/app/annual.test.ts` covers: several days out, 7 and 8 days (the gold edge), 1 day, the deadline day, a midnight deadline, a deadline across a daylight saving change, and after the deadline (nothing).

## Part B: the cover

1. A fourth item in `.cover .due`, after Deadline: "12 days left", "1 day left" or "Due today", in bold like the dates.
2. It shows only when all of these hold: the year's opens and deadline dates are set; now is on or after the opening and before the deadline; the report is not submitted (not locked). It does not show before opening, after the deadline, on a report reopened after the deadline, or once submitted.
3. From 7 days left through "Due today" the words are brand gold (`--caswj-gold`, already used for the cover kicker on the same navy, light and dark themes). The words carry the meaning; the color is extra.
4. Everyone who can open the report sees the same cover; no permission changes. Administrators working outside the dates keep their existing note and see no count once the deadline has passed.
5. The same date row wraps on phones as it does today; the new item wraps with it.
6. The board's read-only report view, the PDF and the check-in cover do not change.

## Decisions

1. Dillon (question window, 2026-11-18): where, wording, counting, when, and gold in the last 7 days, as listed above.
2. Claude's calls: the midnight-deadline rule (A.2); the version number 0.36.0; no new style ID (the item is text inside CRD-05, and the gold is the cover's existing kicker color). Dillon can change any of these at Checkpoint 1.

## What could go wrong

- Off by one around midnight or daylight saving. Comparing Utah dates (not hours) and the unit tests guard against it; the midnight rule covers a deadline typed as 12:00 AM.
- A page left open overnight keeps yesterday's number until it is reloaded. The page is built on each visit, so any reload or navigation updates it; no live ticking is added.
- The count follows whatever date administrators enter. A wrong deadline on Report years shows a wrong count; the deadline date and time stay printed beside it so the two can be compared.
- Gold must keep 4.5:1 contrast on the navy cover in both themes. It already does for the kicker; the check measures it again.

## How it will be checked, and as which roles

- Unit tests (Part A.3) with `npm run test:app`.
- Scripted Playwright check on dev as an administrator, with a sample year's dates moved on dev for the check and put back afterwards (a read-and-restore of one `report_years` row; Claude asks first, since it changes dev data): 10 days out (white "10 days left"), 7 days (gold), deadline day ("Due today", gold), before opening (none), after the deadline (none), a submitted report (none); phone width; dark theme; contrast measured.
- In the database as a sample AO leader (sign-in codes are not entered): the same report page data, so the leader's cover follows the same rule; no permission change to check.
- Dillon's look on the dev site at the cover.
- Before ship: /code-review on the diff. No migration, so no database skill or Checkpoint 2.

## After shipping

- Release row on dev (production per #49).
- Help guides: offer an update to the AO members and AO Chairs guides (the cover now counts the days left). Note in session-handoff if declined.
- docs/design-system.md: a note on the CRD-05 row (days left in the date row, gold in the last 7 days).
- Progress page republished from docs/progress.md.
