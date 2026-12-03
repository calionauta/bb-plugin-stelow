/**
 * The corpus fold: parsed files plus a commit become exactly one state.
 *
 * This module decides what is in force, so its tests are written against the
 * four states and the defect levels rather than against a happy path. Each case
 * names the hand-mutation it catches; the two that matter most are the ones that
 * would make the panel LIE: an all-superseded corpus rendering as `refused`, and
 * a status filter that lets an edge retire a live decision.
 */
import assert from "node:assert/strict";
import test from "node:test";

import { foldSettledDecisions } from "../lib/settled-decisions-corpus.mjs";

const HEAD = "a".repeat(40);

function record(id, { status = "active", date = "2026-10-01", title = `title ${id}`, supersedes = [] } = {}) {
  return {
    path: `docs/settled/${id}-${date}.md`,
    record: { id, title, status, author: "deploy", date, supersedes, path: `docs/settled/${id}-${date}.md` },
  };
}

function refusalEntry(path) {
  return {
    path,
    refusal: { kind: "file", files: [path], field: "author", value: null, reason: "missing author", door: "add one" },
  };
}

function fold(entries, extra = {}) {
  return foldSettledDecisions({ entries, commit: HEAD, ...extra });
}

test("only an active record is in force; one it supersedes is absent", () => {
  // M1: removing the status filter would return both rows and fail here.
  const out = fold([record("a"), record("b", { status: "superseded" })]);
  assert.equal(out.state, "populated");
  assert.deepEqual(out.records.map((row) => row.id), ["a"]);
});

test("status alone decides: a superseded record no edge names is still absent", () => {
  // M2: making `supersedes` authoritative instead of `status` would show `b`.
  const out = fold([record("a"), record("b", { status: "superseded" })]);
  assert.deepEqual(out.records.map((row) => row.id), ["a"]);
});

test("an active record an edge names stays visible, with a record-level refusal", () => {
  const out = fold([record("a"), record("b", { supersedes: ["a"] })]);
  assert.deepEqual(out.records.map((row) => row.id).sort(), ["a", "b"]);
  const conflicts = out.refusals.filter((refusal) => refusal.kind === "record");
  assert.equal(conflicts.length, 1);
  assert.equal(conflicts[0].value, "a");
  assert.ok(conflicts[0].files.length >= 2, "a standing conflict names the record and the edge that names it");
});

test("a dangling supersedes item keeps the record and is refused at record level", () => {
  // M3: dropping the record on a dangling edge would hide a live decision.
  const out = fold([record("a", { supersedes: ["never-written"] })]);
  assert.equal(out.state, "populated");
  assert.deepEqual(out.records.map((row) => row.id), ["a"]);
  const dangling = out.refusals.find((refusal) => refusal.value === "never-written");
  assert.ok(dangling, "the dangling item is refused");
  assert.equal(dangling.kind, "record");
});

test("an all-superseded corpus is empty, not refused, and says how many it retired", () => {
  // M5: the precedence bug the alignment found — `refused` here would tell a
  // reader the corpus was broken when it was simply retired.
  const out = fold([record("a", { status: "superseded" }), record("b", { status: "withdrawn" })]);
  assert.equal(out.state, "empty");
  assert.equal(out.retired, 2, "the empty member carries the retired count, or 'nothing is committed' is a lie");
});

test("a corpus with no record at all retires nothing", () => {
  // The other side of the same count: `retired: 0` is what makes the plain
  // "no settled decision is committed" copy true rather than merely default.
  assert.equal(fold([]).retired, 0);
});

test("the retired count rides on populated too, and counts decisions rather than files", () => {
  // A byte-identical duplicate is one decision written twice; counting files
  // would report a retirement that never happened.
  const out = fold([
    record("a"),
    record("b", { status: "superseded" }),
    record("b", { status: "superseded" }),
  ]);
  assert.equal(out.state, "populated");
  assert.deepEqual(out.records.map((row) => row.id), ["a"]);
  assert.equal(out.retired, 1, "two copies of one retired decision retire one decision");
  assert.deepEqual(out.refusals, [], "equal copies are not a disagreement");
});

test("every file refused is refused, and refused is never a second name for empty", () => {
  const refused = fold([refusalEntry("docs/settled/x.md")]);
  const empty = fold([]);
  assert.equal(refused.state, "refused");
  assert.equal(empty.state, "empty");
  assert.notDeepEqual(refused, empty);
});

test("a populated corpus may carry refusals above its rows", () => {
  const out = fold([record("a"), refusalEntry("docs/settled/broken.md")]);
  assert.equal(out.state, "populated");
  assert.equal(out.records.length, 1);
  assert.equal(out.refusals.length, 1);
});

test("two copies of one id disagreeing resolve by precedence and name both files", () => {
  const out = fold([
    record("dup", { date: "2026-10-25", title: "first" }),
    record("dup", { date: "2026-10-26", title: "second" }),
  ]);
  assert.equal(out.records.length, 1);
  assert.equal(out.records[0].title, "second", "the newest date wins");
  const corpus = out.refusals.find((refusal) => refusal.kind === "corpus");
  assert.ok(corpus);
  assert.equal(corpus.files.length, 2, "the refusal names both files");
});

test("an active copy beats a retired copy of the same id", () => {
  const out = fold([
    record("dup", { status: "superseded", date: "2026-10-27", title: "retired" }),
    record("dup", { status: "active", date: "2026-10-01", title: "live" }),
  ]);
  assert.equal(out.records.length, 1);
  assert.equal(out.records[0].title, "live");
});

test("byte-equal copies collapse silently", () => {
  const a = record("dup", { date: "2026-10-25" });
  const b = record("dup", { date: "2026-10-25" });
  b.path = "docs/settled/copy.md";
  b.record = { ...b.record, path: "docs/settled/copy.md" };
  const out = fold([a, b]);
  assert.equal(out.records.length, 1);
  assert.deepEqual(out.refusals, []);
});

test("rows are ordered newest date first, then id, capped with a remaining count", () => {
  const entries = [];
  for (let index = 0; index < 30; index += 1) {
    const date = `2026-09-${String(index % 28 + 1).padStart(2, "0")}`;
    entries.push(record(`r${String(index).padStart(2, "0")}`, { date }));
  }
  const out = fold(entries);
  const dates = out.records.map((row) => row.date);
  assert.deepEqual(dates, [...dates].sort().reverse(), "dates descend");
  assert.equal(out.records.length, 25, "capped at 25");
  assert.equal(out.remaining, 5, "the remainder is a number, not a parsed sentence");
});

test("every row carries the commit it was read at", () => {
  // M7: dropping the per-row head loses the proof a row is quoted with.
  const out = fold([record("a")]);
  assert.equal(out.records[0].head, HEAD);
});

test("the recorded commit is reported beside the commit actually read", () => {
  const recorded = "b".repeat(40);
  const same = fold([record("a")], { recordedCommit: HEAD });
  assert.equal(same.recordedHead, HEAD);
  const branch = fold([record("a")], { recordedCommit: recorded });
  assert.equal(branch.head, HEAD);
  assert.equal(branch.recordedHead, recorded);
  assert.notEqual(branch.head, branch.recordedHead);
});
