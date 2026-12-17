// Step 13: Organization profile rules shared by the browser and the server. Made-up samples only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { APPROVED_CHANNELS, AVOIDED_CHANNELS, docTypeOf, embedUrl, FORM_URL, needsFollowUp, signatureMatches } from "@mc/portal-core/annual/org-profile";

const PDF = "application/pdf";
const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

test("A.4: the fixed channel lists match the database keys", () => {
  assert.deepEqual([...APPROVED_CHANNELS, ...AVOIDED_CHANNELS].map((c) => c.key),
    ["band_app", "google_chat", "caswj_email", "google_meet", "mailchimp", "facebook_messenger", "personal_email"]);
});

test("A.4: an avoided channel or Other needs CASWJ's follow-up; approved channels do not", () => {
  assert.equal(needsFollowUp(["band_app", "mailchimp"], null), false);
  assert.equal(needsFollowUp(["band_app", "personal_email"], null), true);
  assert.equal(needsFollowUp([], "Sample app"), true);
  assert.equal(needsFollowUp([], "   "), false);
});

test("B.2: a file's first bytes must match its type (a renamed file is refused)", () => {
  const bytes = (s: string) => new Uint8Array([...s].map((c) => c.charCodeAt(0)));
  assert.equal(signatureMatches(PDF, bytes("%PDF-1.7")), true);
  assert.equal(signatureMatches(PDF, bytes("MZ\x90\x00")), false, ".exe renamed to .pdf");
  assert.equal(signatureMatches(DOCX, new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0, 0])), true);
  assert.equal(signatureMatches(DOCX, bytes("%PDF-1.7")), false);
  assert.equal(signatureMatches("application/msword", bytes("%PDF-")), false, "old .doc is not allowed");
  assert.equal(docTypeOf({ type: "", name: "Bylaws.DOCX" }), DOCX);
  assert.equal(docTypeOf({ type: "", name: "bylaws.doc" }), "");
});

test("C.2: finance forms are Google Forms only, shown with embedded=true", () => {
  assert.equal(FORM_URL.test("https://docs.google.com/forms/d/e/sample/viewform"), true);
  assert.equal(FORM_URL.test("https://example.com/forms/x"), false);
  assert.equal(FORM_URL.test("http://docs.google.com/forms/d/e/x/viewform"), false);
  assert.equal(embedUrl("https://docs.google.com/forms/d/e/sample/viewform?usp=sf_link"),
    "https://docs.google.com/forms/d/e/sample/viewform?usp=sf_link&embedded=true");
});
