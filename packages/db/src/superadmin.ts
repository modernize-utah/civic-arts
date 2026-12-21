import { getDb } from "./index";

// Seeded platform operators. Production seed skips an existing tenant, so access load
// still promotes these accounts when the flag was never written.
const designated = new Set(["jasonbaddley@gmail.com", "executivedirector@wjarts.org"]);

export function isDesignatedSuperAdmin(email: string) {
  return designated.has(email.trim().toLowerCase());
}

export async function ensureSuperAdmin(user: { id: string; email: string; isSuperAdmin?: boolean | null }) {
  if (user.isSuperAdmin) return true;
  if (!isDesignatedSuperAdmin(String(user.email))) return false;
  await getDb().orm.auth.User.where((row) => row.id.eq(user.id)).update({ isSuperAdmin: true });
  return true;
}
