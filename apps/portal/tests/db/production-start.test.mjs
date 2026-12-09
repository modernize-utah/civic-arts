import assert from "node:assert/strict";
import test from "node:test";
import { DirectoryError, callDirectoryRpc } from "../../../../packages/portal-data/src/directory.ts";

test("production-start stays on the directory handlers", async () => {
  for (const name of ["register_person","save_role"]) {
    await assert.rejects(callDirectoryRpc(null, name, {}), (error) => error instanceof DirectoryError && error.message === "not_allowed");
  }
});
