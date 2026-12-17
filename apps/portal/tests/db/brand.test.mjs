// The brand a person sees (packages/brand/src/data.ts): their selected tenant's theme, never a tenant they are not in.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { brandForSubject } from "../../../../packages/brand/src/data.ts";
import { factories } from "./support/factories.mjs";

const f = factories();
let person;
let first;
let second;
let elsewhere;

before(async () => {
  const theme = async (primary) =>
    f.db.orm.platform.Theme.create({
      id: randomUUID(),
      name: `Theme ${primary}`,
      chartColor: primary,
      primary,
      primaryForeground: "#FFFFFF",
      highlight: "#E8A030",
      accent: "#E85838",
      success: "#2F6E63",
      surface: "#FFFFFF",
      surfaceForeground: "#202848",
      foreground: "#202848",
      headingFont: "HelveticaNeue",
      bodyFont: "AvenirNext",
      categoricalPalette: "default",
      sequentialPalette: "default",
      divergingPalette: "default",
    });
  const withTheme = async (primary) => {
    const tenant = await f.tenant();
    const row = await theme(primary);
    await f.db.orm.platform.Tenant.where((t) => t.id.eq(tenant.id)).update({ themeId: row.id });
    return tenant;
  };
  first = await withTheme("#111111");
  second = await withTheme("#222222");
  elsewhere = await withTheme("#333333");
  person = await f.user();
  await f.tenantMembership(person, first, await f.role(first, { scope: "tenant" }));
  await f.tenantMembership(person, second, await f.role(second, { scope: "tenant" }));
});

after(async () => {
  await f.cleanup();
  for (const primary of ["#111111", "#222222", "#333333"]) await f.db.orm.platform.Theme.where((t) => t.primary.eq(primary)).delete();
});

test("the selected tenant's theme is used, and the choices list only the person's tenants", async () => {
  const brand = await brandForSubject(person.id, second.id);
  assert.equal(brand.selectedId, second.id);
  assert.equal(brand.theme.primary, "#222222");
  assert.deepEqual(brand.tenants.map((tenant) => tenant.id).sort(), [first.id, second.id].sort());
});

test("with nothing selected, the first tenant the person joined is used", async () => {
  assert.equal((await brandForSubject(person.id, null)).selectedId, first.id);
});

test("selecting a tenant the person is not in falls back to their own", async () => {
  const brand = await brandForSubject(person.id, elsewhere.id);
  assert.equal(brand.selectedId, first.id);
  assert.notEqual(brand.theme.primary, "#333333");
});

test("someone in no tenant gets the default brand", async () => {
  const brand = await brandForSubject((await f.user()).id, first.id);
  assert.deepEqual([brand.selectedId, brand.tenants], [null, []]);
});
