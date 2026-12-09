import assert from "node:assert/strict";
import test from "node:test";
import { procedureNames } from "../../../../packages/portal-data/src/procedures.ts";

test("person-preferences procedures are on the shared schema", () => {
  const registered = new Set(procedureNames());
  for (const name of ["set_my_theme","profile_cards"]) assert.equal(registered.has(name), true, name);
});
