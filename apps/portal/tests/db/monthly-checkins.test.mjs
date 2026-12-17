// Monthly check-ins (checkins.ts): report enterers write answers (rich text included), report submitters submit.
import assert from "node:assert/strict";
import { describeAccess } from "./support/access.mjs";

const year = new Date().getFullYear() - 1;
const answer = (organization) => ({ p_org: organization.id, p_year: year, p_month: 3, p_question: "went_well", p_body: "<p>A <strong>full</strong> house</p>" });

describeAccess("monthly check-ins", {
  names: ["save_checkin_answer", "submit_checkin", "reopen_checkin", "add_checkin_photo"],
  allowed: {
    as: "enterer",
    call: "save_checkin_answer",
    args: (w) => answer(w.home),
    check: async (_, w) => {
      const checkin = await w.f.db.orm.portal.MonthlyCheckin.where((row) => row.organizationId.eq(w.home.id)).first();
      assert.ok(checkin, "the answer opened a check-in for the month");
    },
  },
  refused: { as: "submitter", call: "save_checkin_answer", args: (w) => answer(w.home) },
});
