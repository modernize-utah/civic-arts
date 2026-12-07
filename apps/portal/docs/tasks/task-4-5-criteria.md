# Task 4.5: Board review and scoring

Status: Approved by Dillon 2026-11-10 (Checkpoint 1). Every decision answered by Dillon on 2026-11-10 except the migration, which comes back at Checkpoint 2. Phase 4 (docs/phases/phase-4-plan.md, approved 2026-11-10). No code yet. Part of the Phase 4 migration batch (decision 9).

During the board review window, board members and the Executive Director go through each AO's report on a guided screen and score it with the template's Board Member Rubric. It follows the approved design: rubric bands, score buttons (pink 0 to 4, gold 5 to 7, teal 8 to 10), score cards, and the variety note.

## The rubric (from the template, read 2026-11-10)

- Wellness (40% of the overall score), 9 criteria: timeliness of submissions and compliance; program data and metrics reliability; financial discipline and stewardship; attendance awareness and capacity planning; responsiveness and improvement efforts; governance, ethics, and role clarity; communication responsiveness and follow-through; planning readiness and forward alignment; administrative burden and support load.
- Impact (60%), 9 criteria: community engagement and reach; artistic contribution and program quality; access, inclusion, and equity efforts; organizational growth and learning; partnerships and collaboration; use of CASWJ funding toward impact; volunteer engagement and participation; West Jordan community participation; donor and sponsor engagement.
- Each criterion 0 to 10, with the template's five bands. Totals out of 90 each.
- Funding recommendation per member: full funding requested, Yes or No; rationale; conditions or expectations; priorities.

## Who

| Action | Administrator and Executive Director | Board reviewer | CASWJ staff | AO members |
| --- | --- | --- | --- | --- |
| Open the board review screen during the window | Y | Y | N (decision 6) | N |
| Score and write a recommendation | Y (the ED scores like a member, decision 2) | Y | N | N |
| See each member's scores | Y | Own only until the window closes, then averages (decision 3) | N | N |
| Record the Board's final funding percentage and summarized feedback | Y | N | N | N |

## Acceptance criteria

### Guided review

1. "Board review" opens only between the board review window's start and end (4.2 decision 1). It lists every AO whose report is ready for the Board (4.4).
2. One AO at a time: the report in the approved design (numbers with goals and comparisons, written answers, photos, compliance, gaps), staff comments read only (4.4 decision 4), and the scoring panel.
3. Next goes to the next AO; Save and exit saves and leaves. Each member's place is remembered, and opening again returns there. Moving on never counts as approval.

### Scoring

4. Each criterion shows its description and the five bands, and 0 to 10 buttons in the approved style. A score saves when chosen (Saving, Saved, Not saved with Retry); it can be changed until the window closes.
5. Wellness score = the average of the member's 9 Wellness criteria (total out of 90, divided by 9). Impact score the same. Overall = 40% Wellness plus 60% Impact (Dillon 2026-11-10). Shown on the score cards with one decimal place.
6. The variety note appears, never blocking, when a member gives the same score to all 9 criteria of a score, or scores no more than 1 point apart across all 9.
7. A member's scores count only when all 18 criteria are scored (decision 4); the panel shows how many are left.
8. Each member's funding recommendation: full funding Yes or No, rationale, conditions, and priorities, each autosaving.

### Results

9. For each AO, administrators see every member's scores and the averages: each criterion, Wellness, Impact, and Overall, counting only complete scorecards and leaving out members who marked a conflict; the Executive Director's scores are shown separately and not counted (decision 2); and every member's recommendation.
10. Administrators record the Board's summarized feedback and the recommended funding percentage after the meeting (from the template's Board-only sections). The portal does not calculate the percentage.
11. When the window closes, scores and recommendations are read only.

### Checks

