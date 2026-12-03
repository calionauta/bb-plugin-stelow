/**
 * The record grammar: one file's text becomes one record or one refusal.
 *
 * Every assertion below is an observable output (a parsed record, or a refusal's
 * field/value/door). Nothing here pins source text: a green string pin proves a
 * string exists, not that a record parsed. Each test names the hand-mutation it
 * catches, per the scope contract's M-list — a test that would stay green on a
 * broken grammar is worse than no test, because it certifies the break.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { parseSettledDecision } from "../lib/settled-decisions.mjs";
import { isDecisionId } from "../lib/decision-receipts.mjs";

const FIXTURES = "tests/fixtures/decisions";

function parseFixture(name) {
  const path = `${FIXTURES}/${name}`;
  return parseSettledDecision(readFileSync(path, "utf8"), path);
}

function recordOf(name) {
  const parsed = parseFixture(name);
  assert.ok("record" in parsed, `${name} must parse to a record, not ${JSON.stringify(parsed)}`);
  return parsed.record;
}

function refusalOf(name) {
  const parsed = parseFixture(name);
  assert.ok("refusal" in parsed, `${name} must be refused, not ${JSON.stringify(parsed)}`);
  return parsed.refusal;
}

function frontmatter(fields) {
  return `---\n${Object.entries(fields)
    .map(([key, value]) => `${key}: ${value}`)
    .join("\n")}\n---\n\nbody\n`;
}

test("the committed fixture corpus parses to the rows the grammar promises", () => {
  // M1 (status filter lives in the fold, not here): parsing must not drop a
  // retired record — this module answers "is this a record", not "is it in force".
  const active = recordOf("active.md");
  assert.equal(active.id, "panel-reads-committed-records");
  assert.equal(active.status, "active");
  assert.equal(active.author, "deploy");
  assert.equal(active.date, "2026-10-28");
  assert.deepEqual(active.supersedes, ["panel-reads-any-decision-file"]);

  assert.equal(recordOf("superseded.md").status, "superseded");
  assert.equal(recordOf("withdrawn.md").status, "withdrawn");
  assert.equal(recordOf("dangling-edge.md").id, "dangling-edge-record");
});

test("quoted scalars lose exactly one pair of quotes", () => {
  const record = recordOf("quoted.md");
  assert.equal(record.id, "quoted-scalars");
  assert.equal(record.title, "Quoted values lose exactly one pair of quotes");
  assert.equal(record.author, "deploy");
  assert.equal(record.date, "2026-10-24");
});

test("a multi-line supersedes list yields one item per entry", () => {
  assert.deepEqual(recordOf("multi-line-list.md").supersedes, [
    "panel-reads-any-decision-file",
    "panel-shows-uncommitted-records",
  ]);
});

test("a record with no author is refused with field, value, reason and door", () => {
  const refusal = refusalOf("missing-author.md");
  assert.equal(refusal.field, "author");
  assert.equal(refusal.value, null);
  assert.ok(refusal.reason.length > 0);
  assert.match(refusal.door, /author/);
  assert.deepEqual(refusal.files, [`${FIXTURES}/missing-author.md`]);
});

test("an id outside the shipped character class is refused, never coerced", () => {
  // M2: a parser that slugifies the id instead of refusing would pass a
  // "returns a record" test and lose the id the record was written with.
  const parsed = parseSettledDecision(
    frontmatter({ id: "has spaces", title: "T", status: "active", author: "a", date: "2026-10-01" }),
    "docs/settled/bad-id.md",
  );
  assert.ok("refusal" in parsed);
  assert.equal(parsed.refusal.field, "id");
  assert.equal(parsed.refusal.value, "has spaces");
});

test("a title longer than 140 characters is refused rather than truncated", () => {
  const title = "x".repeat(141);
  const parsed = parseSettledDecision(
    frontmatter({ id: "long-title", title, status: "active", author: "a", date: "2026-10-01" }),
    "docs/settled/long.md",
  );
  assert.ok("refusal" in parsed, "a 141-character title must not become a record");
  assert.equal(parsed.refusal.field, "title");
  assert.equal(parsed.refusal.value, title, "the refusal carries the full value, not a truncated one");
});

test("a date that is not a real calendar date is refused", () => {
  for (const date of ["2026-02-30", "2026-13-01", "28-10-2026", "2026-1-1"]) {
    const parsed = parseSettledDecision(
      frontmatter({ id: "bad-date", title: "T", status: "active", author: "a", date }),
      "docs/settled/date.md",
    );
    assert.ok("refusal" in parsed, `${date} must be refused`);
    assert.equal(parsed.refusal.field, "date");
  }
});

test("an unknown status is refused and each of the three allowed statuses is accepted", () => {
  const unknown = parseSettledDecision(
    frontmatter({ id: "s", title: "T", status: "archived", author: "a", date: "2026-10-01" }),
    "docs/settled/s.md",
  );
  assert.ok("refusal" in unknown);
  assert.equal(unknown.refusal.field, "status");

  for (const status of ["active", "superseded", "withdrawn"]) {
    const parsed = parseSettledDecision(
      frontmatter({ id: "s", title: "T", status, author: "a", date: "2026-10-01" }),
      "docs/settled/s.md",
    );
    assert.ok("record" in parsed, `${status} is an allowed status`);
    assert.equal(parsed.record.status, status);
  }
});

test("an unknown extra key is tolerated and ignored, never rejected", () => {
  const parsed = parseSettledDecision(
    frontmatter({
      id: "extra",
      title: "T",
      status: "active",
      author: "a",
      date: "2026-10-01",
      confidence: "high",
      notes: "a person typed this",
    }),
    "docs/settled/extra.md",
  );
  assert.ok("record" in parsed);
  assert.equal(parsed.record.id, "extra");
});

test("a list that mixes indentation inside one key is refused", () => {
  const text = [
    "---",
    "id: mixed",
    "title: T",
    "status: active",
    "author: a",
    "date: 2026-10-01",
    "supersedes:",
    "- one",
    "  - two",
    "---",
    "",
  ].join("\n");
  const parsed = parseSettledDecision(text, "docs/settled/mixed.md");
  assert.ok("refusal" in parsed, "mixed indentation must refuse rather than guess");
  assert.equal(parsed.refusal.field, "supersedes");
});

test("a file with no frontmatter block is refused with a door", () => {
  const parsed = parseSettledDecision("just prose, no block\n", "docs/settled/plain.md");
  assert.ok("refusal" in parsed);
  assert.equal(parsed.refusal.field, "frontmatter");
  assert.ok(parsed.refusal.door.length > 0);
});

test("the id predicate is the receipts module's rule, not a second copy", () => {
  assert.equal(isDecisionId("panel-reads-committed-records"), true);
  assert.equal(isDecisionId("has spaces"), false);
  assert.equal(isDecisionId("x".repeat(81)), false);
  assert.equal(isDecisionId(""), false);
  assert.equal(isDecisionId(null), false);
});

test("a list field written as a scalar is refused, not silently reshaped", () => {
  // The one silent reshape the parser used to allow: `supersedes: old-id` became
  // [] and the record stayed live, so two contradictory decisions could both be
  // in force with no refusal anywhere.
  const parsed = parseSettledDecision(
    frontmatter({ id: "s", title: "T", status: "active", author: "a", date: "2026-10-01", supersedes: "old-id" }),
    "docs/settled/s.md",
  );
  assert.ok("refusal" in parsed, "a scalar where a list belongs is a refusal");
  assert.equal(parsed.refusal.field, "supersedes");
  assert.equal(parsed.refusal.value, "old-id");
});

test("a repeated list key is refused rather than dropping the first set of items", () => {
  const text = [
    "---",
    "id: twice",
    "title: T",
    "status: active",
    "author: a",
    "date: 2026-10-01",
    "supersedes:",
    "  - one",
    "supersedes:",
    "  - two",
    "---",
    "",
  ].join("\n");
  const parsed = parseSettledDecision(text, "docs/settled/twice.md");
  assert.ok("refusal" in parsed, "the second key would otherwise overwrite the first");
  assert.equal(parsed.refusal.field, "supersedes");
});
