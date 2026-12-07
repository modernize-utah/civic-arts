// External services: client registry, authorization codes, directory reads, and webhook fan-out.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { createDb, as, runAs, ORG, PERSON } from "./harness.mjs";

let db;
before(async () => {
  db = await createDb();
});

const sha = (value) => createHash("sha256").update(value, "utf8").digest("hex");
const pkce = () => {
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  return { verifier, challenge };
};

const secret = "caswj_cs_" + "a".repeat(40);

async function registerClient(q, { orgs = [ORG.WJS], scopes = ["openid", "email", "profile", "memberships", "people.read", "memberships.read"] } = {}) {
  const id = (await q("select public.save_service_client($1, false, false, $2, $3) id", ["Clocked In", sha(secret), "caswj_cs_aaaa"])).rows[0].id;
  await q("select public.add_service_domain($1, $2)", [id, "clocked.example"]);
  await q("select public.add_service_redirect($1, $2)", [id, "https://clocked.example/callback"]);
  await q("select public.set_service_organizations($1, $2)", [id, orgs]);
  await q("select public.set_service_scopes($1, $2)", [id, scopes]);
  return id;
}

test("signed-out and non-administrators cannot register a service or read the registry", async () => {
  await as(db, "anon", async (q) => {
    await assert.rejects(q("select public.save_service_client('X', true, false, null, null)"), (e) => e.code === "42501");
    await assert.rejects(q("select * from service_clients"), (e) => e.code === "42501");
  });
  await as(db, "staff", async (q) => {
    await assert.rejects(q("select public.save_service_client('X', true, false, null, null)"), (e) => e.code === "42501");
    assert.equal((await q("select * from service_clients")).rows.length, 0);
  });
});

test("an administrator registers a client; a redirect must sit on an authorized domain", async () => {
  await as(db, "admin", async (q) => {
    const id = await registerClient(q);
    const row = (await q("select client_id, status, public_client from service_clients where id = $1", [id])).rows[0];
    assert.match(row.client_id, /^c[0-9a-f]{20}$/);
    assert.equal(row.status, "active");
    assert.equal(row.public_client, false);
    await assert.rejects(
      q("select public.add_service_redirect($1, $2)", [id, "https://evil.example/callback"]),
      (e) => /bad_domain/.test(e.message),
    );
    await assert.rejects(
      q("select public.add_service_redirect($1, $2)", [id, "http://clocked.example/callback"]),
      (e) => /bad_redirect/.test(e.message),
    );
    await assert.rejects(
      q("select public.add_service_domain($1, $2)", [id, "10.1.2.3"]),
      (e) => /bad_domain/.test(e.message),
    );
  });
});

test("a code exchanges once for tokens, and the read API stays inside the organization allow-list", async () => {
  await as(db, "admin", async (q) => {
    const id = await registerClient(q);
    const clientId = (await q("select client_id from service_clients where id = $1", [id])).rows[0].client_id;
    const { verifier, challenge } = pkce();
    const code = (
      await q("select public.create_service_authorization_code($1, $2, $3, $4) code", [
        clientId,
        "https://clocked.example/callback",
        "openid email profile memberships people.read",
        challenge,
      ])
    ).rows[0].code;
    assert.match(code, /^caswj_ac_/);

    const bad = await runAs(db, "anon", "select public.exchange_service_code($1, $2, $3, $4, $5)", [
      clientId,
      "wrong-secret",
      code,
      "https://clocked.example/callback",
      verifier,
    ]).then(
      () => null,
      (e) => e,
    );
    assert.match(bad.message, /invalid_client/);

    const exchanged = (
      await runAs(db, "anon", "select public.exchange_service_code($1, $2, $3, $4, $5) t", [
        clientId,
        secret,
        code,
        "https://clocked.example/callback",
        verifier,
      ])
    ).rows[0].t;
    assert.equal(exchanged.client_id, clientId);
    assert.equal(exchanged.expires_in, 900);
    assert.equal(exchanged.person.id, PERSON.admin);
    assert.equal(exchanged.person.email, (await q("select email from people where id = $1", [PERSON.admin])).rows[0].email);
    assert.ok(exchanged.person.memberships.every((m) => m.organization === "CASWJ" || m.organization === "WJS" || m.organization !== "WJYT"));
    assert.ok(exchanged.person.memberships.every((m) => m.organization !== "WJYT"));

    const again = await runAs(db, "anon", "select public.exchange_service_code($1, $2, $3, $4, $5)", [
      clientId,
      secret,
      code,
      "https://clocked.example/callback",
      verifier,
    ]).then(
      () => null,
      (e) => e,
    );
    assert.match(again.message, /invalid_grant/);

    const page = (
      await runAs(db, "anon", "select public.integration_list($1, 'people', null, null, 50, true) p", [exchanged.access_token])
    ).rows[0].p;
    assert.equal(page.complete, true);
    const ids = page.data.map((p) => p.id);
    assert.ok(ids.includes(PERSON.wjsLeader));
    assert.ok(!ids.includes(PERSON.wjytLeader));

    const token = "caswj_at_" + "b".repeat(40);
    await q("select public.add_service_api_token($1, $2, $3)", [id, sha(token), "caswj_at_bbbb"]);
    const servicePage = (
      await runAs(db, "anon", "select public.integration_list($1, 'memberships', null, null, 100, true) p", [token])
    ).rows[0].p;
    assert.ok(servicePage.data.length > 0);
    assert.ok(servicePage.data.every((m) => m.organization === "WJS"));

    const denied = await runAs(db, "anon", "select public.integration_list($1, 'positions', null, null, 20, true)", [
      token,
    ]).then(
      () => null,
      (e) => e,
    );
    assert.match(denied.message, /insufficient_scope/);
  });
});

