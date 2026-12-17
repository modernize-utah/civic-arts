// Task 6: reading and checking a contact CSV before it reaches the database (criteria 7 and 10).
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  checkMapping,
  guessMapping,
  mapRows,
  MAX_BYTES,
  parseCsv,
  readContactFile,
  youthColumns,
} from "@mc/portal-core/imports/csv";
import { rowStatus, sourceText } from "@mc/portal-core/imports/format";

const read = (text: string, name = "contacts.csv", type = "text/csv") =>
  readContactFile(name, type, new TextEncoder().encode(text).length, text);

test("parses quotes, commas, doubled quotes, CRLF, and a byte-order mark", () => {
  assert.deepEqual(parseCsv('﻿Name,Note\r\n"Sample, Usher","She said ""hi"""\r\nB,\n'), [
    ["Name", "Note"],
    ["Sample, Usher", 'She said "hi"'],
    ["B", ""],
  ]);
  assert.deepEqual(parseCsv('a,"line one\nline two"'), [["a", "line one\nline two"]]);
  assert.equal(parseCsv('a,"never closed'), null);
});

test("10. wrong, empty, headless, oversized, and long files are refused with a reason", () => {
  assert.deepEqual(read("Name\nA", "contacts.xlsx"), { ok: false, problem: "not-csv" });
  assert.deepEqual(read("Name\nA", "contacts.csv", "application/pdf"), { ok: false, problem: "not-csv" });
  assert.deepEqual(read("PK\u0003\u0004\u0000\u0000binary"), { ok: false, problem: "not-csv" });
  assert.deepEqual(read(""), { ok: false, problem: "empty" });
  assert.deepEqual(read(" \n \n"), { ok: false, problem: "empty" });
  assert.deepEqual(read("Name,Email\n"), { ok: false, problem: "no-heading" });
  assert.deepEqual(read(",,\nA,b@example.com"), { ok: false, problem: "no-heading" });
  assert.deepEqual(readContactFile("big.csv", "text/csv", MAX_BYTES + 1, "Name\nA"), { ok: false, problem: "too-big" });
  const many = "Name\n" + Array.from({ length: 2001 }, (_, i) => `Sample ${i}`).join("\n");
  assert.deepEqual(read(many), { ok: false, problem: "too-many-rows" });
  assert.equal(read("Name\n" + Array.from({ length: 2000 }, (_, i) => `Sample ${i}`).join("\n")).ok, true);
  assert.deepEqual(read('Name\n"Sample'), { ok: false, problem: "bad-quotes" });
});

test("7. columns that look like youth data refuse the whole file, even if unused", () => {
  assert.deepEqual(youthColumns(["Name", "Date of Birth", "Age", "Grade", "School", "Guardian name", "Student ID", "DOB"]), [
    "Date of Birth",
    "Age",
    "Grade",
    "School",
    "Guardian name",
    "Student ID",
    "DOB",
  ]);
  // Ordinary headings with those letters inside other words are fine.
  assert.deepEqual(youthColumns(["Name", "Stage name", "Manager", "Category", "Page", "Agency", "Upgrade"]), []);
  const r = read("Name,Email,Birthday\nSample,a@example.com,2015-01-01");
  assert.deepEqual(r, { ok: false, problem: "youth-columns", columns: ["Birthday"] });
});

test("row numbers match the spreadsheet and blank lines are left out", () => {
  const r = read("Name,Email\nSample A,a@example.com\n\nSample B,b@example.com\n");
  assert.ok(r.ok);
  assert.deepEqual(r.rowNumbers, [2, 4]);
});

test("2. the mapping guess, first and last names joined, and unused columns dropped", () => {
  const headings = ["First Name", "Last Name", "E-mail", "Phone Number", "City", "Type", "Notes"];
  const m = guessMapping(headings);
  assert.deepEqual(m, ["name", "name", "email", "phone", "city_of_residence", "category", ""]);
  assert.equal(checkMapping(m), null);
  const rows = mapRows([["Sample", "Usher", " u@example.com ", "", "West Jordan", "volunteer", "secret note"]], [2], m);
  assert.deepEqual(rows, [
    { row_number: 2, name: "Sample Usher", email: "u@example.com", city_of_residence: "West Jordan", category: "volunteer" },
  ]);
  assert.equal(checkMapping(["", "email"]), "no-name");
  assert.equal(checkMapping(["name", "email", "email"]), "field-twice");
  // Only the first Email-looking column is guessed.
  assert.deepEqual(guessMapping(["Name", "Email", "Email"]), ["name", "email", ""]);
});

test("row results are worded for the state of the import, and sources name file, date, and who", () => {
  assert.equal(rowStatus("ok", "previewed").label, "Ready");
  assert.equal(rowStatus("ok", "failed").label, "Not added");
  assert.equal(rowStatus("added", "committed").label, "Added");
  assert.equal(rowStatus("error", "previewed").label, "Problem, not added");
  assert.equal(
    sourceText({ source_file: "wjs.csv", source_at: "2026-11-05T20:00:00Z", created_at: "2026-11-05T20:00:00Z", added_by: "Sample Admin" }),
    "wjs.csv, Nov 5, 2026 by Sample Admin",
  );
  assert.equal(
    sourceText({ source_file: null, source_at: null, created_at: "2026-11-04T20:00:00Z", added_by: null }),
    "Added directly, Nov 4, 2026",
  );
});
