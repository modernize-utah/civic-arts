// Fishbone boards (catalog.ts): anyone signed in may start a board.
import assert from "node:assert/strict";
import { describeAccess } from "./support/access.mjs";

describeAccess("fishbone", {
  names: ["fishbone_new_board"],
  allowed: { as: "member", call: "fishbone_new_board", check: (code) => assert.match(code, /^[a-z0-9]{8}$/) },
});
