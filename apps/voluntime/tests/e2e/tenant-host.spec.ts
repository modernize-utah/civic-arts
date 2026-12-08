import { randomUUID } from "node:crypto";
import pg from "pg";
import { expect, test } from "@playwright/test";
import { adminPassword, caswjTenant, loginAsAdmin, loginBearer } from "./helpers";

const themeId = "44444444-4444-4444-8444-444444444441";

async function withDb<T>(run: (client: pg.Client) => Promise<T>) {
  const raw = process.env.DATABASE_URL;
  if (!raw) throw new Error("DATABASE_URL is not set.");
  const url = new URL(raw);
  url.searchParams.delete("schema");
  const client = new pg.Client({ connectionString: url.toString() });
  await client.connect();
  try {
    return await run(client);
  } finally {
    await client.end();
  }
}

async function plantE2eTenant(userId: string, name: string) {
  const id = randomUUID();
  await withDb(async (client) => {
    const role = await client.query(`SELECT id FROM "Role" WHERE code = 'ADMIN' AND "tenantId" IS NULL LIMIT 1`);
    await client.query(`INSERT INTO "Tenant" (id, name, "themeId") VALUES ($1::uuid, $2, $3::uuid)`, [id, name, themeId]);
    await client.query(
      `INSERT INTO "HourlyRate" (id, "tenantId", type, name, "perHourRate", "isDefault") VALUES ($1::uuid, $2::uuid, 'Volunteer', 'Volunteer', 35.47, true)`,
      [randomUUID(), id],
    );
    await client.query(
      `INSERT INTO "TenantMembership" (id, "userId", "tenantId", "roleId", "rateType", "isActive") VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, 'Volunteer', true)`,
      [randomUUID(), userId, id, role.rows[0].id],
    );
  });
  return { id, name };
}

async function plantE2eSlug(tenantId: string, slug: string | null) {
  await withDb((client) => client.query(`UPDATE "Tenant" SET slug = $2 WHERE id = $1::uuid`, [tenantId, slug]));
}

async function deleteE2eTenant(tenantId: string) {
  await withDb((client) => client.query(`DELETE FROM "Tenant" WHERE id = $1::uuid`, [tenantId]));
}

test.describe("tenant subdomain host", () => {
  test("pins login, hides org switcher and signup on {slug}.localhost:3025, and keeps apex switcher intact", async ({
    page,
    request,
  }, testInfo) => {
    const session = await loginBearer(request);
    const headers = { authorization: `Bearer ${session.accessToken}` };
    const tenant = (await caswjTenant(request, session.accessToken)) as { id: string; name: string; slug: string | null };
    const slug = "caswj-e2e";

    const otherOrg = await plantE2eTenant(session.user.id, `Other E2E Org ${Date.now()}`);
    const previousSlug = tenant.slug ?? null;
    await plantE2eSlug(tenant.id, slug);

    try {
      const tenantUrl = new URL(testInfo.project.use.baseURL ?? "http://localhost:3025");
      tenantUrl.hostname = `${slug}.localhost`;
      const tenantOrigin = tenantUrl.origin;

      const tenantOrgs = await request.get(`${tenantOrigin}/tenants`, { headers });
      expect(tenantOrgs.ok(), await tenantOrgs.text()).toBeTruthy();
      const tenantOrgsBody = (await tenantOrgs.json()) as { items: Array<{ id: string }> };
      expect(tenantOrgsBody.items.map((item) => item.id)).toEqual([tenant.id]);

      const otherOrgOnTenant = await request.get(`${tenantOrigin}/tenants/${otherOrg.id}`, { headers });
      expect(otherOrgOnTenant.status()).toBe(404);

      await page.goto(`${tenantOrigin}/signup`);
      await expect(page).toHaveURL(`${tenantOrigin}/login`);
      await expect(page.getByRole("link", { name: /Create an? account/i })).toHaveCount(0);

      await page.locator("#username").filter({ visible: true }).fill("jbaddley");
      await page.locator("#password").filter({ visible: true }).fill(adminPassword());
      await page.getByRole("button", { name: "Sign in" }).click();
      await page.waitForURL((url) => !url.pathname.startsWith("/login"), { waitUntil: "commit" });

      await page.context().addCookies([
        {
          name: "clocked-in-org",
          value: tenant.id,
          url: tenantOrigin,
          httpOnly: true,
          sameSite: "Lax",
        },
      ]);

      await page.goto(`${tenantOrigin}/dashboard`);
      await expect(page.getByText(tenant.name).first()).toBeVisible();
      await expect(page.getByRole("button", { name: new RegExp(tenant.name) })).toHaveCount(0);
      await expect(page.getByText(otherOrg.name)).toHaveCount(0);

      await page.goto(`${tenantOrigin}/settings/tenant`);
      await expect(page.getByText("White-label address")).toBeVisible();

      await loginAsAdmin(page);
      await page.goto("/dashboard");
      const switcher = page.getByRole("button", { name: new RegExp(tenant.name) });
      await expect(switcher).toBeVisible();
      await switcher.click();
      await expect(page.getByRole("menuitem", { name: /New tenant/i })).toBeVisible();
    } finally {
      await plantE2eSlug(tenant.id, previousSlug);
      await deleteE2eTenant(otherOrg.id);
    }
  });
});
