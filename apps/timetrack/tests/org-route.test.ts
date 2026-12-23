import assert from "node:assert/strict";
import test from "node:test";
import { organizationIdsFromSearch, pageFilterParams, pageFiltersFromSearch, pageFiltersQuery } from "../src/lib/org-route.ts";

const organizations = [
  { id: "11111111-1111-4111-8111-111111111101", slug: "jordan-river-chamber-orchestra" },
  { id: "11111111-1111-4111-8111-111111111102", slug: "west-jordan-symphony" },
];

test("page filters read organization slugs and still accept ids", () => {
  assert.deepEqual(organizationIdsFromSearch(new URLSearchParams("org=jordan-river-chamber-orchestra"), organizations), [
    organizations[0].id,
  ]);
  assert.deepEqual(
    organizationIdsFromSearch(new URLSearchParams(`organizationId=${organizations[1].id}`), organizations),
    [organizations[1].id],
  );
  assert.deepEqual(
    pageFiltersFromSearch(new URLSearchParams("org=jordan-river-chamber-orchestra,west-jordan-symphony"), organizations)
      .organizationId,
    [organizations[0].id, organizations[1].id],
  );
});

test("page filters write organization slugs", () => {
  const filters = { organizationId: [organizations[0].id], from: "2026-01-01" };
  assert.equal(pageFilterParams(filters, organizations).org, "jordan-river-chamber-orchestra");
  assert.equal(pageFilterParams(filters, organizations).organizationId, undefined);
  assert.equal(pageFiltersQuery(filters, organizations).includes("org=jordan-river-chamber-orchestra"), true);
});
