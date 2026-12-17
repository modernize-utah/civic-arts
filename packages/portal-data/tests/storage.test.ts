// Tests for upload tokens and storage paths in src/storage.ts.
import assert from "node:assert/strict";
import { test } from "node:test";
import { isSafeStoragePath, signUploadToken, verifyUploadToken } from "../src/storage";

const now = Date.UTC(2026, 11, 15, 12, 0, 0);

test("a token is good for exactly the bucket and path it was signed for", () => {
  const token = signUploadToken("org-documents", "o1/budget.pdf", now);
  assert.equal(verifyUploadToken("org-documents", "o1/budget.pdf", token, now), true);
  assert.equal(verifyUploadToken("org-documents", "o2/budget.pdf", token, now), false);
  assert.equal(verifyUploadToken("report-photos", "o1/budget.pdf", token, now), false);
});

test("a token lasts ten minutes", () => {
  const token = signUploadToken("org-documents", "o1/a.pdf", now);
  assert.equal(verifyUploadToken("org-documents", "o1/a.pdf", token, now + 10 * 60_000), true);
  assert.equal(verifyUploadToken("org-documents", "o1/a.pdf", token, now + 10 * 60_000 + 1000), false);
});

test("a changed expiry or signature, or a malformed token, is refused", () => {
  const [expires, signature] = signUploadToken("org-documents", "o1/a.pdf", now).split(".");
  for (const bad of [`${Number(expires) + 3600}.${signature}`, `${expires}.${signature.slice(1)}x`, `${expires}.`, "nonsense", ""]) {
    assert.equal(verifyUploadToken("org-documents", "o1/a.pdf", bad, now), false, bad);
  }
});

test("storage paths are relative, plain, and cannot climb out of their bucket", () => {
  for (const good of ["o1/budget.pdf", "o1/2026/photo_1-final.jpg"]) assert.equal(isSafeStoragePath(good), true, good);
  for (const bad of ["/o1/a.pdf", "../o2/a.pdf", "o1/../o2/a.pdf", "o1//a.pdf", ".hidden", "o1/a b.pdf", "o1/a.pdf?x=1", `o1/${"a".repeat(301)}`]) {
    assert.equal(isSafeStoragePath(bad), false, bad);
  }
});
