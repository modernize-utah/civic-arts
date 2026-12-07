// Step 13 acceptance tests (docs/tasks/task-13-annual-reports-criteria.md): the Organization profile, its documents,
// the Organization report section and its frozen copy, and the finance form links. Made-up samples only.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createDb, as, runAs, ORG, PERSON, authId } from "./harness.mjs";

let db;
before(async () => {
  db = await createDb();
});

async function refused(promise, pattern, label) {
  await assert.rejects(promise, (err) => {
    assert.match(`${err.code} ${err.message}`, pattern, `${label}: got ${err.code} ${err.message}`);
    return true;
  }, label);
}
const asWho = (who) => (sql, p) => runAs(db, who, sql, p);
const save = (q, field, value, expected = 0, org = ORG.WJS) =>
  q("select public.save_org_profile($1, $2, $3, $4) as r", [org, field, JSON.stringify(value), expected]).then((r) => r.rows[0].r);
const PDF = "application/pdf";
const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const putFile = (sys, who, name, type = PDF, size = 2048) =>
  sys(`insert into storage.objects (bucket_id, name, owner_id, metadata) values ('org-documents', $1, $2, $3)`,
    [name, authId(PERSON[who]), JSON.stringify({ mimetype: type, size })]);
const openYear = (sys) =>
  sys(`update report_years set opens_at = now() - interval '1 day', deadline_at = now() + interval '30 days' where year = 2026`);
const doc = (text) => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] });
const sections = (q, org = ORG.WJS) =>
  q("select section, status, missing from public.report_sections_status($1, 2026)", [org])
    .then((r) => Object.fromEntries(r.rows.map((x) => [x.section, x])));

test("A.3, B.4: Chair and administrators edit; others are refused; versions per field; history", async () => {
  await as(db, "wjsLeader", async (q) => {
    const m = await save(q, "mission", { doc: doc("Sample mission") });
    assert.equal(m.version, 1);
    assert.equal(m.text, "Sample mission");
    // Another field saves with its own version, so it does not trip on the mission's.
    const p = await save(q, "privacy", { text: "Sample privacy" });
    assert.equal(p.version, 1);
    await refused(save(q, "mission", { text: "Stale" }, 0), /profile_conflict/, "stale version");
    await save(q, "mission", { text: "Second" }, 1);
    await refused(save(q, "mission", { doc: { type: "doc", content: [{ type: "image" }] } }, 2), /bad_format/, "bad doc");
    await refused(save(q, "colour", { text: "x" }), /bad_field/, "bad field");
    await refused(save(q, "mission", { text: "x".repeat(3001) }, 2), /answer_too_long/, "too long");
    await refused(save(q, "channels", { channels: ["telegram"] }), /bad_choice/, "unknown channel");
    await refused(save(q, "channels", { channels: [], other: "x".repeat(101) }), /other_too_long/, "other too long");
    await refused(save(q, "mission", { text: "x" }, 0, ORG.WJYT), /42501/, "another AO");
    const h = await q("select field, version from org_profile_history order by field, version");
    assert.deepEqual(h.rows, [{ field: "mission", version: 1 }, { field: "mission", version: 2 }, { field: "privacy", version: 1 }]);
    for (const who of ["wjsContributor", "staff", "board", "former", "wjytLeader"]) {
      await refused(save(asWho(who), "ai", { text: "x" }), /42501/, `${who} edits`);
    }
    await save(asWho("admin"), "ai", { text: "Sample AI" });
    await refused(save(asWho("admin"), "ai", { text: "x" }, 0, ORG.CASWJ), /42501/, "CASWJ has no profile");
    await refused(q("update org_profiles set mission = 'direct'"), /42501|permission denied/, "direct write");
  });
});

test("A.2, B.3: who reads the profile, documents and history", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    await save(q, "mission", { text: "Sample mission" });
    const read = async (who, table = "org_profiles") => (await asWho(who)(`select count(*)::int n from ${table}`)).rows[0].n;
    for (const who of ["admin", "staff", "wjsLeader", "wjsContributor"]) assert.equal(await read(who), 1, `${who} reads`);
    for (const who of ["wjytLeader", "former", "board"]) assert.equal(await read(who), 0, `${who} does not read`);
    assert.equal(await read("board", "org_profile_history"), 0, "board history");
    // Board reviewers: only while a report is ready for them in the review window.
    await sys(`insert into annual_reports (organization_id, year, locked, submitted_at, ready_for_board) values ($1, 2026, true, now(), true)`, [ORG.WJS]);
    await sys(`update report_years set board_review_starts_on = '2099-01-01', board_review_ends_on = '2099-01-02' where year = 2026`);
    assert.equal(await read("board"), 0, "before the window");
    await sys(`update report_years set board_review_starts_on = '2026-01-01', board_review_ends_on = '2099-12-31' where year = 2026`);
    assert.equal(await read("board"), 1, "in the window");
    assert.equal(await read("board", "org_profile_history"), 0, "history never for the board");
    await sys(`update report_years set board_review_starts_on = '2026-01-01', board_review_ends_on = '2026-01-02' where year = 2026`);
    assert.equal(await read("board"), 0, "after the window");
  });
});

