import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";

type Person = { id: string; name: string; email: string };
type Brand = { id: string; name: string; primary: string };
type World = {
  home: { id: string; name: string };
  other: { id: string; name: string };
  admin: Person;
  submitter: Person;
  both: Person;
  first: Brand;
  second: Brand;
};

const issuer = "http://127.0.0.1:3402";
const portal = "http://localhost:3411";
const admin = "http://localhost:3405";
// Resolved from the portal package root (Playwright's cwd when this config runs).
const world = (): World => JSON.parse(readFileSync(resolve("tests/smoke/.world.json"), "utf8"));

/** Signs a person in to one app: the session cookie is an id token for that app's client. */
async function signIn(context: BrowserContext, person: Person, clientId: "portal" | "admin") {
  const query = new URLSearchParams({ sub: person.id, aud: clientId, email: person.email, name: person.name });
  const { token } = (await (await fetch(`${issuer}/token?${query}`)).json()) as { token: string };
  await context.addCookies([{ name: "mc_session", value: token, domain: "localhost", path: "/", httpOnly: true, sameSite: "Lax" }]);
}

const primaryColor = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--primary").trim().toUpperCase());

test("signed out, the portal sends people to sign in", async ({ page }) => {
  await page.goto(`${portal}/budgets`);
  await expect(page).toHaveURL(/\/sign-in|\/auth\/start|127\.0\.0\.1:3402/);
});

test("an administrator opens an admin page and sees every organization", async ({ context, page }) => {
  const w = world();
  await signIn(context, w.admin, "admin");
  await page.goto(`${admin}/organizations`);
  await expect(page.getByRole("heading", { level: 1, name: "Organizations" })).toBeVisible();
  await expect(page.getByText(w.home.name).first()).toBeVisible();
  await expect(page.getByText(w.other.name).first()).toBeVisible();
});

test("someone who is not an administrator cannot open admin", async ({ context, page }) => {
  await signIn(context, world().submitter, "admin");
  await page.goto(`${admin}/organizations`);
  await expect(page).toHaveURL(/\/access-ended/);
});

test("an organization's finances are not shown to a member of another organization", async ({ context, page }) => {
  const w = world();
  await signIn(context, w.submitter, "portal");
  await page.goto(`${portal}/budgets?org=${w.other.id}`);
  await expect(page.getByRole("heading", { level: 1, name: "Budgets" })).toBeVisible();
  const organizations = page.getByLabel("Organization");
  await expect(organizations).toHaveValue(w.home.id);
  await expect(organizations.locator("option")).toHaveText([w.home.name]);
  await expect(page.getByText(w.other.name)).toHaveCount(0);
});

test("the brand follows the tenant a person selects", async ({ context, page }) => {
  const w = world();
  await signIn(context, w.both, "portal");
  await page.goto(`${portal}/`);
  await expect.poll(() => primaryColor(page)).toBe(w.first.primary);

  await page.getByRole("button", { name: w.first.name }).first().click();
  await page.getByRole("menuitem", { name: w.second.name }).click();
  await expect.poll(() => primaryColor(page)).toBe(w.second.primary);

  await page.reload();
  await expect.poll(() => primaryColor(page)).toBe(w.second.primary);
});
