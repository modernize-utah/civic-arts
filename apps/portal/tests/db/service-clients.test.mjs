import assert from "node:assert/strict";
import test from "node:test";
import { procedureNames } from "../../../../packages/portal-data/src/procedures.ts";

test("service-clients procedures are on the shared schema", () => {
  const registered = new Set(procedureNames());
  for (const name of ["save_service_client","exchange_service_code","integration_list","refresh_service_token"]) assert.equal(registered.has(name), true, name);
});
