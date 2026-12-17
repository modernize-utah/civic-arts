// Personal preferences (procedures.ts): each person sets their own theme.
import assert from "node:assert/strict";
import { describeAccess } from "./support/access.mjs";

describeAccess("person preferences", {
  names: ["set_my_theme", "profile_cards"],
  allowed: {
    as: "member",
    call: "set_my_theme",
    args: () => ({ p_theme: "dark" }),
    check: async (theme, w) => {
      assert.equal(theme, "dark");
      const profile = await w.f.db.orm.platform.UserProfile.where((row) => row.userId.eq(w.member.id)).first();
      assert.equal(profile.preferenceTheme, "dark");
    },
  },
});
