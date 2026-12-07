# Task: Style batch 5, dark theme (THM-01) and token decisions (P-02, O-1, O-3)

Status: Approved, not built. Approved by Dillon at Checkpoint 1 on 2026-11-16, as written. Step 11 (issue #39). First drafted 2026-11-12 (tag archive/draft-style-batch-5); brought up to date with main (0.30.0) on 2026-11-16, with Dillon's answers from the question window the same day.

Source: batch 5 in docs/style-guide-audit.md; docs/design-system.md ("Dark theme (THM-01)", P-02, O-1, O-3, "Chart colors: Brand"); decision log 2026-11-11 and 2026-11-12 (dark palette approved; the choice is saved to each person's account). The Portal Style Guide page shows THM-01 with its Theme chips; where a detail is only on that page, the build copies the guide's CSS for that ID.

Runs alongside "FLD-15 · Rich text · criteria" (#50) at Dillon's request (2026-11-16). Both touch app/globals.css later; whichever merges second rebases.

## Decided by Dillon (2026-11-16, question window)

1. **P-02 focus ring:** one ring everywhere, 2px with a 2px offset, through one new token `--caswj-focus`: navy #001836 in light, near-white #eef2f7 in dark, white on navy surfaces (sidebar, report cover, score cards) in both. The 3px deep-teal rings (`.approve`, `.photo .ph`, `.collapse-button .edge-circle`, `.link-button`, `.scorer button`, `.board-steps a`, and the two blocks near lines 2824 and 3511 of app/globals.css) move onto it.
2. **O-1 radius:** rename the 10px `--caswj-radius-button` to `--caswj-radius-nav` (sidebar links keep 10px); add `--caswj-radius-button: 6px` and point BTN-01 `.btn` at it. No visible change.
3. **O-3 breakpoints: in this batch, strictly two widths.** 767px (with its 768px min-width partner) and 560px. Mapping: 760 → 767; 640, 600, 520, 480 → 560; 400 and 399 → 560. The JavaScript `matchMedia` checks in components/Sidebar.tsx already use 767/768 and stay.
4. **THM-01 scope:** the saved choice, as approved 2026-11-12: Match my device (default), Light, Dark, saved to the account.
5. **Storage: a new table**, not a column on `people` (see Part C).
6. **Where the setting appears:** an Appearance group on the person's own profile page, plus a "My profile" link in the sidebar.
7. **View as:** the administrator's own theme stays; the Appearance group is hidden during a view.

## Claude's calls (correct any at Checkpoint 1)

- **Charts:** batch 3 shipped in 0.28.0, so dark charts use the approved brand dark series (teal #4ebfae, gold #d4ac59, pink #ff5e9f, light blue #8ab8f5, lime #c6e05a, orange #ff9a4d; tracks and low heat-map shades navy-blue). The older chart row in the THM-01 table (#2fbdb5 …) is corrected in docs/design-system.md to match.
- **No flash of the wrong theme:** the server writes `data-theme="light"` or `"dark"` on `<html>` before sending the page (no attribute for Match my device, where CSS follows `prefers-color-scheme`). It reads a small `caswj-theme` cookie, written at sign-in and whenever the person saves. The account stays the source of truth. No script before paint; no new package. CSS `color-scheme` is set so browser controls and scrollbars match.
- **Sign-in and public pages** follow the device (no account is known yet).
- **Print and PDF** always use the light theme.
- **Administrators do not change anyone else's theme**, and cannot read it either; nothing needs it.
- **New styles: none.** The Appearance group reuses FLD-09 (fieldset and legend) and BTN-11 (chips, as three radio choices); the My profile link is a NAV-02 sidebar link. If the build needs anything new, it starts as Proposed and comes back to Dillon.

## What exists today (read 2026-11-16, main 26db7e0)

- app/tokens.css has light values only; no `prefers-color-scheme` or `data-theme` rules anywhere in app/ or components/.
- Focus: 5 rules at 2px navy (approved 2026-11-04), 8 at 3px deep teal, one white-on-navy override.
- Radius tokens: `--caswj-radius-button` 10px (used by sidebar links), `-cta` 12px, `-menu` 8px; `.btn` uses a literal 6px.
- Breakpoints in app/globals.css: 767 (14), 768 min (4), 760 (2), 640 (2), 600 (2), 560 (1), 520 (1), 480 (1), 400 (1), 399 (1).
- Literal colors: about 42 lines in app/globals.css hold hex values (more with rgba); one page, app/(portal)/annual/(report)/page.tsx, holds hex values.
- Profiles: /profiles/[id] already works out `isSelf`. The sidebar has Profiles (the directory) but no link to your own profile.
- `people.updated_at` is used by the administrator edit forms (app/(portal)/people/actions.ts) to catch conflicting edits; that is why the theme does not go on `people`.

## Part A: token decisions

A.1 `--caswj-focus` exists in app/tokens.css with its light and dark values; every `:focus-visible` outline in app/globals.css uses it (2px, 2px offset; the photo card keeps its inside offset). No 3px or deep-teal ring remains.
A.2 `--caswj-radius-nav` (10px) and `--caswj-radius-button` (6px) exist; sidebar links use the nav token, `.btn` the button token. Nothing moves on screen.
A.3 app/globals.css uses only `max-width: 767px`, `min-width: 768px` and `max-width: 560px`. Each moved rule is checked at its old width, at 560 and at 767 (Part F).

## Part B: dark tokens and surfaces

B.1 Every value in the THM-01 table (text, surface, page, shaded areas, dividers, secondary and supporting text, links, problem tint, status fills) is added as the dark value of the existing light token, plus the role tokens the design system names: `fill-brand`/`on-brand`, `fill-strong`/`on-strong`, `on-accent`. Light values do not change.
B.2 Dark applies when `<html data-theme="dark">`, or when there is no `data-theme` and the device prefers dark.
B.3 No stray colors: every literal color in app/globals.css and in components and pages either uses a token or is on a short list in the checkpoint report as the same in both themes (for example the gradient band and cover art). A test fails if a new literal color appears outside app/tokens.css and that list.
B.4 Navy surfaces in dark: page and menu #000d1e, cards #08192e; the sidebar, report cover and score cards keep their navy look with white text and a hairline border.
B.5 Primary buttons (BTN-01) in dark are gold with navy text (BTN-03 look, 8.3:1) and keep hover, focus, disabled and busy states. Selected states (pressed BTN-11 chips, approved sections) invert to near-white with navy text.
B.6 Dark pages use the white wordmark (LOG-01); the navy wordmark (LOG-02) never shows on a dark background.
B.7 Problem messages keep the pink bar on the dark problem tint with near-white text; status labels keep dot plus words on the dark fills.
B.8 Charts use the brand dark series and dark tracks; every chart still gives its numbers as text (legend, tooltip, table).
B.9 Contrast: every text pair in both themes is 4.5:1 or more, measured. From the approved values on the dark card: body 15.7:1, secondary 8.3:1, supporting 11.7:1, links 9.7:1, gold 8.3:1; on the shaded color the lowest is secondary text at 7.1:1; problem tint 13.9:1; status fills 11.7:1 or more. The focus ring is 3:1 or more against every background it sits on.
B.10 Theme changes do not animate when motion is off; with motion on, any transition uses the existing motion tokens.
B.11 Printing or exporting a PDF from dark gives the light layout.

## Part C: the saved choice (Checkpoint 2: one migration)

C.1 New table `public.person_preferences`: `person_id` (primary key, references `people`, removed with the person), `theme` text not null default `'device'`, check in `'device'`, `'light'`, `'dark'`, plus `updated_at`. No row means Match my device. Sketch name: `20261117000001_person_preferences.sql`.
C.2 Row-level security on: a signed-in person can read only their own row. No direct insert, update or delete for anyone; changes go through one function, `public.set_my_theme(p_theme text)`, which writes only the signed-in person's own row (`security definer`, fixed `search_path`).
C.3 The table carries the audit trigger and `zz_view_as_guard` like every other table; the function is refused during a read-only View as.
C.4 Values other than the three are refused with a clear problem message.
C.5 docs/data-dictionary.md (the table) and docs/permissions-matrix.md ("Change own theme: everyone signed in, own account only") are updated.

## Part D: the setting

D.1 On your own profile page only, an "Appearance" group (FLD-09 fieldset and legend) with three choices as BTN-11 chips that work as radios: Match my device, Light, Dark. Keyboard: Tab into the group, arrows move, Space chooses. 44px targets. The current choice is shown by more than color.
D.2 Saving uses the usual saved state; the page changes theme without a reload; the cookie is rewritten.
D.3 Not shown on anyone else's profile, including to administrators, and not shown during View as.
D.4 The sidebar gets a "My profile" link (NAV-02, with an icon in the collapsed strip) to /profiles/<your id>, current-page highlight when there. To check at build: the page works for a person with no profile row yet.
D.5 Match my device follows the device and switches when the device switches, without a reload.
D.6 The choice follows the person to another browser after sign-in. A new person starts on Match my device.
D.7 No flash: on a full page load the first painted frame is already in the chosen theme.

## Part E: docs

docs/design-system.md: THM-01 marked built, chart row corrected, P-02, O-1, O-2 and O-3 closed, NAV-04's "full width under 400px" changed to 560px. docs/design-system-tokens.json gets the dark values and the new tokens. docs/decision-log.md gets the 2026-11-16 answers. The Help guides are offered for update at Checkpoint 3 (profile page and sidebar change).

## Out of scope

Tokenizing radii other than button and nav; field-border contrast (#d6dde7 and #2b3f58 are under 3:1 against their surfaces, in light today too; flagged for a later decision); forced-colors rules (P-03); scroll-padding (P-01); emails; a general settings page; FLD-15 rich text (#50).

## What could go wrong

- A rule moved from 640 or 600 down to 560 stops applying between 561 and 640px, so a row that used to stack may squeeze; a rule moved from 400 up to 560 (menu full width, smaller code boxes) now applies on more phones. Each is looked at in Part F.
- A literal color missed in a component shows light-on-light or dark-on-dark in one theme. B.3's test is the guard.
- The cookie and the account disagree (cookie cleared, or changed on another device): the page follows the cookie or the device until the next sign-in or save. Accepted.
- The navy wordmark or a navy button slips onto a dark surface and disappears.
- The new table misses `zz_view_as_guard` or the audit trigger; the existing "every table has the guard" test catches the first.
- Two parallel sessions both edit app/globals.css (this and FLD-15): a rebase conflict, resolved by whoever merges second.

## How it will be checked, and as which roles

- Database tests (tests/db): no row reads as device; only the three values are accepted; a person changes their own and not another's; an administrator cannot change or read another person's row; refused during a read-only View as; the audit trigger records the change; the existing guard-on-every-table check passes. Run on dev after the Checkpoint 2 apply, read-only verification afterwards.
- App tests (tests/app): reading the cookie and the account value; the `<html>` attribute for each choice; the literal-color check (B.3); only the three allowed breakpoints in app/globals.css (A.3); one focus token (A.1).
- Playwright with the real app/tokens.css and app/globals.css (the method from Design fixes 1; pre-installed Playwright, no new package): buttons, fields, messages, status labels, tables, cards, sidebar, cover, score cards and charts in light and dark at 1400, 767, 560 and 390px; every text pair measured against B.9, the focus ring against 3:1, and the first frame against D.7. Each moved breakpoint rule looked at at its old width and new width.
- Scripted role checks on dev: administrator (own Appearance group shown, another person's profile shows none, View as hides it and keeps the admin's theme) and a sample AO member (own group shown, saves, theme follows after a new sign-in). Where a role check needs a sign-in code, that role is checked in the database as a sample person instead, and the report says so.
- Administrator browser check on dev: light, dark and Match my device; desktop and 375px; keyboard only.
- Dillon's look on the dev preview, with the Portal Style Guide open beside it.
- /code-review on the diff against main and the supabase-postgres-best-practices skill on the migration, before Checkpoint 3.

## After shipping

- [ ] Release row on dev (production per #49).
- [ ] Help guides: offer the update (profile page Appearance group, My profile link); if declined, note it in docs/session-handoff.md.
- [ ] Portal Style Guide page: THM-01 marked built; focus ring, radius and breakpoint notes updated.
- [ ] docs/progress.md updated and the CASWJ Portal Progress page republished.
- [ ] Issue #39 closed with the PR.
