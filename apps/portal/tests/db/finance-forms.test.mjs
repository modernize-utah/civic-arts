// Finance form links (catalog.ts): administrators manage the tenant's links; everyone signed in may list them.
import assert from "node:assert/strict";
import { test } from "node:test";
import { call, describeAccess } from "./support/access.mjs";

const form = { p_name: "Reimbursement request", p_url: "https://forms.example.test/reimburse", p_active: true };

const access = describeAccess("finance forms", {
  names: ["save_finance_form", "my_finance_forms", "sees_finance_forms"],
  allowed: {
    as: "admin",
    call: "save_finance_form",
    args: () => form,
    check: async (id, w) => {
      const names = (await call(w.member.id, "my_finance_forms")).map((row) => row.id);
      assert.ok(names.includes(id));
    },
  },
  refused: { as: "enterer", call: "save_finance_form", args: () => form },
});

test("finance forms: another tenant's administrator cannot edit this tenant's link", async () => {
  const w = access.world();
  await assert.rejects(call(w.outsider.id, "save_finance_form", { ...form, p_id: w.result, p_name: "Phishing" }), (error) => error.message === "form_conflict");
});
