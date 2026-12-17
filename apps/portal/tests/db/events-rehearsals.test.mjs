// Events, rehearsals and productions (catalog.ts): report enterers manage their own organization's program items,
// and an item's id alone never reaches another organization's items.
import assert from "node:assert/strict";
import { test } from "node:test";
import { call, describeAccess, notAllowed } from "./support/access.mjs";

const today = new Date().toISOString().slice(0, 10);
const item = (organization, name) => ({ p_org: organization.id, p_kind: "event", p_name: name, p_date: today });

const access = describeAccess("program items", {
  names: ["add_program_item", "update_program_item", "set_program_item_cancelled", "remove_program_item", "add_production", "rename_production", "remove_production"],
  allowed: {
    as: "enterer",
    call: "add_program_item",
    args: (w) => item(w.home, "Spring concert"),
    check: async (id, w) => {
      const row = await w.f.db.orm.portal.ProgramItem.where((r) => r.id.eq(id)).first();
      assert.equal(row.organizationId, w.home.id);
    },
  },
  refused: { as: "submitter", call: "add_program_item", args: (w) => item(w.home, "Not allowed") },
});

test("program items: an enterer cannot change another organization's item by its id", async () => {
  const w = access.world();
  const theirs = await call(w.admin.id, "add_program_item", item(w.other, "Their concert"));
  await assert.rejects(call(w.enterer.id, "remove_program_item", { p_item: theirs, p_reason: "mine now" }), notAllowed);
  await assert.rejects(call(w.enterer.id, "set_program_item_cancelled", { p_item: theirs }), notAllowed);
  await call(w.enterer.id, "update_program_item", { ...item(w.home, "Renamed"), p_item: theirs });
  const row = await w.f.db.orm.portal.ProgramItem.where((r) => r.id.eq(theirs)).first();
  assert.deepEqual([row.name, row.removedAt, row.cancelledAt], ["Their concert", null, null]);
});

test("program items: productions are renamed by the id the portal sends, and only by their organization", async () => {
  const w = access.world();
  const production = await call(w.enterer.id, "add_production", { p_org: w.home.id, p_name: "Nutcracker" });
  await call(w.enterer.id, "rename_production", { p_id: production, p_name: "The Nutcracker" });
  await assert.rejects(call(w.outsider.id, "rename_production", { p_id: production, p_name: "Taken" }), notAllowed);
  const row = await w.f.db.orm.portal.Production.where((r) => r.id.eq(production)).first();
  assert.equal(row.name, "The Nutcracker");
});
