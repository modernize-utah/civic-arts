# Task: Style batch 3 (brand chart palette and the two-series rule)

Status: Shipped as 0.28.0 on 2026-11-16 (Checkpoint 3, Dillon). Criteria approved at Checkpoint 1 the same day. Step 7, issue #40.

Source: batch 3 of docs/style-guide-audit.md; the chart rules in docs/design-system.md (Charts table and "Chart library rules"); decision log entries of 2026-11-11 (CHT-07 merged into CHT-01) and 2026-11-12 (brand chart palette approved as the portal default). The code was first read on branch claude/progress-audit-2026-11-12 and checked again against main at 0.27.1 on 2026-11-16: every fact below still holds (components/TotalsCharts.tsx; app/globals.css chart rules at lines 1420 to 1612 and the per-organization bar at 2301 to 2306; app/tokens.css lines 10 to 13).

## Scope

Put the approved brand chart palette and the two-series rule on the charts that exist today. CSS and one component only: no database change, no new data, no permission change, no new package, no new color token.

### Where the charts and meters are today

| ID | What | Page | Component and styles |
| --- | --- | --- | --- |
| CHT-03 | Goal meters ("Progress toward this period's goals") | Reporting (/reporting), totals section | components/TotalsCharts.tsx (GoalsChart); `.meter-track`, `.meter-fill`, `.meter-missing` |
| CHT-01, CHT-04 | Attendance running total, one or two lines, with legend | Reporting (/reporting), totals section | components/TotalsCharts.tsx (AttendanceChart); `.line-s1`, `.line-s2`, `.dot-s1`, `.dot-s2`, `.legend`, `.key-s1`, `.key-s2` |
| CHT-02 | Change from the earlier period | Reporting (/reporting), totals section | components/TotalsCharts.tsx (ChangeChart); `.change-bar`, `.bar-pos`, `.bar-neg` |
| (no ID) | Per-organization amount bars | Annual summary (/summary), combined figures | app/(portal)/summary/page.tsx (CombinedTable); `.per-org-bar > span`. Included (decision 3). |

TotalsCharts is used in one place: app/(portal)/reporting/TotalsSection.tsx. The score bands (CHT-06, components/ScoringPanel.tsx) already use the brand tokens and are not changed. The tooltip (CHT-05) and table view (CHT-08) keep their look.

### Today's colors

All chart colors are written as hex values from the 2026-11-04 palette: teal #008f94 (series 1, bars above, meter fill, per-organization bars), gold #a87e22 (series 2), pink #e0457f (bars below). The second line is solid with round dots, the same shape as the first.

## Acceptance criteria

### 1. Brand palette

1.1 The first line, its dots and its legend key are brand teal #4ebfae.
1.2 The second line, its points and its legend key are brand gold #d4ac59.
1.3 Change rows: bars above the earlier number are teal #4ebfae; bars below are brand pink #ff5e9f. This applies to both rule sets that draw them today (`.bar-pos`/`.bar-neg` and `.change-bar.bar-pos`/`.change-bar.bar-neg`). The gray "no change" dot and the outlined "not compared" dot do not change.
1.4 Goal meters: the fill is teal #4ebfae. The track keeps today's light teal tint #e3f4f3 (decision 2). The hatched gray for missing data does not change.
1.4a Per-organization bars on the annual summary: teal #4ebfae (decision 3). Their gray track #e6ebf1 and the hatched missing pattern do not change.
1.5 The colors come from the existing brand tokens in app/tokens.css (`--caswj-teal`, `--caswj-gold`, `--caswj-pink`). No new token and no new hex value is added.
1.6 After the change, no chart rule in app/globals.css uses #008f94, #a87e22, #e0457f or the deep teal #0e6e73. Checked by a text search of the chart rules.
1.7 The CSS comment above the chart rules (line 1420) names the 2026-11-12 brand palette as the source instead of the 2026-11-04 palette.

### 2. Two-series rule (CHT-01, with CHT-07 merged in)

2.1 The first series stays a solid 2px line with a round dot on every point.
2.2 The second series is a dashed 2px line: 6px dash, 4px gap (decision 1).
2.3 Every point of the second series is an 8px square, the same width as the round dots (decision 1).
2.4 Square points behave as the round dots do: the same tooltip on hover and keyboard focus, the same spoken label ("Name, Month: number"), reachable with Tab, and the same navy focus ring.
2.5 The CHT-04 legend key for the second series is a dashed line with a small square in the middle (decision 4), so the legend matches the chart without relying on color.
2.6 The first series is still drawn on top where the lines cross, as now.
2.7 Line end labels stay navy text. With only one series, no end label is drawn; the chart title names it (decision 5).

### 3. Text contrast

3.1 No text is drawn in a chart color. Text keeps today's colors, measured on white: axis labels muted #4a5a70 (7.0:1), legend names #2b3b52 (11.4:1), line end labels and strong change words navy #001836 (17.7:1), other change words muted (7.0:1), tooltip text navy on white (17.7:1).
3.2 Every number a chart shows is also given as text, as today: the tooltip on hover or keyboard focus, the spoken label on each mark, the line under each goal meter, the words at the end of each change row, and Show table.
3.3 Graphic contrast (stated, not changed by this task): on white, teal is 2.2:1, gold 2.1:1 and pink 2.9:1. That is under the usual 3:1 for chart graphics. Dillon accepted this on 2026-11-12 on the condition that the numbers are given as text (3.2). Teal and gold are almost the same lightness (1.05:1 between them), so the second series is told apart by its dashes and square points, not by color. Teal and pink (1.3:1) are told apart by the side of the center line and the words.
3.4 The navy focus ring on marks shows against every chart color (7.9:1 on teal, 8.3:1 on gold).

