// View as (view-as.ts): administrators view the portal as a role in one of their organizations.
import assert from "node:assert/strict";
import { test } from "node:test";
import { call, describeAccess } from "./support/access.mjs";

const access = describeAccess("view as", {
  names: ["start_view_as_role", "start_view_as_person", "stop_view_as"],
  signedOutOpen: ["stop_view_as"],
  allowed: {
    as: "admin",
    call: "start_view_as_role",
    args: (w) => ({ p_role: w.roles.enterRole.id, p_org: w.home.id }),
    check: (view) => assert.equal(view.writable, false),
  },
  refused: { as: "enterer", call: "start_view_as_role", args: (w) => ({ p_role: w.roles.submitRole.id, p_org: w.home.id }) },
});

test("view as: stopping ends the session, and stopping while signed out does nothing", async () => {
  const w = access.world();
  assert.deepEqual(await call(w.admin.id, "stop_view_as"), { stopped: 1 });
  assert.deepEqual(await call(null, "stop_view_as"), { stopped: 0 });
});
