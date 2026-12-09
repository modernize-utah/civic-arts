import assert from "node:assert/strict";
import test from "node:test";
import { procedureNames } from "../../../../packages/portal-data/src/procedures.ts";

test("profiles procedures are on the shared schema", () => {
  const registered = new Set(procedureNames());
  for (const name of ["set_profile","set_profile_photo","review_profile_photo","remove_profile_photo","profile_cards"]) assert.equal(registered.has(name), true, name);
});
