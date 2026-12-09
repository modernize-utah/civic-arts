import assert from "node:assert/strict";
import test from "node:test";
import { procedureNames } from "../../../../packages/portal-data/src/procedures.ts";

test("season-calendar procedures are on the shared schema", () => {
  const registered = new Set(procedureNames());
  for (const name of ["add_season_event","update_season_event","record_season_sync"]) assert.equal(registered.has(name), true, name);
});
