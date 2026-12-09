import assert from "node:assert/strict";
import test from "node:test";
import { procedureNames } from "../../../../packages/portal-data/src/procedures.ts";

test("board-meetings procedures are on the shared schema", () => {
  const registered = new Set(procedureNames());
  for (const name of ["save_board_meeting","save_board_card","record_minutes_vote"]) assert.equal(registered.has(name), true, name);
});
