# Task: Design fixes 1 (approved style guide, small fixes)

Status: Approved by Dillon 2026-11-12 (Checkpoint 1), with both open decisions resolved as recommended. Built 2026-11-12 on claude/gracious-bardeen-0be7uh as 0.19.1; awaiting Checkpoint 3.

Source: the Portal Style Guide (https://claude.ai/artifact/B2xsv5F7bkUVCdkUymi8C9), approved by Dillon on 2026-11-11 and 2026-11-12, and docs/design-system.md (IDs below). The current code was checked at main 8f677cf.

## Scope

Five visual fixes that are already designed and approved. They are CSS and small markup changes only: no database change, no new data, no permission change. Target version 0.19.1.

## Acceptance criteria

### 1. Section menu dots centered (NAV-05)
1.1 On the annual report and monthly check-in, each dot in the closed section menu sits on the strip's center line (within 0.5px). Today they sit 2px right of center.
1.2 How: the row padding in `.rail a` changes from 6px to 4px. The open menu's names, status words, hover and keyboard focus look and behave as they do now.

### 2. Menu logo aligned (LOG-01)
2.1 In the open sidebar, the wordmark's first letter lines up with "Portal" and with the menu icons (within 1px). Today it starts about 6px to the right because the official file has empty space built into its left edge.
2.2 How: the image is shifted left by that built-in margin (3.75% of its width: 6px at 160px). The file itself is not cropped, edited or recolored. The logo stays 160px wide (never under 120px), and its clear space is kept.
2.3 The collapsed sidebar (flame badge) and the phone top bar are not changed.

### 3. Score card "/10" spacing (CRD-06)
3.1 On score cards (board review, results, board presentation, final report), the "/10" after a score sits clear of the number: a 6px gap at 22px on the Wellness and Impact cards, and a 12px gap at 30px on the Overall card. Today it is 24px or 32px with no gap.
3.2 The score numbers themselves, the card colors and the bottom color bars do not change. Screen readers still read the score and "out of 10" as they do now.

### 4. One hover for every clickable card (CRD-03, CRD-08, CRD-10)
4.1 Photo cards and document link cards share one hover: the card lifts 2px with a soft shadow, and its fill, border and teal bottom edge stay the same. Pressing returns it to rest. Today the document link turns gray on hover.
4.2 Hover applies only where a mouse can hover. With reduced motion on, the card does not move.
4.3 Document links get an action word at the right, so they read as clickable: "Open" with an outside-link arrow when the link leaves the portal (the Budget & Actuals sheet), and "View" with an arrow when it stays in the portal (the imported budget). The arrow nudges on hover.
4.4 Keyboard focus keeps the current visible focus ring.

### 5. Photo cards: 16:9 preview, original kept (CRD-08)
5.1 Every photo preview in the monthly check-in and annual report is 16:9. The photo fills the frame and its edges are trimmed for the preview only. Today previews are 4:3.
5.2 The uploaded file is not resized or cropped (it is not today, and this does not change). Clicking or pressing Enter on a photo opens the existing larger preview, which shows the whole original.
5.3 Each card shows the original size in small gray text, for example "Original 1600 × 1200". The size is read from the image in the browser, so no database change is needed.
5.4 The cursor is the normal pointer finger, not a zoom glass. A faint expand icon sits in the photo's top-right corner and brightens on hover or keyboard focus. The button keeps its accessible name ("Open the full photo").
5.5 A photo without a photographer's name shows a "Needs credit" status label in its caption, in place of today's pink edge. The existing message above the photos ("1 photo needs the photographer's name") stays.

## Out of scope (later tasks)
Dark theme and color tokens, the brand chart palette and chart library, the metric display picker, rich text answers, per-digit code boxes, and checking the 0.17.0 frozen column and phone cards against the style guide.

## Decisions (Dillon 2026-11-12: use the recommendations)
1. Should the logo offset also apply to the navy wordmark on the public pages (sign-in, privacy, terms, not found)? Decided: yes, so the logo lines up with the page text there too.
2. Should the photo's original size show to everyone who can see the photo, or only to people who can edit it? Decided: everyone; it is small and helps people know what they uploaded.

## How it will be checked
- typecheck, lint and the app tests pass; the build succeeds.
- Administrator browser check on dev at desktop and phone width, light theme: measured dot centering (1.1), logo alignment (2.1), score spacing (3.1), hover and press on both card types (4.1), 16:9 previews and the full preview (5.1, 5.2), the "Needs credit" label (5.5), keyboard focus and reduced motion.
- No sample sign-in is needed: photos and score cards look the same for every role that can see them, and no permissions change.

## Docs to update with the change
docs/design-system.md (mark the five items as built), docs/decision-log.md, docs/session-handoff.md, the release notes for 0.19.1. Help guides: offer updates at Checkpoint 3 if any screenshot shows the changed photo cards or document links.

## Build results (2026-11-12, 0.19.1)

Changed: app/globals.css, components/Wordmark.tsx (comment only), components/PhotoPanel.tsx, app/(portal)/budgets/page.tsx, package.json. No database, permission or data change.

Checked:
- typecheck passes; build succeeds; 113 app tests and 281 database tests pass. There is no lint script in package.json, so lint was not run. Note: `npm test` fails on Node 22 before any test runs (`node --test tests/app/` cannot take a folder); the tests pass when given the files (`node --test tests/app/*.test.ts`). This is not caused by this change.
- Measured with the real stylesheets and logo file in a test page (Playwright, desktop 1400px and phone 390px). Dot offset from the strip's center line: 0px (1.1). Wordmark first letter, "CASWJ Portal" and the menu icon all start at the same x (2.1); phone top bar margin unchanged at 0 (2.3). "/10": 22px with a 6px gap, 30px with a 12px gap (3.1). Hover on photo and document cards: 2px lift and shadow, white fill kept; pressed returns to rest; with reduced motion the card does not move (4.1, 4.2). Outside-link arrow nudges on hover (4.3). Keyboard focus ring 3px solid (4.4). Preview ratio 1.778 (16:9), pointer cursor, expand icon 0.55 opacity at rest and 1 on hover, no pink edge, "Needs credit" label and "Original 1200 × 1600" shown (5.1, 5.3, 5.4, 5.5).
- Not yet done: the signed-in administrator check on dev. Signing in needs Dillon's email code, which this cloud session cannot enter. Dillon can check after the push (budget page document links, a monthly check-in with photos, the annual report section menu, a board review score card).

Found while building:
- The read-only photo list on the report view (components/ReportView.tsx) uses the same `.photo` card but cannot be clicked. It gets the 16:9 preview, but not the lift, the pointer or the expand icon, so it does not look clickable.
- The section menu's header icon (`.rail-head`, 6px padding) sat 2px right of the dots' center line. Fixed at Dillon's request (4px).

## Added before ship (Dillon 2026-11-12: "make fixes and ship and update before ship, align icons to optical center of their frame")
- Icons on the optical center of their frame: measured in a browser (ink box center and center of weight, halfway between). Section menu header icon, status dots (lock up 0.4px, "!" down 0.6px), photo expand icon, and the collapse and expand button icons (1px nudge from 2026-11-10 removed). All within 0.25px after the change.
- `npm test` fixed for Node 22 (the scripts list the test files); package-lock.json version synced to 0.19.1.
- Help guides updated: AO chairs 1.2, Administrators 1.3, AO members 1.2, CASWJ staff 1.2 (Open and View on budget cards; Needs credit, wide previews and original size on photos). The annual report screenshot still shows the menu dots 2px off center; too small to retake.
