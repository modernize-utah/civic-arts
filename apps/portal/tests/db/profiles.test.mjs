// Profiles (procedures.ts): people edit their own profile; administrators review photos.
import assert from "node:assert/strict";
import { describeAccess } from "./support/access.mjs";

describeAccess("profiles", {
  names: ["set_profile", "set_profile_photo", "review_profile_photo", "remove_profile_photo", "profile_cards"],
  allowed: {
    as: "member",
    call: "set_profile",
    args: (w) => ({ p_person: w.member.id, p_bio: "I play cello." }),
    check: async (_, w) => {
      const profile = await w.f.db.orm.platform.UserProfile.where((row) => row.userId.eq(w.member.id)).first();
      assert.equal(profile.bio, "I play cello.");
    },
  },
  refused: { as: "member", call: "set_profile", args: (w) => ({ p_person: w.enterer.id, p_bio: "Not yours" }) },
});
