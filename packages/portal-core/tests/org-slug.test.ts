import assert from "node:assert/strict";
import { test } from "node:test";
import { findOrgByRoute, orgRouteKey, slugifyOrganizationName } from "../src/org-slug.ts";

test("slugifyOrganizationName turns a name into kebab-case", () => {
  assert.equal(slugifyOrganizationName("Jordan River Chamber Orchestra"), "jordan-river-chamber-orchestra");
  assert.equal(slugifyOrganizationName("  West Jordan Youth Theatre  "), "west-jordan-youth-theatre");
  assert.equal(slugifyOrganizationName("CASWJ"), "caswj");
  assert.equal(slugifyOrganizationName("***"), "organization");
});

test("findOrgByRoute matches slug, id, or short name", () => {
  const orgs = [{ id: "00000000-0000-4000-8000-000000000002", slug: "jordan-river-chamber-orchestra", short_name: "Jordan River Chamber Orchestra" }];
  assert.equal(findOrgByRoute(orgs, "jordan-river-chamber-orchestra")?.id, orgs[0].id);
  assert.equal(findOrgByRoute(orgs, orgs[0].id)?.slug, "jordan-river-chamber-orchestra");
  assert.equal(findOrgByRoute(orgs, "Jordan River Chamber Orchestra")?.slug, "jordan-river-chamber-orchestra");
  assert.equal(orgRouteKey(orgs[0]), "jordan-river-chamber-orchestra");
});
