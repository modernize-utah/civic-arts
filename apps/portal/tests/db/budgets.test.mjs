// Budgets (catalog.ts): an organization's report enterers link and import its budget; administrators approve it.
import assert from "node:assert/strict";
import { describeAccess } from "./support/access.mjs";

describeAccess("budgets", {
  names: ["import_budget", "approve_budget", "amend_budget", "save_budget_sheet_url"],
  setup: async (w) => {
    w.period = await w.f.period(w.tenant, { kind: "fiscal_year" });
  },
  allowed: {
    as: "enterer",
    call: "save_budget_sheet_url",
    args: (w) => ({ p_org: w.home.id, p_period: w.period.id, p_url: "https://docs.google.com/spreadsheets/d/budget" }),
    check: async (_, w) => {
      const link = await w.f.db.orm.portal.BudgetSheetLink.where((row) => row.organizationId.eq(w.home.id)).first();
      assert.equal(link.url, "https://docs.google.com/spreadsheets/d/budget");
    },
  },
  refused: { as: "enterer", call: "approve_budget", args: (w) => ({ p_org: w.home.id, p_period: w.period.id }) },
});
