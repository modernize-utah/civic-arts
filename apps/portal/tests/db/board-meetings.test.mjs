// Board meetings (catalog.ts): administrators schedule meetings and keep scorecards.
import assert from "node:assert/strict";
import { describeAccess } from "./support/access.mjs";

describeAccess("board meetings", {
  names: ["save_board_meeting", "save_board_card", "record_minutes_vote"],
  allowed: {
    as: "admin",
    call: "save_board_meeting",
    args: () => ({ p_title: "Spring board meeting", p_date: `${new Date().getFullYear()}-04-01` }),
    check: async (id, w) => {
      const meeting = await w.f.db.orm.portal.BoardMeeting.where((row) => row.id.eq(id)).first();
      assert.equal(meeting.tenantId, w.tenant.id);
    },
  },
  refused: { as: "enterer", call: "save_board_meeting", args: () => ({ p_title: "Unofficial meeting" }) },
});
