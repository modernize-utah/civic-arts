// Season calendar (catalog.ts): administrators manage every event; a member with calendar.propose adds and edits
// their own AO's events, and only administrators confirm them.
import assert from "node:assert/strict";
import { test } from "node:test";
import { call, describeAccess, notAllowed } from "./support/access.mjs";

const day = `${new Date().getFullYear()}-06-01`;
const event = (organization, name) => ({ p_org: organization.id, p_name: name, p_start: day, p_end: day });

const access = describeAccess("season calendar", {
  names: ["add_season_event", "update_season_event", "set_season_event_status", "remove_season_event", "record_season_sync"],
  allowed: {
    as: "enterer",
    call: "add_season_event",
    args: (w) => event(w.home, "Summer recital"),
    check: async (id, w) => {
      const row = await w.f.db.orm.portal.SeasonEvent.where((r) => r.id.eq(id)).first();
      assert.equal(row.organizationId, w.home.id);
    },
  },
  refused: { as: "submitter", call: "add_season_event", args: (w) => event(w.home, "Not proposable") },
});

test("season calendar: a proposer may edit but not confirm; other tenants cannot touch the event", async () => {
  const w = access.world();
  const id = w.result;
  await call(w.enterer.id, "update_season_event", { p_event: id, p_name: "Summer recital (matinee)", p_start: day, p_end: day });
  await assert.rejects(call(w.enterer.id, "set_season_event_status", { p_event: id, p_status: "confirmed" }), notAllowed);
  const notFound = (error) => error.message === "not_found";
  await assert.rejects(call(w.outsider.id, "remove_season_event", { p_event: id, p_reason: "spam" }), notFound);
  await assert.rejects(call(w.outsider.id, "set_season_event_status", { p_event: id, p_status: "cancelled" }), notFound);
  await call(w.admin.id, "set_season_event_status", { p_event: id, p_status: "confirmed" });
  const row = await w.f.db.orm.portal.SeasonEvent.where((r) => r.id.eq(id)).first();
  assert.deepEqual([row.name, row.status, row.removedAt], ["Summer recital (matinee)", "confirmed", null]);
});

test("season calendar: a proposer cannot add events for another organization", async () => {
  const w = access.world();
  await assert.rejects(call(w.enterer.id, "add_season_event", event(w.other, "Someone else's show")), notAllowed);
});
