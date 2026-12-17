// Staff review, board scoring and finalizing (reports.ts, catalog.ts): administrators move a report to the board.
import assert from "node:assert/strict";
import { test } from "node:test";
import { call, describeAccess, notAllowed } from "./support/access.mjs";

const year = new Date().getFullYear() - 1;

const access = describeAccess("review, board and final", {
  names: ["add_report_comment", "save_board_score", "set_ready_for_board", "finalize_annual_report", "resolve_report_comment", "save_board_results", "review_people"],
  allowed: {
    as: "admin",
    call: "set_ready_for_board",
    args: (w) => ({ p_org: w.home.id, p_year: year }),
    check: async (_, w) => {
      const report = await w.f.db.orm.portal.AnnualReport.where((row) => row.organizationId.eq(w.home.id)).first();
      assert.equal(report.readyForBoard, true);
    },
  },
  refused: { as: "enterer", call: "set_ready_for_board", args: (w) => ({ p_org: w.home.id, p_year: year }) },
});

test("review: another tenant's administrator cannot resolve comments, record results or read reviewers here", async () => {
  const w = access.world();
  const { id } = await call(w.enterer.id, "add_report_comment", { p_org: w.home.id, p_year: year, p_body: "Check the totals", p_section: "numbers" });
  await call(w.outsider.id, "resolve_report_comment", { p_comment: id });
  const comment = await w.f.db.orm.portal.ReportComment.where((row) => row.id.eq(id)).first();
  assert.equal(comment.resolvedAt, null);
  await assert.rejects(call(w.outsider.id, "save_board_results", { p_org: w.home.id, p_percent: 100 }), notAllowed);
  await assert.rejects(call(w.outsider.id, "review_people", { p_org: w.home.id }), notAllowed);
});