12. Isolation in the database: board reviewers see reports only during the window and only reports ready for the Board; they never see draft answers; no one but the member changes their own scores.
13. Checked at desktop and 375 px, keyboard only (scoring with arrow keys and Enter), and a failing network.
14. Automated tests: window open and closed; scoring allowed and refused per role; score math (averages, 40/60, one decimal, incomplete scorecards excluded); variety rule; members cannot see others' scores unless decision 3 allows; read only after the window. Existing tests pass.

## Open decisions (proposed answer for each)

1. Who scores. Proposed: everyone holding the Board reviewer role, plus the Executive Director. Answered by Dillon 2026-11-10: as proposed.
2. The Executive Director. Proposed: scores like a member and also sees all results; Open: whether the ED's scores count in the averages. Changed by Dillon 2026-11-10: the Executive Director scores, but those scores are shown separately for reference and do not count in the averages.
3. Seeing others' scores. Proposed: members see only their own scores until the window closes; then everyone with board access sees the averages; individual members' scores stay visible to administrators and the ED only. Answered by Dillon 2026-11-10: as proposed.
4. Complete scorecards. Proposed: a member's scores for an AO count only when all 18 criteria are scored.
5. Conflicts of interest. Proposed: a member can mark "I have a conflict with this organization" and skip scoring it; their scorecard for that AO is left out. Answered by Dillon 2026-11-10: as proposed.
6. CASWJ staff. Proposed: can open the board screen read only (to support the meeting) but cannot score or see individual scores. Changed by Dillon 2026-11-10: no; CASWJ staff do not open the board review screen (the Board, the Executive Director, and administrators only).
7. Rubric changes. Proposed: the rubric is kept per year like the question list; a year's rubric is fixed once the board window opens. Answered by Dillon 2026-11-10: as proposed.
8. Meeting view. Proposed: an administrator can show a presentation view during the meeting with each AO's averages and recommendations, one AO at a time. Answered by Dillon 2026-11-10: as proposed.
9. Migration. Proposed: the rubric per year, scorecards with history, recommendations, results, and access rules, in the Phase 4 migration batch.

## Results (2026-11-10, built with Tasks 4.4 and 4.6; not pushed yet)

- Same migration as 4.4 (20261111000001), applied to dev. Database tests cover the window, scoring allowed and refused per role, conflicts, averages from complete counted scorecards only, and members seeing averages only after the window closes.
- Built: Board review page (/board, board reviewers and administrators): the window dates, one step per ready AO (scored count or Conflict), the report read only with staff comments read only, then the scoring panel: score cards (overall gold, Wellness teal, Impact pink, one decimal), criteria left, conflict checkbox, each criterion with its description, the five bands (the chosen band highlighted), and 0 to 10 buttons (pink, gold, teal edges; arrow keys move, Enter or Space chooses); the variety note under a score group (never blocks); the funding recommendation (full funding Yes or No, rationale, conditions, priorities) saving on its own. Next and Save and exit remember the place. After the window closes, members see the averages only. Administrators can open the screen before the window (read only), and their panel says their scores are shown apart and not counted.
- Board results (/board/results, administrators): the averages, every member's scores per criterion with the ED and other administrators in a separate table marked not counted, each scorecard's state, every recommendation, and the Board's feedback and funding percentage form. Presentation view (/board/present): one AO at a time with the averages, a Yes and No count of full-funding recommendations, the feedback, and the percentage; no names or individual scores.
- Browser check as administrator on dev (sample board window November 10 to 20, 2026): scored all 18 for WJS by keyboard and mouse; scores saved; cards showed 7.9 Wellness, 7.6 Impact, 7.7 overall (matches 40/60); the variety note appeared for Wellness scores between 7 and 8; recommendation saved; Save and exit went home; results showed the ED apart and not counted; feedback and 85% saved. Board page at 375 px fits without sideways scrolling. No console errors.
- Not checked yet: a board member's own view (sample sign-in), several members' averages in the browser (covered by database tests), a failing network.
