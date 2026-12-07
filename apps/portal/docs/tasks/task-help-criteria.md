# Task: Help (portal guides for each role)

Status: Approved by Dillon 2026-11-10 (Checkpoint 1). No database change (decision 6).

Everyone who uses the portal needs plain, current instructions for what they can do. A Help page inside the portal shows each person the guide for their role, and a developer guide keeps future builders (and Claude sessions) consistent. Every push offers the chance to update them.

## The guides (decision 2: one per audience)

| Guide | For | Covers |
| --- | --- | --- |
| Getting started | Everyone | Signing in with an email code, the menu (and collapsing it), Home, autosave and the "Saved" messages, sending feedback and commenting on a page, signing out |
| AO members | Contributors and AO leaders | Reporting numbers, volunteer hours, monthly check-in, annual report answers and photos, replying to staff comments, the final report |
| AO Chair or Vice Chair | Chairs and Vice Chairs | Everything for AO members, plus approving and unlocking sections, signing and submitting the annual report, submitting check-ins, onboarding checklists, budgets |
| CASWJ staff | CASWJ staff | Reading every organization, Staff review (comments, resolve, ready for board), the final reports |
| Board reviewers | Board reviewers | Board review during the window (reading, scoring, conflicts, recommendations, Next and Save and exit), averages after the window, final reports |
| Administrators | Administrators and the Executive Director | People and access, roles, View as, imports, reporting periods, venues, Report years and questions, reopening reports, Board results, feedback and funding, the meeting view, finalize and amend, releases |
| Developers | People building the portal (and Claude sessions) | How the project is set up, the three approval checkpoints, where things live, the database rules (every permission in the database, the View as guard on every table), tests, migrations, releases, brand and design rules, keeping the guides current |

Each guide follows the SOP format: a dated header (published and last reviewed, with the version), numbered steps, and the exact button, link, and field names in bold.

## Who

| Action | Administrator | Everyone else |
| --- | --- | --- |
| Open Help and read the guides for their own roles, plus Getting started | Y | Y |
| Read every guide, including Developers | Y | N |
| Change a guide | Through the project (a release), not in the portal | N |

## Acceptance criteria

1. **Help in the menu.** A "Help" item in the main menu for everyone (with an icon when the menu is collapsed) opens the Help page.
2. **Your guides first.** The Help page lists the guides for the roles and positions the person holds (from the same access rules the portal uses), Getting started always first. Administrators see every guide. While using View as, Help shows the viewed role's guides.
3. **Reading a guide.** Each guide opens on its own page in the portal's design, with a contents list that jumps to each part, the "Last reviewed" date and version at the top, and links to the portal pages it describes. Readable at 375 px and with the keyboard.
4. **Help for this page.** Each portal page has a "Help for this page" link (beside "Send feedback about this page") that opens the right part of the person's guide.
5. **One source.** The guides are text files kept with the project (docs/guide/), so the same words are in the repository and the portal. No new package: the portal shows them with its own simple formatting (headings, lists, bold, links).
6. **Kept current (decision 3).** Guides are not updated automatically with each push. At every Checkpoint 3 (push), Dillon is offered the chance to update the guides, with a short list of what changed in the release that the guides describe; he decides whether to update them then. Each guide shows the date and portal version it was last revised for. A test fails if a page in the menu has no section in at least one guide.
7. **Never invent.** Guides describe only what the portal does today and the approved rules; anything not decided is marked "Not decided yet" or left out.
8. **Checks.** Desktop and 375 px, keyboard only; an administrator, and a sample AO member and board reviewer through View as, each see the right guides.

## Out of scope

Searching the guides; editing guides inside the portal; videos; emailing guides.

## Open decisions (proposed answer for each)

1. Where the guide lives. Proposed: in the repository now, a Help page later. Changed by Dillon 2026-11-10: a Help page in the portal now (this task).
2. Organization. Proposed: one guide per audience. Answered by Dillon 2026-11-10: as proposed.
3. Keeping it current. Proposed: every task that changes a screen or permission updates the guide. Changed by Dillon 2026-11-10: reviewed once per release; then changed again by Dillon 2026-11-10: not updated each push, but every push (Checkpoint 3) offers the opportunity to update them, with what changed listed.
4. Who sees the Developers guide in the portal. Proposed: administrators only (everyone with the repository can read it there). Answered by Dillon 2026-11-10: as proposed.
5. Screenshots. Proposed: none at first (they go out of date fastest). Changed by Dillon 2026-11-10: include screenshots of key screens (dev sample data only), refreshed each release.
6. Migration. Proposed: none. Which guides a person sees comes from the access the portal already reports (my_access).

## Results (2026-11-10; on a pull request, not merged)

- Built: Help in the main menu for everyone; the Help page lists Getting started and the guides for the person's roles (administrators see all seven, Developers only to them; during View as, the viewed role's guides); each guide on its own page with its date block, contents list, steps, and screenshots; "Help for this page" at the bottom of the menu jumps to the right section of the person's most specific guide. Guides are docs/guide/*.md, read by the portal with a small built-in formatter (no new package); screenshots in public/guide-images/ (dev sample data).
- Also fixed while taking screenshots: answer boxes now use the portal font and form style (they showed the browser default), and the Board results score table's row labels are left-aligned.
- Tests: tests/app/help.test.ts (every menu page has a guide section, each guide has the SOP date block and its screenshots exist, who sees which guide, Help for this page, the formatter). 254 database and 102 app tests, typecheck, and build pass.
- Browser check as administrator: Help for this page from Board review opened the Administrators guide at the board review section.
- Not checked yet: 375 px and keyboard-only on the Help pages; other roles' guide lists through View as.
