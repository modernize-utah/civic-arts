# UI/UX Principles for The Reportal

Status: Draft, v0.1 (November 4, 2026). Reference doc, referenced from CLAUDE.md. Provided by Dillon.

## How to read this file

Each principle has three parts, kept separate on purpose:

- **Source rule:** what the original reel actually stated.
- **Implementation:** suggested code for the Reportal stack (Next.js, CSS). This is an interpretation, not from the source.
- **Notes:** caveats, open questions, or things to verify.

Sources:

- Reel A: @motion_ui_interface, "Why premium apps feel smooth." Premise: premium apps aren't faster, they move better. (6 motion principles)
- Reel B: Design Motion (labeled as AI content), five fixes for making a desktop dashboard work on a 375px phone. (5 responsive principles)

Reel B also promoted a "UX Engine 2.3 Claude Code plugin" with benchmark claims. None of that could be verified and none of it is included here. Only the five CSS techniques, which are established practice, are carried over.

## Part 1: Motion (Reel A)

### Global motion rules

**Implementation:** define timings and curves once as tokens so every component pulls from the same set.

```css
:root {
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);        /* fast, then slow */
  --ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);  /* slight overshoot */
  --dur-quick: 200ms;
  --dur-expand: 350ms;
  --dur-success: 470ms;
  --stagger: 100ms;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

**Notes:** The reduced-motion rule is an addition, not from the reel. It respects users who turn off animation in their OS settings and should be treated as required, not optional.

### M1. Button press: "Sink, then spring"

**Source rule:** On press, the button scales to 95%, then springs back with a slight overshoot (about an 800 ms curve).

**Implementation:**

```css
.btn {
  transition: transform 300ms var(--ease-spring);
}
.btn:active {
  transform: scale(0.95);
  transition-duration: 80ms;
}
```

**Notes:** 800 ms is long for a button and may feel sluggish in a busy admin tool. The 300 ms release above is an adjustment. Test both and pick by feel.

### M2. Pull to refresh: "Resist the pull"

**Source rule:** The list moves 35% of the finger's travel distance (rubber-band resistance).

**Implementation:** `translateY = fingerDistance * 0.35`, with a refresh threshold and a spring back to 0 on release.

**Notes:** Only relevant if the Reportal adds pull-to-refresh on mobile views. Skip until then.

### M3. Rolling numbers: "Roll, don't jump"

**Source rule:** Changed digits roll into place, staggered 100 ms apart, with a slight overshoot.

**Implementation:** Render each digit in its own column (`overflow: hidden`), translate a vertical strip of 0 to 9 to the new value, and set `transition-delay: calc(var(--i) * var(--stagger))` per digit. Only animate digits that changed.

**Notes:** Good fit for KPI tiles and report totals. Pair with tabular numerals (R2) so widths don't shift mid-roll.

### M4. Drag to reorder: "Lift, then make room"

**Source rule:** The dragged item lifts to 105%, and other items slide out of the way over 200 ms.

**Implementation:**

```css
.sortable-item { transition: transform var(--dur-quick) var(--ease-out); }
.sortable-item.is-dragging {
  transform: scale(1.05);
  box-shadow: 0 8px 24px rgb(0 0 0 / 0.18);
  z-index: 10;
}
```

**Notes:** The shadow is an addition to sell the "lift." If using a library like dnd-kit, set its transition duration to 200 ms.

### M5. Card expand: "Fast, then slow"

**Source rule:** Ease-out, 350 ms. Not linear.

**Implementation:** `transition: all var(--dur-expand) var(--ease-out);` Animating `grid-template-rows: 0fr` to `1fr` avoids height-auto problems.

### M6. Success state: "Draw the win"

**Source rule:** Draw the circle first, then the checkmark tick. 470 ms total.

**Implementation:** SVG circle and path using `stroke-dasharray`/`stroke-dashoffset`. Circle animates roughly 0 to 280 ms, check roughly 280 to 470 ms.

**Notes:** The split within the 470 ms is an estimate. The reel gave only the total.

## Part 2: Responsive and mobile (Reel B)

Target: dashboards must work on a 375px phone screen.

### R1. Tables become cards below 640px

**Source rule:** A six-column table on a phone hides most columns behind a sideways swipe. Below 640px, each row becomes a stacked card.

**Implementation:** Give each `<td>` a `data-label` attribute. Under `@media (max-width: 639px)`, set rows to `display: block` and show the label with `td::before { content: attr(data-label); }`.

### R2. Big numbers stay on one line

**Source rule:** A KPI like "+€5.3M" wraps and strands the plus sign. Fix with `white-space: nowrap`, tabular numerals, and a font size capped around 30px.

**Implementation:**

```css
.kpi-value {
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  font-size: clamp(1.25rem, 6vw, 1.875rem); /* max 30px */
}
```

### R3. Inputs at 16px or larger

**Source rule:** iOS zooms into any form field under 16px. Use 16px minimum. Use `inputmode="numeric"` (and the right `autocomplete`) to bring up the correct keyboard.

**Implementation:**

```css
@media (pointer: coarse) {
  input, select, textarea { font-size: 16px; }
}
```

Add `inputmode="numeric"` to whole-number fields (counts, attendance, seat numbers). Use `inputmode="decimal"` for money.

**Notes:** The reel's example was `autocomplete="cc-number"`. The Reportal should not be collecting card numbers, so use whatever `autocomplete` value matches the actual field.

### R4. 44px touch targets, on touch devices only

**Source rule:** 28px buttons get missed by thumbs. Use `@media (pointer: coarse)` to set a 44px minimum on phones while mouse users keep the dense layout.

**Implementation:**

```css
@media (pointer: coarse) {
  button, a, [role="button"], input[type="checkbox"] {
    min-height: 44px;
    min-width: 44px;
  }
}
```

**Notes:** When this was applied to Cue Command, the bigger targets squeezed neighboring header elements. Check headers and toolbars after adding it.

### R5. Bottom bars respect the safe area

**Source rule:** A fixed bottom action bar covers the last row of content. Fix with `padding-bottom: env(safe-area-inset-bottom)` and extra room below the list.

**Implementation:**

```css
.bottom-bar {
  position: fixed; bottom: 0;
  padding-bottom: env(safe-area-inset-bottom, 0px);
}
.list-with-bottom-bar {
  padding-bottom: calc(var(--bottom-bar-height) + env(safe-area-inset-bottom, 0px));
}
```

Requires `viewport-fit=cover` in the viewport meta tag.

**Notes:** In Cue Command, a component with its own safe-area padding stacked with the page's, leaving extra space. Apply the inset in one place only.

## Part 3: Data tables (Reel C)

Source: Reel C, Design Motion, "Your table is a spreadsheet. Six decisions fix that." (screen recording shared by Dillon, 2026-11-04). The recording also ran into an unrelated reel about dark mode; that part is not included.

### T1. Align: "Numbers right. Text left."

**Source rule:** Right-align number columns and use tabular (even-width) digits so a column of amounts reads like a receipt. Text stays left-aligned.

**Implementation:** `.table { font-variant-numeric: tabular-nums; }` and a `.num` class with `text-align: right` for number cells and their headings.

### T2. Rows: "One hairline. Hover does the rest."

**Source rule:** One thin line between rows, and highlight the row under the pointer. Zebra stripes only earn their place on very wide tables (about 12 columns or more).

**Implementation:** 1px rule between rows; on `(hover: hover)`, the hovered row gets a light background and a thin accent bar on its left edge.

### T3. Density: "Row height is a decision."

**Source rule:** Pick row height on purpose: compact for operations work, default for everyday use, comfortable for review. The reel showed default 48px and comfortable 56px.

**Notes:** The compact height was hard to read in the recording; confirm before using it.

### T4. Sticky: "Context stays on screen."

**Source rule:** Pin the identity columns (`position: sticky; left: 0`) when scrolling sideways and pin the header (`top: 0`) when scrolling down.

**Notes:** A table inside a sideways-scrolling box can't pin its header to the page; it needs its own height limit, or the page header approach.

### T5. Cells: "Truncate. Never wrap."

**Source rule:** A missing value gets a dash, not a blank. Long text is truncated with the full text on hover. Numbers are never truncated. One line per row.

**Notes:** A tooltip on hover alone hides the full text from touch and keyboard users; also show it on focus, or on the record's own page.

### T6. Actions: "Reveal on hover or focus."

**Source rule:** Row actions appear on hover or keyboard focus. Touch screens keep a visible menu button (kebab). A sort arrow shows only on the active sort column.

## Part 4: Dense work apps (Reel D)

Source: Reel D, Design Motion, five decisions presented as "reverse-engineered" from the Linear app (screen recording shared by Dillon, 2026-11-04). Several of these conflict with choices already made for the portal; see the Notes.

### L1. Density: "Density reads as competence."

**Source rule:** 13px text, 32px rows, letter spacing -0.01em, every row the same height.

**Notes:** Conflicts with the portal's rules: 44px minimum tap targets (CLAUDE.md), 16px fields (R3), 48px default rows (T3), and two-line People rows (Dillon, 2026-11-04). Not adopted. Linear is built for people who use it all day; many portal users will be occasional volunteers.

### L2. Borders: "Borders, not shadows."

**Source rule:** No box shadows. Separate things with a 1px border at about 8% opacity, and layer surfaces: background, list surface, and a slightly lighter hover surface.

**Notes:** The portal already separates cards and rows with 1px rule borders. The one shadow is on the primary button's hover (approved 2026-11-04).

### L3. One color: "One color. Everything else grey."

**Source rule:** Use one brand color for action. Show status with icons and grey, not seven colors.

**Notes:** The portal's status labels use light teal, gold, pink, and grey tints with text. CASWJ's brand has several accents by design (docs/brand.md). Open: whether status labels should go grey with an icon.

### L4. Keyboard: "The UI answers first."

**Source rule:** Keyboard shortcuts for common actions (for example C to create, Command or Ctrl+K to search). Hover responds in 80ms; no transition longer than 150ms; no overshoot ("snappy, not bouncy").

**Notes:** Timing not adopted: Dillon kept M1's 300ms spring with its slight overshoot (2026-11-04). The portal's hover stays 200ms. Keyboard shortcuts are a new feature; listed in the backlog.

### L5. Alignment: "Invisible when right."

**Source rule:** Everything on a 4px grid, 16px icons centered in their row, numbers right-aligned.

**Notes:** Numbers right is T1. Most portal spacing is already in multiples of 4 (8, 12, 16, 24, 32); a few gaps are 6px or 10px.

## Open items before adopting

- Decided 2026-11-04: M1 uses the 300 ms release (Dillon).
- Confirm the Reportal's mobile breakpoint is 640px or align R1 to the existing one.
- Verify every principle on a real iPhone, not only a browser emulator. Safe-area and input-zoom behavior especially.

## Status in the portal (kept current from the code repo)

| Principle | Status |
| --- | --- |
| Global motion tokens and reduced-motion rule | Applied 2026-11-04 (app/globals.css) |
| M1 button press | Applied 2026-11-04 with the 300 ms release (Dillon chose 300 ms over 800 ms) |
| R3 inputs 16px | Already true (fields use the 16px body size) |
| R4 44px targets | Already true everywhere (all devices, not only touch) |
| R1 tables to cards | Not yet. The portal's phone breakpoint is 767px; the People table scrolls sideways on phones |
| T1 align | Applied 2026-11-04: tabular digits in every table, `.num` for number columns (none in Phase 1 yet) |
| T2 rows | Applied 2026-11-04: hairlines kept, hover highlight with a deep-teal left bar (mouse only), no stripes |
| T3 density | Default rows are at least 48px; no compact or comfortable choice yet |
| T4 sticky | Not yet. Decide together with R1 (phone tables) |
| T5 cells | Partly: People shows a dash for no roles. One line per row not adopted: Dillon chose to keep name and email on two lines in People (2026-11-04). Truncation not done |
| T6 actions | Not applicable yet (Phase 1 tables have no row action menus or sorting; the Person page's membership actions are forms, kept visible) |
| L1 density | Not adopted (conflicts with 44px targets, 16px fields, 48px rows) |
| L2 borders | Already true, except the approved primary-button hover shadow |
| L3 one color | Open: status labels use brand tints with text today |
| L4 keyboard and timing | Timing not adopted (Dillon kept the 300ms spring, 2026-11-04); shortcuts are in the backlog |
| L5 4px grid | Mostly true; not audited |
| M2 to M6, R2, R5 | Not applicable yet (no pull to refresh, rolling numbers, drag to reorder, expanding cards, success animation, KPI tiles, or bottom bars in Phase 1) |

## Part 5: Side menus (Reel F)

Source: Reel F, @motion_ui_interface, "Six more details that make apps feel smooth," item 06 "Side menu: push, don't cover" (screen recording shared by Dillon, 2026-11-10; frames read with ffmpeg). Dillon asked to apply this principle to side menus throughout the portal. The recording also showed items 04 (long press: sink, then lift) and 05 (page dots: stretch, then snap); those were not requested.

**Source rule:** When a side menu opens, the page moves aside instead of the menu sliding over it: the page slides 150 px and scales to 86%, on a smooth ease-out curve with no bounce. The clip ran at quarter speed over 800 ms, so the real motion is about 200 ms.

**Portal rule (proposed):**
- Any side menu that opens (the phone menu, the report's section menu) pushes the page: the content slides aside and scales slightly, so people still see where they were and the menu never hides what they were reading.
- 200 ms, ease-out (the motion tokens in Part 1), no overshoot. With reduced motion on, the page moves to its place without animating.
- The page dims slightly while the menu is open (Dillon 2026-11-10), so the menu reads as the active layer; it brightens again when the menu closes.
- Desktop sidebar: it is always open, so nothing pushes; this applies to menus that open and close.
- The report's section menu opens on hover or focus; pushing on hover moves text under the pointer, so on desktop the push is smaller (slide only, no scale) and starts only after the menu has been hovered briefly. Phones use the full 150 px and 86%.

**Notes:** The 150 px and 86% come from a phone-sized demo. On a wide desktop page, a 14% shrink makes report text small, which is why the desktop version slides only. Confirm with Dillon when building.

**Applied:** in the annual report design proposal (section menu), 2026-11-10; changed by Dillon 2026-11-10 for the portal's annual report section menu: the page does not move; everything except the menu lightens and fades (a light layer, panel color at 78%). While the collapsed main menu is in use, the rest of the app, section menu included, lightens and fades the same way. The main menu also collapses to an icon strip, with its collapse button on the menu's right edge (Dillon 2026-11-10). To apply to the portal's phone menu when the next build touches the layout.

## Part 6: Cards (Reel G)

Source: Reel G, Design Motion, "Cards are a system" (screen recording shared by Dillon, 2026-11-11; frames read with ffmpeg). Dillon: "not too many cards," and "I want every page to not have too many cards" (2026-11-11).

**Source rules (six):**
1. One card, one entity: a card stands for one thing (one person, one event). A settings page is one surface with labeled sections, not one card per section.
2. The background picks the treatment: on white, a thin border; on a tinted background, a light shadow; inside a panel, flat (no border or shadow).
3. One surface, one action: the whole card opens the thing; no row of competing buttons on each card.
4. Never nest cards: inside a card, use dividers and headings, not more cards.
5. One ratio across the grid: every image in a grid has the same shape, so rows line up.
6. Dark mode kills shadows: use a border and a slightly lighter surface instead.

**Portal rule (Dillon 2026-11-11, applies to every page):**
- Use cards sparingly: only where each card is one thing people pick from. Lists of people, records, or tasks are rows with dividers, not grids of cards.
- A page's sections are headings and dividers on the page, not boxes.
- Never a card inside a card or a notice inside a card.
- Where cards remain, the whole card is the link to its one thing, and images in them share one shape (square for profile photos).
- Decided 2026-11-12 (Dillon, Style batch 2): in a row list (CRD-09) profile photos and initials are circles, as on the Style Guide page. The large photo on a profile page keeps its rounded square.
- Exception to rule 3, decided 2026-11-12 (Dillon, Style batch 2): rows in a row list (CRD-09) get a light panel tint on mouse hover, though only the links and buttons in the row act.

**Applied:** Profiles (2026-11-11) uses rows, not cards; Profiles and Home "Your roles" share `.row-list` (0.25.0). Help guides are linked cards (CRD-03, 0.25.0). Existing pages with several cards (for example Home's role and tasks cards) are listed for review in a backlog issue, to change with Dillon's OK.

## Part 7: Design tokens and resizable split view (Reels H and I)

Source: "UI Patterns Spec: Design Tokens + Resizable Split View", a draft spec Dillon wrote from two Design Motion reels (reviewed 2026-11-11). Checked against the code on 2026-11-11. Its placeholder values (dark teal theme, Inter font, four type sizes, 24px cards) are not the brand and are not used.

**Part A, design tokens: principles adopted, values from the brand.**
- Name colors by job (background, surface, border, text, muted text, primary, link, success, warning, problem) as aliases of the brand tokens in app/tokens.css, so nothing changes visually. The brand needs roles the spec lacks: link (deep teal), the gold, pink and teal accents, and the problem bar.
- Spacing tokens are named by value (`space-16` = 16px), as in docs/design-system.md (Dillon 2026-11-11). The 4px scale (4, 8, 12, 16, 24, 32, 48) is kept; the code also uses 6, 10, 20 and 40px, which change only through reviewed tasks.
- Type keeps the approved sizes and fonts (docs/design-system.md TYP-01 to TYP-24), not the spec's four sizes. Type utility classes that apply size, line height and weight together are a good addition.
- Nested radius (inner = outer minus padding, never below 0) is a guideline where rounded shapes sit inside rounded shapes. Cards are never nested (Part 6), so it rarely applies.
- Shadows: merge the five shadow tokens toward a small and a large level, keeping borders as the main separator (Part 4, L2).
- Moving app/globals.css onto tokens happens section by section in bounded tasks, not in one sweep.
- Dark theme: wanted, chosen by each person in their settings (Dillon 2026-11-11). Not yet designed: the brand guidelines define no dark palette, so a palette is proposed for review before any build.

**Part B, resizable split view: not adopted (Dillon 2026-11-11).** The sidebar stays fixed (288px) with the approved collapse to a 72px icon strip and its collapse button. Two ideas from it are worth reusing elsewhere: a full-page overlay and cursor lock while dragging (B4, B5), and keyboard support for anything draggable (B7).
