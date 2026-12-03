/**
 * The committed corpus this repository ships, asserted on the corpus and not on
 * the panel.
 *
 * Without it, `docs/settled/` is a folder someone may empty in a tidy-up with
 * every settled-decisions test still green, because those tests run against
 * fixtures. The check is the one the feature makes about absence: the retired
 * record must be provably gone from the folded set, not merely unrendered.
 */
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { foldSettledDecisions } from "../lib/settled-decisions-corpus.mjs";
import { parseSettledDecision } from "../lib/settled-decisions.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = join(root, "docs/settled");

function committedEntries() {
  const files = readdirSync(dir).filter((file) => file.endsWith(".md"));
  assert.ok(files.length > 0, "docs/settled/ ships at least one record");
  return files.map((file) => {
    const path = `docs/settled/${file}`;
    const parsed = parseSettledDecision(readFileSync(join(dir, file), "utf8"), path);
    assert.equal(parsed.refusal, undefined, `${path} parses as a record: ${parsed.refusal?.reason ?? ""}`);
    return { path, record: parsed.record };
  });
}

test("the repository commits one active decision and the one it supersedes", () => {
  const entries = committedEntries();
  const statuses = entries.map((entry) => entry.record.status);
  assert.ok(statuses.includes("active"), "an active record is committed, so the view is not empty by default");
  assert.ok(statuses.includes("superseded"), "a superseded record is committed, so the retirement is visible");

  const read = foldSettledDecisions({ entries, commit: "a".repeat(40) });
  assert.equal(read.state, "populated");
  const ids = read.records.map((row) => row.id);
  const retired = entries.filter((entry) => entry.record.status === "superseded").map((entry) => entry.record.id);
  assert.deepEqual(
    ids.filter((id) => retired.includes(id)),
    [],
    "a superseded id appears in zero rows of the current set",
  );
  const edges = entries.flatMap((entry) => entry.record.supersedes);
  assert.deepEqual(read.refusals, [], "the shipped corpus is defect-free, so no refusal is rendered");
  assert.ok(edges.length > 0, "the active record names the decision it replaces, so the example shows the edge");
  // The worked example has to show the count too, or a reader copying it learns
  // only half the rule: the retired record is not merely absent, it is counted.
  assert.equal(read.retired, retired.length, "the shipped corpus counts exactly the records it retired");
});

test("docs/README.md names the folder, so the corpus is findable", () => {
  const readme = readFileSync(join(root, "docs/README.md"), "utf8");
  assert.match(readme, /`settled\/\*\.md`/, "the docs index lists docs/settled/");
});
