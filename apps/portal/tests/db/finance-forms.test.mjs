import assert from "node:assert/strict";
import test from "node:test";
import { procedureNames } from "../../../../packages/portal-data/src/procedures.ts";

test("finance-forms procedures are on the shared schema", () => {
  const registered = new Set(procedureNames());
  for (const name of ["save_finance_form","my_finance_forms","sees_finance_forms"]) assert.equal(registered.has(name), true, name);
});