test("A.4, B.2: documents: types, size, versions, remove keeps history, storage rules", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    const path = `${ORG.WJS}/bylaws-1.pdf`;
    // Upload rules on the bucket: own AO folder only, Chair or administrator.
    await q(`insert into storage.objects (bucket_id, name, owner_id, metadata) values ('org-documents', $1, $2, '{}')`, [path, authId(PERSON.wjsLeader)]);
    await refused(q(`insert into storage.objects (bucket_id, name, owner_id, metadata) values ('org-documents', $1, $2, '{}')`,
      [`${ORG.WJYT}/x.pdf`, authId(PERSON.wjsLeader)]), /row-level security|42501/, "other AO folder");
    await refused(asWho("wjsContributor")(`insert into storage.objects (bucket_id, name, owner_id, metadata) values ('org-documents', $1, $2, '{}')`,
      [`${ORG.WJS}/c.pdf`, authId(PERSON.wjsContributor)]), /row-level security|42501/, "contributor upload");
    await sys(`update storage.objects set metadata = $2 where name = $1`, [path, JSON.stringify({ mimetype: PDF, size: 2048 })]);
    await refused(q("select public.add_org_document($1, $2, ' ', null)", [ORG.WJS, path]), /document_name/, "no name");
    const id1 = (await q("select public.add_org_document($1, $2, 'Bylaws', null) as id", [ORG.WJS, path])).rows[0].id;
    await refused(q("select public.add_org_document($1, $2, 'Again', null)", [ORG.WJS, path]), /unique|document_conflict|23505/, "same file twice");

    await putFile(sys, "wjsLeader", `${ORG.WJS}/x.exe`, "application/x-msdownload");
    await refused(q("select public.add_org_document($1, $2, 'Program', null)", [ORG.WJS, `${ORG.WJS}/x.exe`]), /document_type/, ".exe");
    await putFile(sys, "wjsLeader", `${ORG.WJS}/big.pdf`, PDF, 11 * 1024 * 1024);
    await refused(q("select public.add_org_document($1, $2, 'Big', null)", [ORG.WJS, `${ORG.WJS}/big.pdf`]), /document_size/, "11 MB");
    await putFile(sys, "admin", `${ORG.WJS}/admins.pdf`);
    await refused(q("select public.add_org_document($1, $2, 'Not mine', null)", [ORG.WJS, `${ORG.WJS}/admins.pdf`]), /document_missing_file/, "someone else's upload");

    // Replace makes version 2; replacing the old version again is refused; remove hides, keeps history.
    await putFile(sys, "wjsLeader", `${ORG.WJS}/bylaws-2.docx`, DOCX);
    const id2 = (await q("select public.add_org_document($1, $2, 'Bylaws', $3) as id", [ORG.WJS, `${ORG.WJS}/bylaws-2.docx`, id1])).rows[0].id;
    await putFile(sys, "wjsLeader", `${ORG.WJS}/bylaws-3.pdf`);
    await refused(q("select public.add_org_document($1, $2, 'Bylaws', $3)", [ORG.WJS, `${ORG.WJS}/bylaws-3.pdf`, id1]), /document_conflict/, "old version");
    const v = await q("select version, content_type from org_documents order by version");
    assert.deepEqual(v.rows.map((r) => r.version), [1, 2]);
    await refused(asWho("wjsContributor")("select public.remove_org_document($1, $2)", [ORG.WJS, id2]), /42501/, "contributor removes");
    await q("select public.remove_org_document($1, $2)", [ORG.WJS, id2]);
    assert.equal((await q("select count(*)::int n from org_documents")).rows[0].n, 2, "kept in history");

    // Reading files: through a document record the person may read.
    const files = async (who) => (await asWho(who)("select count(*)::int n from storage.objects where bucket_id = 'org-documents' and name like '%bylaws-%'")).rows[0].n;
    assert.equal(await files("wjsContributor"), 2, "own AO reads");
    assert.equal(await files("staff"), 2, "staff reads");
    assert.equal(await files("wjytLeader"), 0, "other AO");
    assert.equal(await files("board"), 0, "board outside the window");
  });
});

