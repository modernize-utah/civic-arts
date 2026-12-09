import assert from "node:assert/strict";
import test from "node:test";
import { DirectoryError, callDirectoryRpc } from "../../../../packages/portal-data/src/directory.ts";

test("contact-details stays on the directory handlers", async () => {
  for (const name of ["set_contact_details","person_history"]) {
    await assert.rejects(callDirectoryRpc(null, name, {}), (error) => error instanceof DirectoryError && error.message === "not_allowed");
  }
});
