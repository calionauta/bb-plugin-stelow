/**
 * The strict read against real repositories.
 *
 * Every case builds its own temporary repository: the checkout this runs in is
 * shared and dirty, so a test that read it would prove nothing about a card's
 * workspace and could pass because of someone else's uncommitted file.
 *
 * Two kinds of case: real git for the states a repository can actually be in,
 * and an injected `runGit` for the states a test cannot reliably provoke (a
 * timeout, a content read that fails for exactly one path).
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { readSettledDecisionsAt } from "../server/runtime/settled-decisions-read.ts";

function git(cwd, args) {
  return execFileSync("git", args, { cwd, encoding: "utf8" });
}

function tempRepo() {
  const dir = mkdtempSync(join(tmpdir(), "settled-read-"));
  git(dir, ["init", "-q"]);
  git(dir, ["config", "user.email", "test@example.com"]);
  git(dir, ["config", "user.name", "Test"]);
  return dir;
}

function commitRecord(dir, name, body) {
  mkdirSync(join(dir, "docs", "settled"), { recursive: true });
  writeFileSync(join(dir, "docs", "settled", name), body);
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-q", "-m", `add ${name}`]);
  return git(dir, ["rev-parse", "HEAD"]).trim();
}

const RECORD = (id, status = "active") => `---
id: ${id}
title: ${id} title
status: ${status}
author: deploy
date: 2026-10-28
---

body
`;

test("a repository with no docs/settled/ reads as empty, never unreadable", async () => {
  const dir = tempRepo();
  writeFileSync(join(dir, "README.md"), "hello\n");
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-q", "-m", "init"]);
  const out = await readSettledDecisionsAt({ repoPath: dir });
  assert.equal(out.state, "empty");
});

test("an all-retired repository reads as empty WITH its retired count, not as nothing committed", async () => {
  // End to end, because the count has to survive the reader as well as the fold:
  // a repository that commits only retired records is not an empty repository,
  // and the section can only say so if this read carries the number.
  const dir = tempRepo();
  mkdirSync(join(dir, "docs", "settled"), { recursive: true });
  writeFileSync(join(dir, "docs", "settled", "retired.md"), RECORD("gone", "superseded"));
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-q", "-m", "one retired record"]);

  const out = await readSettledDecisionsAt({ repoPath: dir });
  assert.equal(out.state, "empty");
  assert.equal(out.retired, 1, "the read reports the committed record it retired instead of reporting none");
});

test("a committed file that is not a record is refused, not silently ignored", async () => {
  const dir = tempRepo();
  mkdirSync(join(dir, "docs", "settled"), { recursive: true });
  writeFileSync(join(dir, "docs", "settled", ".gitkeep"), "");
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-q", "-m", "keep"]);

  const out = await readSettledDecisionsAt({ repoPath: dir });
  assert.equal(out.state, "refused");
  assert.equal(out.refusals[0].kind, "file");
});

test("an unborn HEAD is unreadable with its own cause", async () => {
  const dir = tempRepo();
  const out = await readSettledDecisionsAt({ repoPath: dir });
  assert.equal(out.state, "unreadable");
  assert.equal(out.cause, "unborn-head");
});

test("a path that is not a git repository is unreadable with its own cause", async () => {
  const dir = mkdtempSync(join(tmpdir(), "settled-norepo-"));
  const out = await readSettledDecisionsAt({ repoPath: dir });
  assert.equal(out.state, "unreadable");
  assert.equal(out.cause, "not-a-repo");
});

test("a workspace that no longer resolves is no-workspace, never empty", async () => {
  const out = await readSettledDecisionsAt({ repoPath: null });
  assert.equal(out.state, "unreadable");
  assert.equal(out.cause, "no-workspace");
});

test("a killed git read is a timeout, a failed one is exec-failed", async () => {
  const timeoutRead = await readSettledDecisionsAt(
    { repoPath: "/tmp" },
    {
      pathExists: () => true,
      runGit: async (_cwd, args) => {
        if (args[0] === "rev-parse" && args.includes("--git-dir")) {
          return { ok: true, stdout: ".git" };
        }
        if (args[0] === "rev-parse") return { ok: true, stdout: "deadbeef" };
        return { ok: false, timedOut: true, code: null, stdout: "", stderr: "" };
      },
    },
  );
  assert.equal(timeoutRead.state, "unreadable");
  assert.equal(timeoutRead.cause, "timeout");

  const failed = await readSettledDecisionsAt(
    { repoPath: "/tmp" },
    {
      pathExists: () => true,
      runGit: async (_cwd, args) =>
        args[0] === "rev-parse" && args.includes("--git-dir")
          ? { ok: true, stdout: ".git" }
          : args[0] === "ls-tree"
            ? { ok: false, code: 128, timedOut: false, stdout: "", stderr: "fatal" }
            : { ok: true, stdout: "deadbeef\n" },
    },
  );
  assert.equal(failed.state, "unreadable");
  assert.equal(failed.cause, "exec-failed");
});

test("one unreadable file is a file-level refusal while the rest still return", async () => {
  const dir = tempRepo();
  commitRecord(dir, "a.md", RECORD("alpha"));
  const head = commitRecord(dir, "b.md", RECORD("beta"));

  const realGit = (await import("../server/runtime/git-runner.ts")).runGitIn;
  const out = await readSettledDecisionsAt(
    { repoPath: dir },
    {
      runGit: async (cwd, args, maxBuffer, options) => {
        if (args[0] === "show" && args[1].includes("b.md")) {
          return { ok: false, code: 128, timedOut: false, stdout: "", stderr: "boom" };
        }
        return realGit(cwd, args, maxBuffer, options);
      },
    },
  );
  assert.equal(out.state, "populated");
  assert.deepEqual(out.records.map((row) => row.id), ["alpha"]);
  assert.equal(out.refusals.length, 1);
  assert.equal(out.refusals[0].kind, "file");
  assert.deepEqual(out.refusals[0].files, ["docs/settled/b.md"]);
  assert.equal(out.head, head);
});

test("a recorded commit that still resolves is read at that commit and named", async () => {
  const dir = tempRepo();
  const first = commitRecord(dir, "a.md", RECORD("alpha"));
  commitRecord(dir, "b.md", RECORD("beta"));

  const out = await readSettledDecisionsAt({
    repoPath: dir,
    commit: first,
    recordedHead: first,
  });
  assert.equal(out.state, "populated");
  assert.deepEqual(out.records.map((row) => row.id), ["alpha"]);
  assert.equal(out.head, first);
  assert.equal(out.recordedHead, first);
});

test("a live workspace reports the read commit beside the card's recorded commit", async () => {
  const dir = tempRepo();
  const recorded = commitRecord(dir, "a.md", RECORD("alpha"));
  const current = commitRecord(dir, "b.md", RECORD("beta"));

  const out = await readSettledDecisionsAt({ repoPath: dir, recordedHead: recorded });
  assert.equal(out.head, current);
  assert.equal(out.recordedHead, recorded);
  assert.notEqual(out.head, out.recordedHead);
});

test("a corpus larger than the read cap reports truncation instead of a false total", async () => {
  const dir = tempRepo();
  mkdirSync(join(dir, "docs", "settled"), { recursive: true });
  for (let index = 0; index < 130; index += 1) {
    writeFileSync(join(dir, "docs", "settled", `r-${String(index).padStart(3, "0")}.md`), RECORD(`r${index}`));
  }
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-q", "-m", "130 records"]);

  const out = await readSettledDecisionsAt({ repoPath: dir });
  assert.equal(out.state, "populated");
  assert.equal(out.records.length, 25, "the row cap still applies");
  assert.equal(out.truncated, true, "130 listed paths are not silently narrowed to 100 read ones");
  assert.equal(out.listedPaths, 130);
  assert.ok(out.remaining >= 105, `the remainder counts the unread files too; got ${out.remaining}`);
});

test("the populated member keeps the fields the capped hint needs through the schema", async () => {
  const { settledDecisionsReadSchema } = await import("../server/settled-decisions-contract.ts");
  const payload = {
    state: "populated",
    head: "abc",
    recordedHead: null,
    records: [],
    refusals: [],
    remaining: 3,
    retired: 2,
    oldestDate: "2026-09-01",
    truncated: true,
    listedPaths: 130,
  };
  const parsed = settledDecisionsReadSchema.parse(payload);
  assert.equal(parsed.oldestDate, "2026-09-01", "a stripped oldestDate makes the span a page claim");
  assert.equal(parsed.truncated, true);
  assert.equal(parsed.listedPaths, 130);
  assert.equal(parsed.retired, 2, "a stripped retired count silently restores the 'nothing is committed' lie");
});

test("the empty member carries the retired count through the schema", async () => {
  // The one field that tells "no records committed" from "every record retired".
  // A schema that dropped it would hand the section an empty that lies, and the
  // wire is where it would be dropped.
  const { settledDecisionsReadSchema } = await import("../server/settled-decisions-contract.ts");
  const parsed = settledDecisionsReadSchema.parse({ state: "empty", head: "abc", recordedHead: null, retired: 4 });
  assert.equal(parsed.retired, 4);
  assert.throws(
    () => settledDecisionsReadSchema.parse({ state: "empty", head: "abc", recordedHead: null }),
    "the count is required on empty, not optional: absence is the bug, so it cannot be the default",
  );
});
