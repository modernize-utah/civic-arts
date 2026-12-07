# Step 17: Space between stacked sections (issue #54)

Status: Approved by Dillon at Checkpoint 1 on 2026-11-18, as written (including Claude's calls in Decisions 2). Database change: none. New package: none. Version: 0.37.0 (Claude's call). CSS and design docs only.

## Scope decided by Dillon (2026-11-18, question window)

- Asked for (Step 12 hand check, 2026-11-17, issue #54): the annual report's notices and the Introduction card touch each other. Chosen from Parked as Step 17.
- Gap: **space-24 (24px)**, from the approved spacing scale on the Style Guide (space-4, 8, 12, 16, 24, 32, 40, 48). Dillon first picked 20px, then pointed out that 20 is not on the approved scale, and chose space-24.
- Notices in a row: **the same gap** as everything else (no smaller gap for notices).
- Tokens: **the eight approved spacing tokens go into the code** (`--space-4` to `--space-48`). In this step only the new gap rule uses them. Other spacing moves onto them later, section by section, through reviewed tasks (docs/ui-ux-principles.md, Part 7).
- Approach: one rule for every page. Dillon answered the approach question with the spacing-scale screenshot; Claude reads that as "one rule, built on the approved scale". He can change it at Checkpoint 1.

## What exists today (measured 2026-11-18 on the dev server against dev, main 8204cf7, 0.36.0, as administrator)

- In app/globals.css, CRD-01 `.card`, MSG-03 `.notice`, MSG-01/02/06 `.message` and MSG-04 `.confirm` have no outer margin. Only CRD-02 `.section` has `margin-top: 20px`. CRD-05 `.cover` and `.thanks` have `margin: 24px 0`. Card grids (`.cards`) use `gap: 16px`.
- **Annual report** (`app/(portal)/annual/(report)/page.tsx`, WJS 2026): cover to first notice 24px; then **0px** from "Final, version 4" to "Submitted by", to Introduction, and between all ten section cards (Organization through Agreement). This happens at 1280px and at 375px.
- **Board review screen** for one report (`/board?org=…&year=2026`): its section cards are also **0px** apart.
- The other signed-in pages, checked by script at 1280px (Home, Organizations, People, Profiles and one profile, Contacts, Calendar, Reporting, Budgets, Finance forms, Volunteer hours, Check-ins, Staff review, Board review list and results, Annual summary, Metrics, Onboarding, Roles, Imports, Periods, Venues, Launch, Reminders, My reminders, Feedback, Help, Releases, Meetings, Report years, an organization profile, View as): no touching boxes found.
- No spacing tokens exist in app/tokens.css or app/globals.css yet. docs/design-system-tokens.json lists them as values only.

## Part A: the tokens

1. app/tokens.css gets the eight approved tokens: `--space-4: 4px`, `--space-8: 8px`, `--space-12: 12px`, `--space-16: 16px`, `--space-24: 24px`, `--space-32: 32px`, `--space-40: 40px`, `--space-48: 48px`. They are the same in light and dark.
2. No existing margin, padding or gap changes to use them in this step. The 6, 10 and 20px values in the code stay as they are (docs/ui-ux-principles.md, Part 7).
3. docs/design-system-tokens.json says which tokens are now in the code.

## Part B: the gap (SPC-01, Proposed)

1. A new style **SPC-01 Space between stacked boxes**. When a card (CRD-01, CRD-03), section (CRD-02), notice (MSG-03), message (MSG-01, MSG-02, MSG-06), confirmation panel (MSG-04), draft flag (MSG-05), report cover (CRD-05), thank-you card or table box comes right after another one in normal page flow, it gets `margin-top: var(--space-24)`. This is one rule in app/globals.css.
2. The rule does not apply inside grids or rows that set their own gap (for example `.cards`, chip rows and score cards), so card grids keep their 16px gap and line up as before. The builder lists every grid or flex container on the pages above that holds two of these boxes, and checks each one.
3. CRD-02 sections keep their own 20px top margin where nothing box-like comes before them (for example under a page heading). Where one follows another box, they get 24px like everything else.
4. Results on the annual report: 24px between the two notices, between the notices and Introduction, and between every report section. The space under the cover stays 24px and does not double, because the cover's margin and the new margin overlap (they collapse). The same applies on the Board review screen.
5. Nothing else changes: no wording, no permissions, no order of sections, and no change to the PDF (it has its own layout).

## Part C: design records

1. docs/design-system.md: a new SPC-01 row (Proposed, built in 0.37.0) and a line saying the spacing tokens are in app/tokens.css.
2. The Portal Style Guide page already shows SPC-01 as Proposed under "Spacing, corners and motion" (page version 44, added 2026-11-18 in this session). After the build it is marked "built in 0.37.0, still Proposed" until Dillon approves it.

## Decisions

1. Dillon (question window, 2026-11-18): space-24, the same gap for notices, tokens plus the gap rule, and one rule for every page (as read from his screenshot answer).
2. Claude's calls: the style ID SPC-01 (a new SPC family for spacing rules); which boxes the rule covers (B.1); grids and rows left alone (B.2); version 0.37.0. Dillon can change any of these at Checkpoint 1.

## What could go wrong

- A card grid or flex row picks up the margin and its first row no longer lines up. B.2 and the grid check cover this.
- A page that already added its own spacing (for example `margin-top` inline on one card) ends up with double space. The script that found the touching boxes is run again after the change to find gaps above 24px between these boxes.
- Space that was 20px under a section becomes 24px when another box sits above it: a 4px shift on a few pages. This is expected.
- Pages look longer on phones: ten report sections add about 240px of scrolling. The space is the one Dillon chose.
- A new box type added later that is not in the list in B.1 will not get the gap. The design-system row lists the covered classes so new ones are added there.

## How it will be checked, and as which roles

- The gap script used for this draft, run again on the dev server against dev as administrator, at 1280px and 375px, light and dark, on every page listed above: no two of these boxes closer than 24px. Card grids keep 16px. No page has a gap above 24px between two such boxes where there was none before.
- Screenshots before and after of the annual report (WJS 2026) and the Board review screen.
- Non-administrator views: spacing is CSS only and the same for every role. The pages an AO leader sees (annual report, check-ins, Home) are covered by the same script as administrator. No sign-in as a sample person is needed, and no permission changes.
- Unit and build checks: `npm run test:app`, typecheck and the build pass.
- Dillon looks at the annual report on the dev site.
- Before ship: /code-review on the diff. There is no migration, so no database skill and no Checkpoint 2.

## After shipping

- Release row 0.37.0 on dev (production per #49).
- Help guides: no screen or permission changes are described in the guides. Offer an update anyway at Checkpoint 3, and note it in docs/session-handoff.md if declined.
- Style Guide page: SPC-01 marked built in 0.37.0, still Proposed, until Dillon approves it.
- Close issue #54 with the commit.
- Progress page republished from docs/progress.md.
