# Task: Larger chart points on phones (Step 8)

Status: Done. Shipped as 0.28.1 on 2026-11-16 (Checkpoint 3, Dillon); checks closed the same day (Style Guide page version 27, Dillon's look on his phone). Criteria approved by Dillon at Checkpoint 1 on 2026-11-16 (as written). Step 8, issue #47.

Source: Dillon's look at the charts on the dev site after 0.28.0 (Reporting, WJS 2026, 2026-11-16): the charts look right, but the dots and squares could be a little larger on mobile. Style batch 3 criteria: docs/tasks/task-style-batch-3-criteria.md (criteria 2.1 to 2.5). Chart rules: docs/design-system.md (CHT-01, CHT-04, CHT-07). The code was read on main at 8c6f5a2.

## Why the points look small on phones

The attendance chart (components/TotalsCharts.tsx, AttendanceChart) is an SVG drawn in a 520 by 240 box (`viewBox`) and stretched to the card's width (`.chart svg { width: 100% }`). Everything in it, points included, grows and shrinks with the chart. The round dots are `r={4}` and the second-series squares are 8 by 8, both in chart units. So their size on screen depends on how wide the chart is:

| Screen | Chart width (estimate) | One chart unit on screen | Point on screen |
| --- | --- | --- | --- |
| Phone, 390px | about 310px | about 0.6px | about 5px |
| Desktop, 1280 to 1400px | about 900 to 1000px | about 1.8px | about 14px |

The estimates come from the layout rules (`main` padding 16px on phones and 48px on desktop, card padding 24px) and are measured exactly when the task is built. The CHT-04 legend key (`.key-s2`, `.key-s2::after` in app/globals.css) is HTML, not part of the SVG, so its 6px square is the same size on every screen.

## Scope

On phone widths, make the CHT-01 round dots and the CHT-07 square points (second series) look larger. CSS only: no component change, no database change, no new data, no permission change, no new package.

## Decisions (asked in the question window, 2026-11-16)

Answered by Dillon 2026-11-16:

1. Approach: CSS on phones only. A style rule enlarges the points at phone widths; desktop stays as it is. (Not chosen: the chart measures its own width and keeps the points one fixed size on every screen. More code, and desktop points would get smaller.)
2. Phone size: about 10px on screen, for both the round dots and the squares (twice today's phone size, still smaller than desktop).
3. Where it starts: 767px wide and below, the portal's phone layout (app/globals.css, `@media (max-width: 767px)`, where the menu becomes a top bar).
4. CHT-04 legend key: leave it as is. It does not shrink on phones, so it still matches the chart.

## Acceptance criteria

### 1. Point size on phones

1.1 At every screen width from 360px to 767px, each CHT-01 round dot and each CHT-07 square on the attendance chart is between 9px and 12px across on screen (decision 2), measured with Playwright from the rendered size.
1.2 Squares stay the same width as the dots at every width, as Style batch 3 decided (criterion 2.3 there).
1.3 The chart scales with the screen, so one multiplier cannot hold "about 10px" from 360px to 767px (a 2x multiplier gives about 9px at 360px but about 21px at 767px). The rule may therefore use a few width steps inside 767px and below. The builder sets the steps from the measurement in 1.1 and lists them in the checkpoint report. Claude's call, recorded here so Dillon can check it.
1.4 Each point grows around its own center, so it stays on its line and the tooltip still opens at the point.
1.5 The rule targets only the line points (`.dot-s1`, `.dot-s2`, the only marks drawn with `chart-mark` today). Bars, meters, lines, text and the legend do not change.

### 2. What stays the same

2.1 Desktop (768px and wider): points, lines and every other chart part look exactly as today (decision 1).
2.2 The CHT-04 legend key stays as it is: dash, 6px square, dash, 22px wide (decision 4).
2.3 Every point keeps its tooltip on hover, tap and keyboard focus, its spoken label ("Name, Month: number"), its place in the Tab order and its navy focus ring (Style batch 3, criterion 2.4). The focus ring stays visible on the larger points.
2.4 The second line stays dashed (6 4) and the first series is still drawn on top where the lines cross.
2.5 Line thickness on phones (a 2-unit line is about 1.2px on a 390px phone) is not changed by this task.
2.6 No change to data, server code, permissions, colors, the tooltip (CHT-05), the table view (CHT-08) or the change rows and goal meters (CHT-02, CHT-03).

### 3. Docs

3.1 docs/design-system.md, CHT-01 row: add "points about 10px on screen on phones (767px and below)" with the version.
3.2 The CSS comment above `.key-s2` (which ties the key to the 8px square points) gains a short note that the points are larger on phones and the key stays as it is.
3.3 docs/decision-log.md: the four decisions above, dated 2026-11-16.

## Build record (2026-11-16)

Measured before the change on a test page with the real app/tokens.css and app/globals.css and the portal's layout (chart width is the screen width minus 81px on phones): 4.3px at 360, 4.8px at 390, 5.4px at 430, 8.0px at 600, 9.1px at 1024, 14.6px at 1400.

Steps set from that (criterion 1.3), revised after /code-review: they go by the chart's own width (`.chart { container-type: inline-size }` and `@container`), inside `@media screen and (max-width: 767px)`, so card padding can change without moving them and print is unchanged. Applied to `.dot-s1` and `.dot-s2` as `--chart-point-scale`, with `transform-box: fill-box; transform-origin: center`:

| Chart width | Scale | About at screen width |
| --- | --- | --- |
| 600px and wider (up to 686) | 1.1 | 681 to 767px |
| 520 to 599px | 1.25 | 601 to 680px |
| 440 to 519px | 1.45 | 521 to 600px |
| 350 to 439px | 1.72 | 431 to 520px |
| 349px and narrower | 2.2 | 430px and below |

Measured after, dots and squares the same width at every size: 360px 9.4, 390px 10.5, 430px 11.8, 431px 9.3, 520px 11.6, 521px 9.8, 600px 11.6, 680px 11.5, 681px 10.2, 700px 10.5, 766px 11.6 (340px, below the range, 8.8). 768px 5.15, 1024px 9.09 and 1400px 14.64, the same as before. Point centers moved 0px. Legend key 22px with a 6px square, change bar and goal meter heights unchanged. At 390px, Tab reaches the square points, each keeps its label ("Name, Month: number") and shows the navy 2px focus ring. The built CSS keeps the nested `@container` rules. Measured by script in the Claude desktop app's built-in browser on a local test page, not with Playwright (not installed in this repository). The test browser reported 767px as 767.33 wide, so neither the portal's phone layout nor this rule applied at exactly 767 there; on a real 767px screen both apply.

## Out of scope

- Screens from 768px to about 1000px wide (small tablets in landscape, narrow desktop windows): the sidebar takes room, so the chart is narrow and points look about 6 to 9px. Decision 1 keeps 768px and wider unchanged. Listed under "What could go wrong"; a later issue if Dillon wants it.
- Thicker lines on phones.
- The busy spinner after every click (#48, parked).
- Other chart types (CHT-09 to CHT-20, not built yet).

## What could go wrong

- Points too large at the top of the phone range (around 700 to 767px), or too small on the narrowest phones (360px), because the chart's scale changes with width. Guarded by measuring at 360, 390, 430, 600 and 767px (1.1) and setting the steps from those numbers (1.3).
- Points on the two lines overlap where the values are close, making a point hard to tap. Months are about 20px apart on a 390px phone, so 10px points leave a gap along the line; where the two lines meet, the first series stays on top (2.4), and Show table gives every number.
- The enlarged point moves off its line if it grows from the corner instead of the center. Guarded by 1.4: the test compares each point's center with the line's point before and after.
- The focus ring gets thicker on phones, since it grows with the point. Checked in 2.3; it should stay a clear navy ring, not a blob.
- Tablets and narrow desktop windows (768px to about 1000px) still show small points (about 6 to 9px). Accepted by decision 1; noted in Out of scope.
- The rule catches bars or other marks by accident. Guarded by 1.5 and by checking the change rows and goal meters on the same test page.

## How it will be checked, and as which roles

- typecheck, `npm test` and the build pass. No new unit tests: the change is CSS only, with no branch, parser, data or permission logic.
- Measured with Playwright on a test page in the session scratchpad that loads the real app/tokens.css and app/globals.css and the same markup TotalsCharts renders (a two-series attendance chart, with change rows and goal meters beside it), inside the portal's phone and desktop layout padding. At 360, 390, 430, 600, 767, 768 and 1400px wide, the test reads each point's rendered size and center and checks: 1.1 (9 to 12px at 767px and below), 1.2 (squares as wide as dots), 1.4 (centers unchanged), 2.1 (768px and 1400px the same as today), 2.2 (legend key computed size unchanged), and that bars and meters keep their size (1.5). A screenshot at 390px goes in the checkpoint report, before and after.
- Tab to a square point at 390px: the focus ring shows and the tooltip opens (2.3).
- Roles: no permission or server code changes, so nothing is checked per role in the database. The charts look the same to every role that can open the Reporting page. Nobody can sign in from a session (email code), so the signed-in check is Dillon's on the dev site after the push, as administrator, on his phone: Reporting, WJS 2026.
- Sample data only.

## After shipping

- [x] Release row: 0.28.1 in docs/progress.md.
- [x] Help guides: no guide shows or describes the chart points; nothing to update (confirmed at Checkpoint 3).
- [x] Progress page republished (version 17).
- [x] Style Guide page (https://claude.ai/artifact/B2xsv5F7bkUVCdkUymi8C9): CHT-01 caption now says "points about 10px on phones since 0.28.1" (version 27, 2026-11-16).
- [x] Dillon's look on his phone on the dev site, 2026-11-16: looks better.
- [x] Issue #47 closed with the commit.