test("B.5, C.1: the Organization section is first; missing, needs attention, approve locks the profile", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    await openYear(sys);
    let s = await sections(q);
    assert.equal(Object.keys(s)[0], "organization");
    assert.deepEqual([s.organization.status, s.organization.missing], ["not_started", 3]);
    await refused(q("select public.approve_report_section($1, 2026, 'organization')", [ORG.WJS]), /answers_missing/, "approve empty");
    await save(q, "mission", { text: "Sample mission" });
    s = await sections(q);
    assert.deepEqual([s.organization.status, s.organization.missing], ["needs_attention", 2]);
    await save(q, "privacy", { text: "Sample privacy" });
    await save(q, "ai", { text: "Sample AI" });
    await save(q, "channels", { channels: ["band_app", "google_chat"] });
    assert.equal((await sections(q)).organization.status, "draft");
    // An avoided channel or Other flags the section, and never blocks approval.
    await save(q, "channels", { channels: ["band_app", "personal_email"] }, 1);
    assert.equal((await sections(q)).organization.status, "needs_attention");
    await save(q, "channels", { channels: ["band_app"], other: "Sample app" }, 2);
    assert.equal((await sections(q)).organization.status, "needs_attention");
    await q("select public.approve_report_section($1, 2026, 'organization')", [ORG.WJS]);
    assert.equal((await sections(q)).organization.status, "approved");
    await refused(save(q, "mission", { text: "After approval" }, 1), /profile_locked/, "edit after approval");
    await refused(save(asWho("admin"), "mission", { text: "After approval" }, 1), /profile_locked/, "admin edit after approval");
    await putFile(sys, "wjsLeader", `${ORG.WJS}/late.pdf`);
    await refused(q("select public.add_org_document($1, $2, 'Late', null)", [ORG.WJS, `${ORG.WJS}/late.pdf`]), /profile_locked/, "upload after approval");
    await refused(q(`insert into storage.objects (bucket_id, name, owner_id, metadata) values ('org-documents', $1, $2, '{}')`,
      [`${ORG.WJS}/late2.pdf`, authId(PERSON.wjsLeader)]), /row-level security|42501/, "bucket upload after approval");
    await q("select public.unlock_report_section($1, 2026, 'organization')", [ORG.WJS]);
    await save(q, "mission", { text: "After unlock" }, 1);
    // Approved but never submitted: once the deadline passes, the profile opens again (code review fix).
    await q("select public.approve_report_section($1, 2026, 'organization')", [ORG.WJS]);
    await refused(save(q, "mission", { text: "Locked" }, 2), /profile_locked/, "locked while open");
    await sys(`update report_years set opens_at = now() - interval '30 days', deadline_at = now() - interval '1 minute' where year = 2026`);
    await save(q, "mission", { text: "After the deadline" }, 2);
  });
});

test("B.6: submit freezes a copy; later edits leave it; reopen shows the live profile; finals use the copy", async () => {
  await as(db, "wjsLeader", async (q, sys) => {
    await openYear(sys);
    await save(q, "mission", { doc: doc("Frozen mission") });
    await save(q, "privacy", { text: "Sample privacy" });
    await save(q, "ai", { text: "Sample AI" });
    await save(q, "channels", { channels: ["mailchimp", "facebook_messenger"] });
    await putFile(sys, "wjsLeader", `${ORG.WJS}/b.pdf`);
    await q("select public.add_org_document($1, $2, 'Bylaws', null)", [ORG.WJS, `${ORG.WJS}/b.pdf`]);
    // Approve every section directly as the owner (the question sections are tested elsewhere), then this one.
    await sys(`select app.annual_report_row($1, 2026)`, [ORG.WJS]);
    await sys(`insert into report_section_approvals (report_id, organization_id, section, approved, approved_by, approved_at)
      select r.id, r.organization_id, s, true, $2, now() from annual_reports r, unnest(array['data_tracking', 'compliance',
      'reflection', 'financial_compliance', 'financial_planning', 'photos']) s where r.organization_id = $1 and r.year = 2026`,
      [ORG.WJS, PERSON.wjsLeader]);
    await refused(q("select public.submit_annual_report($1, 2026)", [ORG.WJS]), /sections_not_approved/, "organization not approved");
    await q("select public.approve_report_section($1, 2026, 'organization')", [ORG.WJS]);
    await q("select public.submit_annual_report($1, 2026)", [ORG.WJS]);
    const snap = async () => (await q("select organization_snapshot s from annual_reports where organization_id = $1 and year = 2026", [ORG.WJS])).rows[0].s;
    let s = await snap();
    assert.equal(s.mission.text, "Frozen mission");
    assert.deepEqual(s.channels, ["facebook_messenger", "mailchimp"]);
    assert.deepEqual(s.documents.map((d) => [d.name, d.version]), [["Bylaws", 1]]);
    // After submit the profile can change again (the next year's profile), and the copy stays.
    await save(q, "mission", { text: "Next year's mission" }, 1);
    s = await snap();
    assert.equal(s.mission.text, "Frozen mission");
    // Finalizing uses the copy.
    await sys(`update report_years set finalized_on = '2026-01-01' where year = 2026`);
    await asWho("admin")("select public.finalize_annual_report($1, 2026, null)", [ORG.WJS]);
    const fin = (await q("select snapshot from annual_finals where organization_id = $1", [ORG.WJS])).rows[0].snapshot;
    assert.equal(fin.profile.mission.text, "Frozen mission");
    // Reopen clears the copy, so the report shows the live profile again.
    await asWho("admin")("select public.reopen_annual_report($1, 2026, 'Sample correction')", [ORG.WJS]);
    assert.equal(await snap(), null);
  });
});

// The finance form links moved to the Finance forms page in Step 15: tests/db/finance-forms.test.mjs.

test("View as stays read-only on the new tables", async () => {
  const t = await db.query(`select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname in ('org_profiles', 'org_profile_history', 'org_documents', 'finance_form_links')
      and exists (select 1 from pg_trigger g where g.tgrelid = c.oid and g.tgname = 'zz_view_as_guard')`);
  assert.equal(t.rows.length, 4);
});
