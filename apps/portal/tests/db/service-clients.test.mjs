// Service clients (services.ts): administrators register clients; token procedures authenticate by token instead.
import assert from "node:assert/strict";
import { test } from "node:test";
import { call, describeAccess } from "./support/access.mjs";

describeAccess("service clients", {
  names: ["save_service_client", "exchange_service_code", "integration_list", "refresh_service_token"],
  signedOutOpen: ["exchange_service_code", "integration_list", "refresh_service_token"],
  allowed: {
    as: "admin",
    call: "save_service_client",
    args: () => ({ p_name: "Box office sync" }),
    check: async (id, w) => {
      const client = await w.f.db.orm.platform.ServiceClient.where((row) => row.id.eq(id)).first();
      assert.equal(client.tenantId, w.tenant.id);
    },
  },
  refused: { as: "enterer", call: "save_service_client", args: () => ({ p_name: "Mine" }) },
});

test("service clients: token procedures refuse a missing or unknown token", async () => {
  await assert.rejects(call(null, "integration_list", { p_token: "nope" }), (error) => error.message === "invalid_token");
  await assert.rejects(call(null, "exchange_service_code", {}), (error) => error.message === "invalid_client");
  await assert.rejects(call(null, "refresh_service_token", {}), (error) => error.message === "invalid_client");
});
