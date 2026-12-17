// Who may enter, submit and see an organization's reports (packages/portal-data/src/procedure-context.ts).
// Every report procedure runs through these checks, so each kind of person gets a row here.
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import {
  ProcedureError,
  canEnterReports,
  canSeeReports,
  canSubmitReports,
  context,
  organizationFor,
  requireAdmin,
  requireReports,
} from "../../../../packages/portal-data/src/procedure-context.ts";
import { callProcedure } from "../../../../packages/portal-data/src/procedures.ts";
import { factories } from "./support/factories.mjs";

const f = factories();
const people = {};
let home;
let other;
let society;
let foreignOrg;

const notAllowed = (error) => error instanceof ProcedureError && error.message === "not_allowed";

before(async () => {
  const tenant = await f.tenant();
  const memberRole = await f.role(tenant, { scope: "tenant" });
  const adminRole = await f.role(tenant, { code: "ADMIN", name: "Admin", scope: "tenant" });
  const enter = await f.role(tenant, { permissions: ["reports.enter"] });
  const submit = await f.role(tenant, { permissions: ["reports.submit"] });
  const none = await f.role(tenant);
  const societyEnter = await f.role(tenant, { scope: "society", permissions: ["reports.enter"] });
  home = await f.organization(tenant);
  other = await f.organization(tenant);
  society = await f.organization(tenant, { kind: "society" });

  const member = async (key, organization, role, options) => {
    const user = await f.user({ name: key });
    await f.tenantMembership(user, tenant, memberRole);
    if (organization) await f.membership(user, organization, role, options);
    people[key] = user;
  };
  people.admin = await f.user({ name: "admin" });
  await f.tenantMembership(people.admin, tenant, adminRole);
  await member("enterer", home, enter);
  await member("submitter", home, submit);
  await member("noPermissions", home, none);
  await member("otherOrganization", other, enter);
  await member("expired", home, enter, { endsOn: f.isoDay(-1) });
  await member("suspended", home, enter, { suspendedAt: new Date() });
  await member("societyEnterer", society, societyEnter);

  const elsewhere = await f.tenant();
  const elsewhereMember = await f.role(elsewhere, { scope: "tenant" });
  const elsewhereEnter = await f.role(elsewhere, { permissions: ["reports.enter"] });
  foreignOrg = await f.organization(elsewhere);
  people.otherTenant = await f.user({ name: "otherTenant" });
  await f.tenantMembership(people.otherTenant, elsewhere, elsewhereMember);
  await f.membership(people.otherTenant, foreignOrg, elsewhereEnter);

  people.viewerReadOnly = await f.user({ name: "viewerReadOnly" });
  await f.tenantMembership(people.viewerReadOnly, tenant, adminRole);
  await f.viewAsRole(people.viewerReadOnly, enter, home);
  people.viewerWritable = await f.user({ name: "viewerWritable" });
  await f.tenantMembership(people.viewerWritable, tenant, adminRole);
  await f.viewAsRole(people.viewerWritable, enter, home, { writable: true });
});

after(() => f.cleanup());

describe("report permissions on the home organization", () => {
  const matrix = [
    // person, enter, submit, see
    ["admin", true, true, true],
    ["enterer", true, false, true],
    ["submitter", false, true, true],
    ["noPermissions", false, false, false],
    ["otherOrganization", false, false, false],
    ["otherTenant", false, false, false],
    ["expired", false, false, false],
    ["suspended", false, false, false],
    ["societyEnterer", true, false, true],
    ["viewerReadOnly", true, false, true],
    ["viewerWritable", true, false, true],
  ];
  for (const [key, enter, submit, see] of matrix) {
    test(key, async () => {
      const actor = await context(people[key].id);
      assert.equal(await canEnterReports(actor, home.id), enter, "enter");
      assert.equal(await canSubmitReports(actor, home.id), submit, "submit");
      assert.equal(await canSeeReports(actor, home.id), see, "see");
      if (see) await requireReports(actor, home.id, "see");
      else await assert.rejects(requireReports(actor, home.id, "see"), notAllowed);
    });
  }
});

test("nobody signed in is refused", async () => {
  await assert.rejects(context(null), notAllowed);
});

test("only an administrator passes requireAdmin, and viewing as someone drops it", async () => {
  requireAdmin(await context(people.admin.id));
  for (const key of ["enterer", "societyEnterer", "viewerReadOnly", "viewerWritable"]) {
    const actor = await context(people[key].id);
    assert.throws(() => requireAdmin(actor), notAllowed, key);
  }
});

test("an organization in another tenant is not found, even for an administrator", async () => {
  await assert.rejects(organizationFor(await context(people.admin.id), foreignOrg.id), notAllowed);
  await assert.rejects(organizationFor(await context(people.enterer.id), foreignOrg.id), notAllowed);
  const outsider = await context(people.otherTenant.id);
  assert.equal((await organizationFor(outsider, foreignOrg.id)).id, foreignOrg.id);
  await assert.rejects(organizationFor(outsider, home.id), notAllowed);
});

test("the society's permission to enter reaches every organization, but not to submit", async () => {
  const actor = await context(people.societyEnterer.id);
  assert.equal(await canEnterReports(actor, other.id), true);
  assert.equal(await canSubmitReports(actor, other.id), false);
});

test("a read-only view-as refuses writes; a writable one lets them through", async () => {
  const readOnly = await context(people.viewerReadOnly.id);
  assert.equal(readOnly.view?.writable, false);
  assert.notEqual(readOnly.actorId, people.viewerReadOnly.id, "acts as the stand-in person");
  await assert.rejects(callProcedure(people.viewerReadOnly.id, "save_report_answer", {}), (error) => error.message === "view_as_read_only");
  const writable = await context(people.viewerWritable.id);
  assert.equal(writable.view?.writable, true);
  await assert.rejects(callProcedure(people.viewerWritable.id, "save_report_answer", {}), (error) => error.message !== "view_as_read_only");
});
