/**
 * The boundaries this reader promises, proven against real git.
 *
 * Four claims are load-bearing and each one fails silently if broken: that the
 * read is scoped to docs/settled/ (never .stelow/), that it is commit-addressed
 * (an uncommitted file is not a record), that the repository path is an
 * argument (so a second repository can be read without editing code), and that
 * there is no cache inside the read (reopening is the refresh). The last case
 * proves the read writes nothing.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { readSettledDecisionsAt } from "../server/runtime/settled-decisions-read.ts";

function git(cwd, args) {
  return execFileSync("git", args, { cwd, encoding: "utf8" });
}

function repo() {
  const dir = mkdtempSync(join(tmpdir(), "settled-bounds-"));
  git(dir, ["init", "-q"]);
  git(dir, ["config", "user.email", "test@example.com"]);
  git(dir, ["config", "user.name", "Test"]);
  writeFileSync(join(dir, "README.md"), "base\n");
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-q", "-m", "base"]);
  return dir;
}

const RECORD = (id) => `---
id: ${id}
title: ${id} title
status: active
author: deploy
date: 2026-10-28
---

body
`;

function write(dir, path, body) {
  const full = join(dir, path);
  mkdirSync(join(full, ".."), { recursive: true });
  writeFileSync(full, body);
}

function commit(dir, message) {
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-q", "-m", message]);
  return git(dir, ["rev-parse", "HEAD"]).trim();
}

test("a record committed under .stelow/ is never returned", async () => {
  const dir = repo();
  write(dir, "docs/settled/live.md", RECORD("live-decision"));
  write(dir, ".stelow/2026-10-10/card/records/hidden.md", RECORD("hidden-decision"));
  commit(dir, "one record and one gitignored store file");

  const out = await readSettledDecisionsAt({ repoPath: dir });
  assert.equal(out.state, "populated");
  assert.deepEqual(out.records.map((row) => row.id), ["live-decision"]);
  assert.ok(
    JSON.stringify(out).indexOf("hidden-decision") === -1,
    "no part of the response may mention a .stelow/ record",
  );
});

test("an uncommitted file under docs/settled/ is not a record", async () => {
  const dir = repo();
  write(dir, "docs/settled/committed.md", RECORD("committed-decision"));
  commit(dir, "the committed one");
  write(dir, "docs/settled/uncommitted.md", RECORD("uncommitted-decision"));

  const out = await readSettledDecisionsAt({ repoPath: dir });
  assert.deepEqual(out.records.map((row) => row.id), ["committed-decision"]);
});

test("the repository path is an argument, so a second repository reads on its own", async () => {
  const first = repo();
  write(first, "docs/settled/a.md", RECORD("first-decision"));
  commit(first, "first repo");

  const second = repo();
  write(second, "docs/settled/b.md", RECORD("second-decision"));
  commit(second, "second repo");

  const one = await readSettledDecisionsAt({ repoPath: first });
  const two = await readSettledDecisionsAt({ repoPath: second });
  assert.deepEqual(one.records.map((row) => row.id), ["first-decision"]);
  assert.deepEqual(two.records.map((row) => row.id), ["second-decision"]);
});

test("two reads see a commit that landed in between, so the read holds no cache", async () => {
  const dir = repo();
  write(dir, "docs/settled/one.md", RECORD("first-decision"));
  commit(dir, "one");

  const before = await readSettledDecisionsAt({ repoPath: dir });
  write(dir, "docs/settled/two.md", RECORD("second-decision"));
  commit(dir, "two");
  const after = await readSettledDecisionsAt({ repoPath: dir });

  assert.deepEqual(before.records.map((row) => row.id), ["first-decision"]);
  assert.deepEqual(after.records.map((row) => row.id).sort(), ["first-decision", "second-decision"]);
  assert.notEqual(before.head, after.head);
});

test("a read writes nothing: the settled tree is byte-identical afterwards", async () => {
  const dir = repo();
  write(dir, "docs/settled/a.md", RECORD("alpha"));
  commit(dir, "alpha");
  const settledDir = join(dir, "docs", "settled");
  const before = readdirSync(settledDir)
    .sort()
    .map((name) => [name, readFileSync(join(settledDir, name), "utf8")]);
  const statusBefore = git(dir, ["status", "--porcelain"]);

  await readSettledDecisionsAt({ repoPath: dir });

  const after = readdirSync(settledDir)
    .sort()
    .map((name) => [name, readFileSync(join(settledDir, name), "utf8")]);
  assert.deepEqual(after, before);
  assert.equal(git(dir, ["status", "--porcelain"]), statusBefore);
});
