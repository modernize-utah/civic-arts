import assert from "node:assert/strict";
import test from "node:test";
import { procedureNames } from "../../../../packages/portal-data/src/procedures.ts";

test("contact-import procedures are on the shared schema", () => {
  const registered = new Set(procedureNames());
  for (const name of ["preview_contact_import","commit_contact_import","cancel_contact_import","list_contacts"]) assert.equal(registered.has(name), true, name);
});
