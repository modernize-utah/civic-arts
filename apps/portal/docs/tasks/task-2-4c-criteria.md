# Task 2.4c: Venue setups (several seating layouts per venue)

Status: Approved by Dillon 2026-11-11, criteria and decisions 1 to 7 as proposed. Built on branch claude/handoff-element-label (migration 20261112000006_venue_setups.sql, applied to caswj-portal-dev 2026-11-11 with Dillon's OK; not on production); version 0.19.0. Browser-checked on dev; results below. An addition to Task 2.4 (venues, events, and rehearsals), within approved Phase 2 scope.

Source: feedback FB-a0390574 (page comment, Fix, on /venues, 2026-11-11): "some venues have variable seating charts, I need that level of flexibility." Dillon chose "needed sooner" over waiting for Phase 7.

## How it works today

- A venue has one optional **Usual capacity** (administrators only; the venues table).
- When an event is added with a venue, its capacity is filled once from the venue's Usual capacity (database function add_program_item). The capacity is stored as one of the event's reported numbers ("Venue capacity for the event"), with the usual autosave and history, and can be changed on that event. Changing the venue later does not refill it. "Capacity utilization" (attendance per event divided by the event's capacity) uses the event's number. Rehearsals get no capacity.
- Seat maps (sections, rows, seat IDs, accessible and blocked seats, price tiers) are Phase 7 task 7.1, which is not approved.

## Proposed approach

Each venue can list its setups: named seating layouts, each with its own capacity, such as "Concert rows", "Banquet tables", or "Thrust stage". On an event, the person picks the venue and then a setup, and the capacity fills from that setup. They can still change it for that one event. Seat maps stay in Phase 7, where 7.1 can later add a map to each setup.

## Acceptance criteria

1. On **Venues**, administrators can add setups to a venue: a name (required, unique within that venue, up to 80 characters), a capacity (required, a whole number, 0 or more), and notes (optional, up to 500 characters, e.g. "Stage extension removes row A").
2. Administrators can edit a setup and retire it. Setups are never deleted, like venues. A retired setup stays on past events but cannot be picked for new ones.
3. A venue can mark one setup as its usual one. The venue list shows each venue's setups with their capacities.
4. When adding an event, after picking a venue that has setups, a **Setup** choice appears. The event's capacity is filled from the chosen setup instead of the venue's Usual capacity. The capacity can still be changed on that event, as today. The chosen setup is shown on the event.
5. Picking a venue with no setups works exactly as today (Usual capacity).
6. Changing a setup's capacity later does not change events that already have a capacity. Each event keeps the number it was given.
7. Every add, edit, and retire is kept in the change history, with who and when. Autosave, conflict, and history rules on events stay as in Task 2.3 and 2.4.
8. Only administrators add, edit, or retire setups, enforced in the database. Everyone signed in can see them (as with venues). The setup chosen on an event follows the event's existing permissions.
9. Nothing changes for rehearsals, reports, the annual report's venue question, or Capacity utilization, apart from where the event's capacity number comes from.

## Automated tests

- Database: an administrator adds, edits, and retires a setup; a duplicate name in the same venue is refused (the same name at another venue is allowed); a negative capacity is refused; non-administrators (AO leader, contributor, CASWJ staff, board) are refused; a retired setup cannot be chosen on a new event but stays on an old one; a setup from another venue cannot be chosen; changing a setup's capacity leaves existing events unchanged; change history rows are written; View-as guard trigger on the new table.
- App: setup form checks (name, capacity, notes length); the event capacity fills from the chosen setup.
- Existing venue, event, and reporting tests still pass. Typecheck and build pass.

## Browser checks (localhost against dev, as administrator)

- Add two setups to a sample venue, mark one usual, edit one, retire one.
- On a sample event: pick that venue, pick a setup, see the capacity fill, change it by hand, and check Capacity utilization.
- A venue with no setups behaves as before. Phone width.

## Build plan

- One migration: a venue_setups table (row-level security, audit and View-as triggers), a setup reference on program_items (events only), and an update to add_program_item so the capacity comes from the setup when one is chosen. No data is copied or changed (decision 3).
- Venues page and the event form. Docs: data dictionary, permissions matrix, decision log, Help guide offer at ship.
- Version 0.19.0. Production needs the migration at ship time, with its own dry run.

## Open decisions (proposed answer for each)

1. What "variable seating charts" needs now. Proposed: a capacity per named setup, as above. Real seat maps (rows and seat numbers) stay in Phase 7 task 7.1, which will build on these setups. **Please confirm or correct; the rest depends on it.**
2. Who manages setups. Proposed: administrators only, the same as venues. An AO leader can still change the capacity on their own event.
3. The current Usual capacity on each venue. Proposed: keep it as it is. A venue's setups are optional, and nothing is copied into setups automatically. An administrator adds setups where a venue needs them.
4. Must an event pick a setup when its venue has some? Proposed: no, it is optional. Without a setup, the capacity fills from the venue's Usual capacity, as today.
5. Setups on rehearsals. Proposed: no. Rehearsals have no capacity today.
6. Does Dillon have the setups for each venue (names and capacities) to enter on production, or will administrators add them as needed? Proposed: as needed; no starting list is required to build this.
7. Changing the setup on an event that already exists. Proposed: allowed, and it refills the capacity from the new setup, recorded in the event's history like any other change. The person can then adjust it. (Today, changing the venue does not refill the capacity; that stays as it is.)

## Build notes (2026-11-11)

- Migration 20261112000006_venue_setups.sql: venue_setups (row-level security, audit, View-as guard); program_items.setup_id with a two-column foreign key (setup_id, venue_id) so a setup always belongs to the event's venue; add_program_item and update_program_item recreated with p_setup (default none), so existing callers are unchanged; capacity refills through app.put_item_value (history, row version, count rules).
- Screens: Venues lists each venue's setups (add, edit, mark usual, retire, restore). Add event shows a Setup choice once a venue with setups is picked. The event page shows the setup, and choosing a different one refills the capacity and reloads the page so the counts show the new number with its current version. History lines name the setup.
- Tests: 281 database (8 new, tests/db/venue-setups.test.mjs) and 113 app (3 new, tests/app/venue-setups.test.ts) pass; typecheck and build pass.
- Styles for the setups area are proposed, for Dillon's review.

## Results (2026-11-11)

- Dev: dry run showed only 20261112000006_venue_setups.sql (no seeds, no roles); applied. Read-only check: 32 of 32 migrations match; venue_setups has row-level security, its three policies, and the audit, touch, and View-as triggers; program_items has both setup constraints; one version each of add_program_item (9 arguments) and update_program_item (11).
- Browser, as administrator on localhost:3004 against dev:
  - Venues, on the sample venue Sample Hall A (usual capacity 300): added "Sample concert rows" (220, usual) and "Sample banquet tables" (140). The venue row lists "Setups: Sample concert rows 220 (usual)"; setups are listed usual first. "sample CONCERT rows" refused with "This venue already has a setup with that name."
  - Add event (WJS, 2026): picking Sample Hall A showed the Setup choice (None, then the two setups, usual first). Added "Sample setup check" with banquet tables: capacity 140 (not the venue's 300); history line names the setup.
  - Event page: changing to concert rows saved, reloaded the page, and refilled the capacity to 220; history shows both. Then typing 205 in the capacity saved with no conflict (value history 140, 220, 205).
  - Phone width (375 px): event page and Venues, no sideways scroll.
  - Afterwards the sample event was removed with a reason ("Sample event from the Task 2.4c browser check on dev."). The two sample setups stay on Sample Hall A for Dillon to look at.
- Noted, not changed: after a refused setup (e.g. a duplicate name) the message shows at the top and the typed values are not kept, the same as the existing venue forms.
- Not checked in the browser: a non-administrator's view (covered by database tests: they read setups and cannot change them).