### 4. Not changed

4.1 Data, totals, server code, permissions, the tooltip (CHT-05), the table view (CHT-08), the score bands (CHT-06), chart sizes and text sizes.

## Out of scope (separate tasks)

- The metric display picker (CHT-00): needs a stored display choice per metric (database change).
- The new chart types CHT-09 to CHT-20.
- The dark theme (THM-01) and the dark chart palette.
- The other chart library rules not covered here: real-size chart text (13px and 14px), label wrapping and tilting, and the entrance animation.

## Smaller option (not chosen)

Palette only: change the hex values (criteria 1.1 to 1.7) and leave the second series as a solid line with round dots. About a dozen CSS values, no component change. Dillon chose the full scope on 2026-11-16. Reason: with the brand palette, teal and gold are 1.05:1 apart, so two solid lines would be told apart by color alone, which the two-series rule was approved to prevent.

## Decisions (asked one at a time in the question window, 2026-11-16)

Answered by Dillon 2026-11-16: scope is colors plus the dashed second line; 1 is 6px dash, 4px gap, 8px squares; 2 keeps the #e3f4f3 track; 3 includes the per-organization bars. 4: the CHT-04 legend key for the second series is a dashed line with a small square; 5: CHT-01 end label hidden when there is one series. The original wording of each decision follows for the record.

1. Dash pattern and square size for the second series. The design system says "dashed with square dots" but gives no values. Recommended: 6px dash, 4px gap, 2px stroke; squares 8px wide, the same width as today's round dots (4px radius). If the Portal Style Guide page shows other values, use those and note them in the checkpoint report.
2. Goal meter track. Recommended: keep today's light teal tint #e3f4f3 (already the approved "amount ramp step 1" and goal-meter track). Teal fill on that track is 1.97:1; the line under each meter gives the number. The other choice is a new tint mixed from #4ebfae, which adds a new value.
3. Per-organization bars on the annual summary (/summary) use #008f94 today. They have no CHT ID but follow the chart styles. Recommended: include them (one CSS value, teal #4ebfae, since the rule says main bars are teal). The other choice leaves them for a later task.
4. Legend key for the second series. Recommended: a dashed key line with a small square in the middle, matching the chart. Smaller: a dashed key line only.
5. End label with one series. The chart library rule says a single-series line has no end label, since its title names it; today one is drawn. Recommended: hide it when there is one series (one condition in the component). The other choice leaves it for the real-size text task.

## What could go wrong

- The dashed line or squares look broken on a phone, where the chart is scaled down. Guarded by checking at 390px; dash sizes are in chart units, so they scale with the chart.
- A square point loses the tooltip, the spoken label or the focus ring that round dots have. Guarded by drawing it with the same bind() props as the dots and checking Tab, the label and the ring on the test page (2.4).
- The new teal and gold are too light on white (about 2:1). Accepted by Dillon 2026-11-12 on condition that every number is also text; 3.2 keeps that, and the dashes carry the difference between the lines.
- A chart rule is missed and keeps an old hex value, so charts mix two palettes. Guarded by the text search in 1.6.
- Someone used to the old darker colors thinks the chart changed meaning. Listed at Checkpoint 3 with before and after screenshots.
- The score bands (CHT-06) or the Progress and Style Guide pages change by accident. They are not in the diff; 4.1 lists them as unchanged.

## How it will be checked, and as which roles

- typecheck, `npm test` and the build pass. No new tests: no item adds a branch, parser, data or permission logic, except the end label condition if decision 5 is yes (checked on the test page).
- Measured with Playwright on a test page in the session scratchpad that loads the real app/tokens.css and app/globals.css and the same markup TotalsCharts renders (two-series line, one-series line, change rows with above, below, no change and not compared, goal meters with and without data), plus a per-organization bar if decision 3 is yes. At 1400px and 390px wide, the test reads computed styles and checks: each color in criteria 1.1 to 1.4; stroke-dasharray on the second line and none on the first; square points present, focusable and labeled; the legend key per decision 4; the contrast of every text element against its background, computed from the computed colors (3.1); and the navy focus ring on a square point (2.4, 3.4).
- Roles: no permission or server code changes, so nothing is checked per role in the database. Nobody can sign in from a session (email code), so the signed-in check is Dillon's on dev after the push, as administrator: the Reporting page totals section for an organization with two periods of attendance, and the annual summary. Charts look the same to every role that can open those pages, so no sample sign-in is needed.
- Sample data only.

## After shipping

- [x] Release row: 0.28.0 in docs/progress.md.
- [x] Help guides: no guide shows or describes these charts (board-reviewers.md names the score band colors, CHT-06, which did not change); nothing to update.
- [x] Progress page republished (version 15).
- [x] Style Guide page: CHT-01 to CHT-04 and CHT-07 marked built (version 26, 2026-11-16: "in the portal since 0.28.0" notes, CHT-04 key now dash-square-dash, P-06 marked built; docs/style-guide-audit.md and docs/design-system.md done).
- [x] Dillon's signed-in look: on the dev site (Reporting, WJS 2026, and the annual summary), 2026-11-16: looks right. Production shows no charts yet because it has no report data. Follow-up: larger points on phones, issue #47.
- [x] Issue #40 closed with the commit.

## Docs to update with the change

docs/design-system.md (CHT-01 to CHT-04 and CHT-07 marked as built), docs/design-system-tokens.json (chart-s1 to chart-s6, chart-div-pos and chart-div-neg point to them, all still the 2026-11-04 values), docs/style-guide-audit.md, docs/decision-log.md, docs/session-handoff.md and the release notes. Help guides: offer updates at Checkpoint 3 only if a screenshot shows the charts.
