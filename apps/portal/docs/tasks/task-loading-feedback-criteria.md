# Task: Busy spinner after clicks and skeletons on reload (Step 9)

Status: Shipped as 0.29.0 on 2026-11-16, checks open (After shipping list). Was: Approved, not built. Criteria approved by Dillon at Checkpoint 1 on 2026-11-16 (as written). Step 9, issue #48.

Source: Dillon 2026-11-16 (issue #48 and its comment): show the LDG-01 busy spinner on anything that loads after a click, especially the Reporting drop-downs (organization, period) and loading a report; and when a page reloads, or right after the refresh button is clicked, show the gray LDG-04 skeleton boxes for each zone of the page, as People and Person got in 0.25.0, so people can see the click registered. Style rules: docs/design-system.md (LDG-01, LDG-04), docs/loading-feedback.md (F1, F6), docs/tasks/task-style-batch-2-criteria.md (criteria 5.1 to 5.8, where skeletons were built). The code was read on main at 3f78d4a.

## How it works today

- LDG-01 (components/SubmitButton.tsx): a spinner and a busy label ("Saving…") while a form is sent to the server. It uses React's `useFormStatus`, which only works for forms that run a server action. The spinner turns every 0.8s; with reduced motion it shows as a still ring (app/globals.css, `.btn .spinner`).
- The "choose" and "filter" forms are plain browser forms (`<form className="filters">`, method GET). Clicking Open, Show, Filter or Search reloads the whole page with new search terms. The button shows nothing while that happens; only the browser tab's own indicator moves. There are 19 such buttons (list below).
- LDG-04 (`.skeleton` in app/globals.css): built only for People and Person (app/(portal)/people/loading.tsx and people/[id]/loading.tsx). Next.js shows a `loading.tsx` while the server prepares the page, both on a menu click and on a browser reload (the page streams the skeleton first). The heading is real text; the shapes are hidden from screen readers; one "Loading people" line is read out. No minimum time. With reduced motion the shapes do not move.
- Every other signed-in page (about 45) shows nothing while it loads: on a menu click the old page stays until the new one arrives; on a reload the screen stays blank or frozen.
- On Reporting, the drop-downs load nothing by themselves; the Open (or Next) button does. After Open, the four report zones (numbers, events and rehearsals, enrollment, totals) all wait for the slowest one.

### The 19 buttons with no spinner today

Reporting (Open or Next), Reporting events filter (ItemsSection), Annual report (Open), Report years (Open), Board review (Show), Board results (Open), Staff review (Show), Budgets, Check-ins (Open or Next), Volunteer hours, Annual summary, Contacts (Search), Imports, Metrics, Onboarding, People (filter), People "Bulk assign selected", Bulk assign "Preview", Reporting periods, Profiles, Feedback. Also "Save and exit" on Board review (a server action next to a SubmitButton, but a plain button).

## Scope

Show that a click registered, everywhere a signed-in page loads after a click or a reload. Interface only: no database change, no new data, no permission change, no new package. Existing styles only (LDG-01, LDG-04); no new style.

## Decisions (asked in the question window, 2026-11-16)

Answered by Dillon 2026-11-16:

1. Refresh means the browser's reload button (or F5), plus clicking a menu link. No in-page Refresh button is added. (Not chosen: a new Refresh button on data pages.)
2. Pages: skeletons with shapes made for about 15 main data pages, and one general skeleton for every other signed-in page. People and Person keep theirs. (Not chosen: own shapes for all about 45 pages; a named list only.)
3. Reporting drop-downs: keep the Open button; it shows the LDG-01 spinner and "Opening…". Changing a drop-down never loads or jumps the page. (Not chosen: load as soon as a drop-down changes.)
4. Reporting report zone: after Open, gray LDG-04 boxes show for each report zone while it loads; the drop-downs stay on screen. (Not chosen: keep the old report until the new one arrives.)

Not asked, because the project already decides it: reduced motion. The spinner shows as a still ring and the skeletons as still mist shapes, as LDG-01 and LDG-04 already do (Style batch 2, criterion 5.2; design fixes 2).

## Acceptance criteria

### 1. LDG-01 on every Open, Show, Filter and Search button

1.1 Each of the 19 buttons listed above, and Board review's "Save and exit", shows the LDG-01 spinner and a busy label from the moment it is clicked until the next page arrives: "Opening…" for Open, Next and Show; "Filtering…" for Filter; "Searching…" for Search; "Saving…" for Save and exit; "Loading preview…" for Preview; "Opening…" for Bulk assign selected. The builder lists each button's final label in the checkpoint report (Claude's call).
1.2 It looks and behaves exactly like LDG-01 today: keeps its color, spinner before the label, cannot be pressed twice, `aria-busy="true"`, still ring with reduced motion.
1.3 The search terms in the address bar stay the same as today, so links, bookmarks and the browser Back button keep working. Pressing Enter in a field does the same as clicking the button.
1.4 Builder's note (Claude's call): the likely way is Next.js's own `Form` (from `next/form`, part of Next.js 16, already installed), which turns these GET forms into in-app navigations, together with the existing SubmitButton. The builder confirms on dev that `useFormStatus` reports pending with it; if it does not, a small shared client button that sets busy on click and clears on arrival is used instead. No new package either way.
1.5 Buttons that already use SubmitButton are not changed.

### 2. LDG-04 skeletons on the main data pages

2.1 These pages get a `loading.tsx` whose shapes match their own layout (F1): Reporting, Event or rehearsal (reporting/items/[id]), Annual summary, Annual report, Board review, Board results, Staff review, Budgets, Check-ins, Volunteer hours, Contacts, Imports, Metrics, Board meetings, Feedback. People and Person keep theirs unchanged.
2.2 Each one follows the People pattern: breadcrumb and heading are real text (so the heading does not move when the page arrives, within 1px); filters, tables, cards and charts are gray `.skeleton` shapes the size of what is coming; every shape is hidden from screen readers; one hidden status line is read out ("Loading reporting", "Loading budgets", and so on); `aria-busy="true"` on the page area.
2.3 Pages whose heading depends on the data (Event or rehearsal, a board meeting) show a skeleton heading bar instead of real text. Claude's call.
2.4 They show on a browser reload and on a menu or in-page link click, only while the server is preparing the page. No minimum time and no added delay; a fast page may never show one (Style batch 2, criterion 5.7).

### 3. One general skeleton for every other signed-in page

3.1 One general skeleton (components/Skeletons.tsx, `GeneralPageSkeleton`) covers every signed-in page that has no own shapes: a skeleton heading bar, a line of text and two blocks (`.skeleton-heading`, `.skeleton-text`, `.skeleton-block`), with the hidden status line "Loading page". Decided 2026-11-16 (Dillon, during the build): each of those pages gets its own small loading.tsx that uses it (Home moves into a `(home)` folder group, address unchanged), and parent pages with child pages (Reporting, Annual report, Board review, Board meetings, Imports, Metrics, People) sit in folder groups, because a loading.tsx above a page shows instead of that page's own skeleton on a browser reload (tested on dev and a production build).
3.2 The menu, the top bar and the gradient band stay on screen; only the page area shows the skeleton (as 5.5 in Style batch 2).
3.3 Public pages (sign-in, privacy, terms, access ended) and the fishbone tool get no skeleton.

### 4. Reporting: skeletons for each report zone

4.1 After Open is clicked (and on a reload of a report), the heading, hint and the organization and period drop-downs stay on screen and usable, and each of the four zones below (numbers, events and rehearsals, enrollment, totals) shows its own gray skeleton until that zone is ready (decision 4).
4.2 Each zone appears as soon as its own data is ready; a slow zone no longer holds the others back. Builder's note: the likely way is a Suspense boundary around each zone, keyed by organization and period so the skeleton shows again when the choice changes.
4.3 Changing a drop-down does nothing until Open is clicked (decision 3).
4.4 Autosave, Submit and the reopen form behave exactly as today. A number being typed is never lost because a zone reloads: the numbers zone only reloads when Open is clicked or the page is reloaded, as today.

### 5. What stays the same

5.1 No change to data, server lookups, permissions, colors, the `.skeleton` or `.spinner` styles, or the timing of any page.
5.2 In-place refreshes after a CSV import, a photo change or a comment (`router.refresh()`) keep the current page on screen, as F1 says for background refreshes. Not part of this task.
5.3 Problem messages ("could not be loaded. Reload the page") are unchanged.

### 6. Docs

6.1 docs/design-system.md: LDG-01 row adds "also on Open, Show, Filter and Search buttons (Step 9)"; LDG-04 row lists the pages and the general skeleton, with the version.
6.2 docs/loading-feedback.md: F1 status row updated.
6.3 docs/decision-log.md: the four decisions above, dated 2026-11-16.

## Out of scope

- An in-page Refresh button (decision 1).
- Loading a report as soon as a drop-down changes (decision 3).
- Making any page faster. Skeletons show a wait; they do not shorten it (issue #1 F2 to F5 stay open).
- New styles. If the build finds a need for one (for example a small busy line), it is proposed as Proposed, not used.

## What could go wrong

- A skeleton flashes on fast pages and looks like flicker. Guarded by no minimum time and no delay; Next.js shows nothing when the page is ready at once. The builder checks Home and Help on normal speed.
- The general skeleton does not match a page's layout (it cannot know it). Accepted by decision 2; pages where it looks wrong can get their own later.
- Switching the GET forms to in-app navigation changes how the address bar, Back button or Enter key behave. Guarded by 1.3 and checked on each page.
- `useFormStatus` does not report pending for a GET navigation form. Guarded by the fallback in 1.4.
- The Reporting skeleton replaces a zone while someone is typing. Guarded by 4.4: the numbers zone only reloads on Open or a reload.
- A screen reader hears "Loading" twice or not at all. Guarded by one hidden status line per skeleton and shapes hidden (2.2).
- With reduced motion something still moves. Guarded by the existing rules; checked with reduced motion emulated.

## How it will be checked, and as which roles

- Playwright scripted checks on dev, with Chrome's "Slow 4G" throttle:
  - Each of the 20 buttons in 1.1 shows the spinner, the busy label and `aria-busy="true"` after the click, and the address bar ends with the same search terms as before the change.
  - Each of the 15 pages in 2.1, one page on the general skeleton (for example Releases) and People show skeletons on reload and on a menu click; shapes are hidden from the accessibility tree; one status line is read; heading position within 1px for pages with a real-text heading.
  - Reporting: after Open, the drop-downs stay and the four zones each show a skeleton, then fill in; autosave still saves a typed number.
  - Reduced motion emulated: spinner and skeletons do not move.
- Roles: administrator (sees every page); a reporter for one organization (Reporting, Check-ins, Annual report) and a board member (Board review). Where a role check would need a sign-in code, it is checked in the database as a sample person instead, and the report says so.
- Dillon's browser check on dev after the push, as administrator: Reporting (choose WJS and a period, Open) and two other pages on "Slow 4G", and one reload on his phone. The build session gives him the steps.

## After shipping

- [x] Release row on the Releases page (version, what changed): added on dev 2026-11-16 (Dillon: dev only, as before; production has no rows, gap 0.25.0 to 0.28.1 in #49).
- [x] Help guides: offered 2026-11-16; Dillon: not now (noted in docs/session-handoff.md).
- [x] Progress page (https://claude.ai/artifact/1SHWUmZARJKgRz29Ar2KxL) republished from docs/progress.md (version 21, 2026-11-16).
- [x] Style Guide page (https://claude.ai/artifact/B2xsv5F7bkUVCdkUymi8C9): LDG-01 and LDG-04 notes updated with where they are used (version 28, 2026-11-16).
- [x] Dillon's look on dev on Slow 4G (Reporting: WJS, a period, Open; two other pages; one reload on his phone), 2026-11-16: looks right.
