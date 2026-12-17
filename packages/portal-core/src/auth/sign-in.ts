import { setSessionCookie, type SignedInPerson } from "@mc/auth/next";
import { ensurePerson } from "@mc/portal-data";
import { getDb } from "@mc/db";
import type { NextResponse } from "next/server";
import { THEME_COOKIE, THEME_COOKIE_OPTIONS, parseTheme } from "../theme";

/** After sign-in: make sure the person exists, carry their saved theme to this browser, and set the session. */
export async function onPortalSignIn(person: SignedInPerson, response: NextResponse) {
  const personRow = await ensurePerson({ subject: person.subject, email: person.email, name: person.name });
  // THM-01 (D.6): the saved theme follows the person to this browser. No row means Match my device.
  const pref = await getDb().orm.platform.UserProfile.where((row) => row.userId.eq(personRow.id)).first();
  const theme = parseTheme(pref?.preferenceTheme);
  if (theme === "device") response.cookies.delete(THEME_COOKIE);
  else response.cookies.set(THEME_COOKIE, theme, THEME_COOKIE_OPTIONS);
  setSessionCookie(response, person);
}
