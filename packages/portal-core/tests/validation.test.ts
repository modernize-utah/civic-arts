// Tests for the server-action input helpers in src/validation.ts.
import assert from "node:assert/strict";
import { test } from "node:test";
import { z } from "zod";
import { formText, isUuid, parseForm, uuid } from "../src/validation";

test("ids are any 8-4-4-4-12 hex value, in either case", () => {
  for (const good of ["44444444-4444-4444-8444-444444444441", "ABCDEF01-2345-6789-abcd-ef0123456789", "00000000-0000-0000-0000-000000000000"]) {
    assert.equal(isUuid(good), true, good);
    assert.equal(uuid.safeParse(good).success, true, good);
  }
  for (const bad of ["", "not-a-uuid", "44444444-4444-4444-8444-44444444444", " 44444444-4444-4444-8444-444444444441", null, 7]) {
    assert.equal(isUuid(bad), false, String(bad));
  }
});

test("formText trims, and reads a missing field as empty", () => {
  const form = new FormData();
  form.set("name", "  Ballet West  ");
  assert.equal(formText(form, "name"), "Ballet West");
  assert.equal(formText(form, "missing"), "");
});

test("parseForm validates a post and keeps the last of repeated keys", () => {
  const schema = z.object({ org: uuid, note: z.string().max(5) });
  const form = new FormData();
  form.append("org", "bad");
  form.append("org", "44444444-4444-4444-8444-444444444441");
  form.set("note", "short");
  assert.deepEqual(parseForm(schema, form).data, { org: "44444444-4444-4444-8444-444444444441", note: "short" });
  form.set("note", "far too long");
  assert.equal(parseForm(schema, form).success, false);
});
