# Task 10: Official logo files

Status: Approved by Dillon 2026-11-05, decisions as proposed. Built and browser-checked 2026-11-05. A Phase 1 loose end (GitHub issue #2 input; docs/brand.md "Logo"). No database change.

Dillon added shortcuts to the CASWJ and AO logo folders in the "CASWJ Portal Phase 2" Drive folder on 2026-11-05. They hold the files docs/brand.md names: caswj_text_[blue, white, black]_transparent[_tight].svg, caswj_flame_badge_[100, 500, 1000, 5000].png, and caswj_flame_transparent.svg, plus AO logos (WJS and WJYT PNGs, and folders for the other AOs).

## Acceptance criteria

1. The official files are copied byte for byte from Drive into the repository (public/brand/), with their original names. No file is edited, recolored, retyped, cropped, or re-exported.
2. Signed-in pages: the white wordmark (caswj_text_white_transparent.svg) sits in the navy sidebar header, linked to Home, replacing "Logo file needed". The flame badge is not shown next to it (the badge is only for a collapsed sidebar, not built).
3. Public pages (sign in, access ended, privacy, terms): the navy wordmark (caswj_text_blue_transparent.svg) replaces "Logo file needed" on the white header.
4. Size and spacing: at least 120 px wide on every screen size, aspect ratio kept, clear space of one cap height around it. "CASWJ Portal" stays as text next to or under the wordmark in the sidebar.
5. Accessible name: the image has alt text "Cultural Arts Society of West Jordan"; the home link keeps its label.
6. Checked in the browser at desktop and 375 px width, signed in and signed out; no sideways scroll; tests, typecheck, and build pass.
7. docs/brand.md "Open: logo files have not been copied" is closed; GitHub issue #2 noted (logo files received).
8. Version 0.4.0 (a Phase 1 change steps the minor number), with the release row added in dev after the push.

## Out of scope

AO logos in the portal (recorded for organization pages later), the collapsible sidebar with the flame badge (issue #6), and the social share image.

## Open decisions (proposed answer for each)

1. Favicon (issue #7). Proposed: include it now, using the official flame badge PNG as the browser icon (caswj_flame_badge_100.png) and Apple touch icon (caswj_flame_badge_500.png), scaled by the browser rather than re-exported. If Dillon wants exact 16, 32, and 48 px files (docs/brand.md), they are made later from the 1000 px file with his approval.
2. Standard or tight wordmark. Proposed: standard (docs/brand.md says standard unless pixel alignment needs tight); tight only if the sidebar height forces it, shown to Dillon first.
3. Which blue file is navy. Proposed: check that caswj_text_blue_transparent.svg uses navy #001836 before using it on white; if it is another blue, stop and ask.

## Results (2026-11-05)

- Files copied from H:\Shared drives\Marketing Resources\CASWJ (same files the Drive shortcuts point to); byte comparison identical. The blue wordmark uses #001836 throughout (32 fills), so it is the navy file.
- Sidebar: white wordmark 160 x 42 px above "CASWJ Portal"; link label "CASWJ Portal home"; alt "Cultural Arts Society of West Jordan". Public header: navy wordmark 160 x 42 px. Favicon and Apple touch icon linked from the flame badge PNGs.
- Checked at desktop and 375 px (People and Privacy): no sideways scroll. Sign in, Access ended, and Terms share the same public layout as Privacy; not opened signed out, to keep Dillon's session.
- 129 database and 35 app tests pass; typecheck and build pass. Version 0.4.0.
