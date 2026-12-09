import assert from "node:assert/strict";
import test from "node:test";
import { procedureNames } from "../../../../packages/portal-data/src/procedures.ts";

test("review-board-final procedures are on the shared schema", () => {
  const registered = new Set(procedureNames());
  for (const name of ["add_report_comment","save_board_score","set_ready_for_board","finalize_annual_report"]) assert.equal(registered.has(name), true, name);
});