test("a membership change writes a signed-event row only for a subscribed client", async () => {
  await as(db, "admin", async (q, sys) => {
    const id = await registerClient(q, {
      scopes: ["openid", "memberships.read", "people.read"],
    });
    await q("select public.add_service_webhook($1, $2, $3, $4, $5)", [
      id,
      "https://clocked.example/hooks",
      "v1:ciphertext",
      ["membership.started", "person.updated"],
      ORG.WJS,
    ]);
    const before = Number((await sys("select count(*)::int n from webhook_deliveries")).rows[0].n);
    await sys(
      "insert into memberships (person_id, organization_id, role_id, starts_on) values ($1, $2, $3, current_date)",
      [PERSON.board, ORG.WJS, "00000000-0000-4000-8100-000000000004"],
    );
    const deliveries = (
      await sys(
        `select e.type from webhook_deliveries d
         join webhook_events e on e.id = d.event_id
         join webhook_subscriptions s on s.id = d.subscription_id
         where s.client_id = $1 and d.id in (select id from webhook_deliveries)
         order by e.type`,
        [id],
      )
    ).rows.map((r) => r.type);
    assert.ok(deliveries.includes("membership.started"));
    assert.ok(deliveries.includes("person.updated"));
    const after = Number((await sys("select count(*)::int n from webhook_deliveries")).rows[0].n);
    assert.ok(after > before);

    const key = (await q("select public.new_integration_run_key() k")).rows[0].k;
    const claimed = (await runAs(db, "anon", "select * from public.integration_claim_deliveries($1)", [key])).rows;
    assert.ok(claimed.length >= 1);
    await assert.rejects(runAs(db, "anon", "select * from public.integration_claim_deliveries($1)", ["nope"]), (e) => e.code === "42501");
    const deliveryId = claimed[0].integration_claim_deliveries.delivery_id;
    await runAs(db, "anon", "select public.integration_finish_delivery($1, $2, false, 'http_500')", [key, deliveryId]);
    const pending = (
      await sys("select status, attempts, next_attempt_at > now() as later from webhook_deliveries where id = $1", [deliveryId])
    ).rows[0];
    assert.equal(pending.status, "pending");
    assert.equal(pending.attempts, 1);
    assert.equal(pending.later, true);
  });
});

test("revoking a client stops new codes and new reads", async () => {
  await as(db, "admin", async (q) => {
    const id = await registerClient(q);
    const clientId = (await q("select client_id from service_clients where id = $1", [id])).rows[0].client_id;
    const token = "caswj_at_" + "c".repeat(40);
    await q("select public.add_service_api_token($1, $2, $3)", [id, sha(token), "caswj_at_cccc"]);
    await q("select public.revoke_service_client($1)", [id]);
    await assert.rejects(
      q("select public.create_service_authorization_code($1, $2, 'openid', $3)", [
        clientId,
        "https://clocked.example/callback",
        "a".repeat(43),
      ]),
      (e) => /invalid_client/.test(e.message),
    );
    const denied = await runAs(db, "anon", "select public.integration_list($1, 'people', null, null, 10, true)", [token]).then(
      () => null,
      (e) => e,
    );
    assert.match(denied.message, /invalid_token/);
  });
});
