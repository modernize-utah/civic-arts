# Step 15: Finance in the sidebar

Status: Approved by Dillon at Checkpoint 1 on 2026-11-18, as written (including Claude's calls in Decisions 2). Database change: yes (Part B), so Checkpoint 2 applies. New package: none. Version: 0.35.0.

## Scope decided by Dillon (2026-11-18, question window)

- Asked for (Step 13 hand check, 2026-11-18): "I want the menu on the portal to show budgets and finance forms or something like that." "Finance forms are for use throughout the year, like uploading receipts for various things, like reimbursements and payments, debit card transactions for categorizing, invoices, income, etc."
- Menu: a **Finance group** with Budgets and a new **Finance forms** page under it. The group uses the new **NAV-08 menu group** style, option **C, Folding group**, as shown on the Style Guide page (version 39). The group **always starts closed**.
- Who sees Finance forms: **every AO member, CASWJ staff and administrators**.
- Page style: the Step 13 chips and frame (one form at a time, a 900px frame, and "Open in a new tab"), **with an icon on each chip**, like the old Wix Leadership Portal's finance icons. Chip style: the new **BTN-11 with icon**, option **2, Icon in a teal circle** (Style Guide page version 39).
- Icons: **administrators pick each form's icon** from a short list.
- The annual report: **"We don't need finance forms in the annual report at all."** They come out of Financial compliance.
- The administrators' links list **moves from Report years to the Finance forms page**.

## What exists today (read 2026-11-18, main 9f2402f, 0.34.1)

- The menu (`lib/nav.ts`, `components/Sidebar.tsx`) is one flat list with no groups. Budgets (`/budgets`, icon HandCoins, ICN-01) sits after Reporting and is shown to people who can see finance figures (`sees_finance`: administrators, `finance.read`, and finance positions such as Treasurer).
- Finance forms (Step 13, 0.33.0): `public.finance_form_links` (name, address, position, active, history). Only administrators read the table directly. AO leaders, the current Chair or Vice Chair and administrators get the active forms through `public.report_finance_forms(p_org)`, shown by `components/FinanceForms.tsx` in Financial compliance. Administrators keep the list on `/annual/years#finance-forms` ("The Google Forms shown one at a time in each report's Financial compliance section…").
- Production has five links: Expense Card Tracking 10, Check Request 20, Reimbursement Form 30, General Operating Expense Tracking 40, Income Form 50.
- On an iPhone in Safari, a form in the frame asks for Google sign-in; "Open in a new tab" works around it (Step 13 hand check, passed).

## Part A: the menu (NAV-08 folding group, Proposed)

1. A **Finance** item (icon Landmark, ICN-01) after Reporting, holding **Budgets** and **Finance forms** (icon Receipt). Volunteer hours and the rest of the list keep their order.
2. Open menu: Finance is a button with a chevron (`aria-expanded`, `aria-controls`). Pressing it shows or hides Budgets and Finance forms, indented below it. The chevron turns with the approved motion tokens; with reduced motion it switches without movement.
3. The group **always starts closed** on every page load, including on the Budgets and Finance forms pages. On those two pages Finance is marked as the current section (NAV-02 current style) so people can see where they are while the group is closed, and the page link inside it is marked current when opened.
4. Collapsed strip (NAV-03): one Finance icon. Pressing it opens a small navy list beside it with the two links (as in option C). Escape, pressing the icon again, or clicking elsewhere closes it, and focus returns to the icon. Its name shows on hover or focus like the other icons.
5. Phone menu (NAV-04): the same as the open menu.
6. Who sees what: Finance shows if the person sees either page. Budgets keeps its current rule (`sees_finance`). Finance forms follows Part C.1. If only one of the two is allowed, the group still shows with that one link inside. Claude's call; a lone link instead is the smaller option.
7. 44px targets, visible focus, and screen readers hear "Finance, collapsed" or "expanded".
8. The group is written in the menu list (`lib/nav.ts`) as a group with its links, not as Finance-only code, because Dillon plans to fold other similar menu items the same way later (2026-11-18). Which groups those are is a later step: Claude recommends, and Dillon decides (Parked in docs/now.md). Only Finance is grouped in this step.

## Part B: storage (database change, Checkpoint 2)

1. `public.finance_form_links` gets an `icon` column: one of a fixed list of keys, checked in the database, defaulting to `receipt`. The list (Lucide icons): `credit-card` (card), `file-check` (check request), `arrow-left-right` (reimbursement), `banknote` (cash or expense), `trending-up` (income), `receipt` (receipt), `file-text` (invoice), `hand-coins` (payment). It is in the change history like the other fields.
2. A new function `public.my_finance_forms()` returns the active forms (name, address, icon, position) to administrators, CASWJ staff (people who read every organization), anyone with a current membership or position in an active AO, and finance positions such as Treasurer in any active organization (`public.sees_finance_forms()`, through `app.my_memberships()` and `app.my_positions()`). Decided 2026-11-18 (Dillon, question window, at the build): a board reviewer with no AO role and not CASWJ staff sees no forms; a CASWJ membership alone does not count. Everyone else gets nothing. View as sees what the viewed person would see.
3. `public.save_finance_form` takes the icon and refuses keys that are not on the list.
4. `public.report_finance_forms(p_org)` is dropped, because the report no longer shows forms. Step 13's Chair or Vice Chair rule ends with it.
5. No seed data. The migration sets the five production forms' icons by name only if those rows exist: card, check request, reimbursement, banknote and trending up. Claude's call: otherwise Dillon picks them on the screen after shipping.
6. Applied to dev only at Checkpoint 2, after the dry run shows only this step's migration.

## Part C: the Finance forms page

1. Address `/finance-forms`. It shows for administrators, CASWJ staff and members of any active AO. Anyone else gets "not found", checked on the server through `my_finance_forms()`. The Budgets page and its address do not change.
2. Breadcrumb "Finance forms", heading "Finance forms", and a short line: "Use these forms all year for receipts, reimbursements and payments, card transactions, invoices and income." Then the Step 13 privacy line: "These forms are Google Forms. What you send goes to CASWJ's Google account, not the portal, and Google's privacy policy applies."
3. One chip per active form, in position order, in the new BTN-11 with icon style (option 2): the form's icon in a light-teal circle before its name, white in navy when pressed. One form is open at a time; pressing it again closes it.
4. The picked form shows below: "Open [name] in a new tab" (LNK-01), then the 900px frame with its title set for screen readers, as in Step 13. The new-tab link is always shown, because Safari on an iPhone asks for Google sign-in inside the frame.
5. No forms yet: "No finance forms yet." For administrators, add: "Add one below."
6. Administrators (Part D) see their list below the forms on the same page.
7. A loading skeleton, following docs/loading-feedback.md.

## Part D: the administrators' list moves

1. The Finance forms list (add, rename, change address, change icon, reorder, turn off, with history) moves from `/annual/years` to the bottom of `/finance-forms`, shown to administrators only and enforced by `save_finance_form` as today.
2. Each row and the add form gain an **Icon** dropdown (FLD-13) with the eight icons, each shown with its name.
3. The help line becomes: "The Google Forms on this page, shown one at a time to every AO member, CASWJ staff and administrators. Addresses must start with https://docs.google.com/forms/. Turning a form off hides it; every change is kept in history."
4. `/annual/years#finance-forms` goes away. A link from Report years is not needed, because the page is in the menu. Claude's call.

## Part E: the annual report

1. Financial compliance no longer shows finance forms: the `FinanceForms` call and the `report_finance_forms` request come out of the report page. Nothing else in the section changes. The PDF never showed them.
2. `components/FinanceForms.tsx` is reused by the new page (with icons), not copied.

## Decisions

1. Everything under "Scope decided by Dillon" was answered in the question window on 2026-11-18.
2. Claude's calls (Dillon can change them here): the address `/finance-forms`; the Landmark and Receipt menu icons; the eight icon keys and their names; the lead line in C.2; the group shows even when only one link is allowed (A.6); the five production icons set by name in the migration (B.5); no link left on Report years (D.4); Finance marked as current while the group is closed on a finance page (A.3).
3. Smaller option, per docs/simplicity-principles.md: a plain "Finance forms" link under Budgets with the existing NAV-02 style would meet the need with no new menu code. Dillon chose the folding group (option C) after seeing all three on the Style Guide page.
4. Data rules: the forms send to CASWJ's Google account. The portal stores only form names, addresses and icons, and no form answers.

## What could go wrong

- A folding group that always starts closed hides Budgets behind one more click for treasurers who use it often. Upkeep: if Dillon finds it slow, "Remembered, opens on page" was the other option and is a small change.
- The collapsed-strip list is a new floating piece. Focus, Escape and clicking elsewhere must all close it, and it must not slip under the page or past the window edge. Keyboard and screen reader checks cover it.
- Widening who can read the form list (from report leaders to every member) must not widen anything else. Only `my_finance_forms()` gives names, addresses and icons; the table itself stays administrator-only.
- Dropping `report_finance_forms` while an old page is still deployed: the production migration and the code ship together at Checkpoint 3, migration first. A report page loaded before the push could show a failed forms request until reloaded; the report itself is unaffected.
- A Google Form that only accepts wjarts.org accounts still shows Google sign-in in the frame on Safari or with strict cookie blocking. The new-tab link is the way around it, as in Step 13.
- Someone with no AO or CASWJ role (for example, a person whose only membership ended) loses the page. That is the intended rule; the check covers it.

## How it will be checked, and as which roles

- Scripted Playwright checks on dev as an administrator: the Finance group starts closed on every page, opens and closes with the mouse and keyboard, shows current on both pages, and works in the collapsed strip (open, Escape, click elsewhere, focus back) and the phone menu; the Finance forms page chips with icons, one open at a time, the frame and new-tab link; the administrators' list with the icon dropdown, add, change, reorder and turn off, with history; Report years no longer has the list; Financial compliance no longer shows forms; reduced motion.
- In the database, as sample people (sign-in codes are not entered): an AO contributor and an AO leader (forms yes, Budgets only with finance access), CASWJ staff (forms yes), a Treasurer (Budgets and forms), a Board reviewer with no AO or CASWJ membership (no forms), a person with no role and a person whose membership has ended (nothing), and an administrator. `save_finance_form` refused for everyone but administrators, and refused for an unknown icon. The table stays unreadable for non-administrators.
- Dillon's hand check on the dev site: the Finance group open and collapsed, and one form on the Finance forms page on an iPhone in Safari.
- Before ship: /code-review on the diff, the supabase-postgres-best-practices skill for the migration, and the security advisor on dev.

## After shipping

- Release row on dev (production per #49).
- Help guides: offer updates to the AO members guide (finance forms move from the report to the Finance forms page, the Finance group), the AO Chairs guide (finance forms no longer in the report), the Administrators guide (the list moves, the icons), and Getting started (the Finance group). Note in session-handoff if declined.
- Style Guide page: NAV-08 (option C) and BTN-11 with icon (option 2) marked as built in 0.35.0, still Proposed until Dillon approves them at his look; options A, B, 1 and 3 removed.
- docs/design-system.md: NAV-08 and the BTN-11 icon variant rows.
- docs/data-dictionary.md and docs/permissions-matrix.md: the icon column, `my_finance_forms()`, `report_finance_forms` removed, and who sees Finance forms.
- Progress page republished from docs/progress.md.
