// Step 18 (docs/tasks/task-18-report-run-through-criteria.md, docs/phase-4-review.md): the small fixes found in the
// annual report run-through, shipped as 0.37.1.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { endSentence } from "@mc/portal-core/annual/format";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");

test("problem 5: a typed reason ends with exactly one stop", () => {
  assert.equal(endSentence("the Board corrected the funding percentage from 95 to 90."), "the Board corrected the funding percentage from 95 to 90.");
  assert.equal(endSentence("the Board corrected the funding  "), "the Board corrected the funding.");
  assert.equal(endSentence("Was it right?"), "Was it right?");
  assert.equal(endSentence("Yes!"), "Yes!");
  assert.match(read("app/(portal)/board/results/ResultsBody.tsx"), /Reason: \$\{endSentence\(f\.reason\)\}/);
});

test("problem 3: report screens refresh before redirecting back to an #anchor", () => {
  const helper = read("../../packages/portal-core/src/fresh-redirect.ts");
  assert.match(helper, /refresh\(\);\s*redirect\(url\);/, "refresh first, then redirect");
  for (const file of ["app/(portal)/annual/actions.ts", "app/(portal)/review/actions.ts", "app/(portal)/board/actions.ts", "app/(portal)/checkins/actions.ts"]) {
    const src = read(file);
    assert.match(src, /import \{ redirectFresh \} from "@mc\/portal-core\/fresh-redirect";/, file);
    // Every redirect whose address has a "#" goes through redirectFresh.
    const plain = [...src.matchAll(/(?<![A-Za-z])redirect\(`[^`]*#[^`]*`\)/g)].map((m) => m[0]);
    assert.deepEqual(plain, [], `${file} still has a plain redirect to an #anchor`);
  }
});

test("problem 2: the confirm steps move keyboard focus to the question and back to the button on Cancel", () => {
  for (const file of ["components/ApproveSection.tsx", "components/ConfirmSubmit.tsx"]) {
    const src = read(file);
    assert.match(src, /if \(confirming\) (question|promptRef)\.current\?\.focus\(\);/, `${file}: focus on open`);
    assert.match(src, /opener\.current\?\.focus\(\);/, `${file}: focus back after Cancel`);
    assert.ok((src.match(/ref=\{(question|promptRef)\} tabIndex=\{-1\}/g) ?? []).length >= 1, `${file}: the question can take focus`);
    assert.ok((src.match(/ref=\{opener\}/g) ?? []).length >= 1, `${file}: the opening button is remembered`);
    assert.doesNotMatch(src, /onClick=\{\(\) => setConfirming\((null|false)\)\}>Cancel/, `${file}: Cancel returns focus`);
  }
  // ConfirmSubmit: with unanswered items, focus starts on the list's first line so it is read before the question.
  assert.match(read("components/ConfirmSubmit.tsx"), /<p ref=\{promptRef\} tabIndex=\{-1\}>\{missing\.length === 1/);
  // ApproveSection has two confirm steps (approve and unlock) and two opening buttons.
  const approve = read("components/ApproveSection.tsx");
  assert.equal((approve.match(/ref=\{question\} tabIndex=\{-1\}/g) ?? []).length, 2);
  assert.equal((approve.match(/ref=\{opener\}/g) ?? []).length, 2);
});

test("problem 1: an annual answer that turns filled or empty fetches the report page again", () => {
  const src = read("components/AnswerField.tsx");
  assert.match(src, /import \{ useRouter \} from "next\/navigation";/);
  assert.match(src, /const flipped = kind === "annual" && lastFilled\.current !== null && lastFilled\.current !== filled;/);
  assert.match(src, /lastFilled\.current = filled;/);
  // The refresh waits until the save's own request has settled (one started inside it was cancelled on dev).
  assert.match(src, /refreshTimer\.current = setTimeout\(\(\) => router\.refresh\(\), 500\);/);
  // A quick second save must not cancel it: the timer is cleared only on unmount or by a newer flip.
  assert.match(src, /useEffect\(\(\) => \(\) => clearTimeout\(refreshTimer\.current\), \[\]\);/);
  assert.doesNotMatch(src, /return \(\) => clearTimeout\(t\);/);
});
