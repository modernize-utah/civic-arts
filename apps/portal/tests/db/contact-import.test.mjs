// Contact imports (catalog.ts): administrators preview, commit and cancel imports for their own tenant only.
import assert from "node:assert/strict";
import { test } from "node:test";
import { call, describeAccess } from "./support/access.mjs";

const access = describeAccess("contact import", {
  names: ["preview_contact_import", "commit_contact_import", "cancel_contact_import", "list_contacts"],
  allowed: {
    as: "admin",
    call: "preview_contact_import",
    args: (w) => ({ p_org: w.home.id, p_rows: [{ email: "new@example.test" }] }),
    check: (batch) => assert.deepEqual([batch.rows, batch.status], [1, "previewed"]),
  },
  refused: { as: "enterer", call: "preview_contact_import", args: (w) => ({ p_org: w.home.id, p_rows: [] }) },
});

test("contact import: another tenant's administrator cannot commit or cancel this tenant's import", async () => {
  const w = access.world();
  const batch = await call(w.admin.id, "preview_contact_import", { p_org: w.home.id, p_rows: [] });
  const notFound = (error) => error.message === "not_found";
  await assert.rejects(call(w.outsider.id, "commit_contact_import", { p_batch: batch.id }), notFound);
  await assert.rejects(call(w.outsider.id, "cancel_contact_import", { p_batch: batch.id }), notFound);
  assert.equal((await call(w.admin.id, "commit_contact_import", { p_batch: batch.id })).id, batch.id);
});
