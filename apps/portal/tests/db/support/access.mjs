// The shared shape of a handler group's tests: every procedure is registered and refuses someone who is not signed
// in, one call succeeds for a person who may make it, and one call is refused for a person who may not.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { callDirectoryRpc } from "../../../../../packages/portal-data/src/directory.ts";
import { directoryRpcs } from "../../../../../packages/portal-data/src/directory/rpcs.ts";
import { callProcedure, procedureNames } from "../../../../../packages/portal-data/src/procedures.ts";
import { factories } from "./factories.mjs";

/** Calls a procedure the way the app's `db.rpc` does: directory procedures first, then the shared handlers. */
export function call(actorId, name, args = {}) {
  return directoryRpcs.has(name) ? callDirectoryRpc(actorId, name, args) : callProcedure(actorId, name, args);
}

export const notAllowed = (error) => error?.message === "not_allowed";

/**
 * A tenant with an AO and a society, and the people tests act as:
 * `admin` (tenant administrator), `enterer` and `submitter` (the AO's report permissions), `member` (in the tenant,
 * no organization role) and `outsider` (administrator of a different tenant).
 */
export async function world(f) {
  const tenant = await f.tenant();
  const adminRole = await f.role(tenant, { code: "ADMIN", name: "Admin", scope: "tenant" });
  const memberRole = await f.role(tenant, { scope: "tenant" });
  const enterRole = await f.role(tenant, { permissions: ["reports.enter", "calendar.propose"] });
  const submitRole = await f.role(tenant, { permissions: ["reports.submit", "finance.read"] });
  const home = await f.organization(tenant);
  const other = await f.organization(tenant);
  const society = await f.organization(tenant, { kind: "society" });

  const person = async (role, organization, organizationRole) => {
    const user = await f.user();
    await f.tenantMembership(user, tenant, role);
    if (organization) await f.membership(user, organization, organizationRole);
    return user;
  };
  const admin = await person(adminRole);
  const enterer = await person(memberRole, home, enterRole);
  const submitter = await person(memberRole, home, submitRole);
  const member = await person(memberRole);

  const away = await f.tenant();
  const outsider = await f.user();
  await f.tenantMembership(outsider, away, await f.role(away, { code: "ADMIN", name: "Admin", scope: "tenant" }));

  return { f, tenant, home, other, society, roles: { adminRole, memberRole, enterRole, submitRole }, admin, enterer, submitter, member, outsider };
}

/**
 * Registers a handler group's tests and returns `{ world }` for any further tests in the file.
 * `allowed` and `refused` are `{ as, call, args?, check?, error? }`: `as` names a person in the world, `args` builds
 * the arguments from the world, `check` inspects the allowed call's result (kept as `w.result` for the refused call),
 * and `error` overrides the expected refusal. `setup` adds rows to the world first. `signedOutOpen` lists procedures
 * that authenticate by token or key rather than by session, so a signed-out call fails differently.
 */
export function describeAccess(group, { names, allowed, refused, setup, signedOutOpen = [] }) {
  const f = factories();
  let w;
  before(async () => {
    w = await world(f);
    await setup?.(w);
  });
  after(() => f.cleanup());

  test(`${group}: every procedure is registered`, () => {
    const registered = new Set([...procedureNames(), ...directoryRpcs]);
    for (const name of names) assert.equal(registered.has(name), true, name);
  });

  test(`${group}: someone who is not signed in is refused`, async () => {
    for (const name of names.filter((name) => !signedOutOpen.includes(name))) {
      await assert.rejects(call(null, name, {}), notAllowed, name);
    }
  });

  if (allowed) {
    test(`${group}: ${allowed.as} may call ${allowed.call}`, async () => {
      w.result = await call(w[allowed.as].id, allowed.call, (await allowed.args?.(w)) ?? {});
      await allowed.check?.(w.result, w);
    });
  }

  if (refused) {
    test(`${group}: ${refused.as} may not call ${refused.call}`, async () => {
      const error = refused.error ? (thrown) => thrown?.message === refused.error : notAllowed;
      await assert.rejects(call(w[refused.as].id, refused.call, (await refused.args?.(w)) ?? {}), error);
    });
  }

  return { world: () => w };
}
