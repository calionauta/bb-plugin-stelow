import assert from "node:assert/strict";
import test from "node:test";
import { execFile } from "node:child_process";

/**
 * The evidence chain, against real git repositories these tests build.
 *
 * Split from `bucket-triage.test.mjs` for two reasons. It is the half that runs
 * processes rather than pure functions, and it is the half that guards the claim
 * the whole feature rests on: that a flag names a file and a commit that TOGETHER
 * contain the string. A stubbed runner can prove neither, so a stub would only
 * prove the stub.
 */

async function makeRepo(prefix) {
  const { execFileSync } = await import("node:child_process");
  const { mkdtempSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join: joinPath } = await import("node:path");
  const repo = mkdtempSync(joinPath(tmpdir(), prefix));
  const git = (...args) => execFileSync("git", args, { cwd: repo, encoding: "utf8" });
  git("init", "-q", "-b", "master");
  git("config", "user.email", "t@example.invalid");
  git("config", "user.name", "T");
  return { repo, git };
}

/**
 * End to end, against a real repository the test makes.
 *
 * Everything above tests a pure function with a hand-made card. The claim that
 * cannot be tested that way is the evidence chain: that a flagged string really
 * does name a file and a commit that TOGETHER contain it. So the assertion here
 * is the reader's own check — `git show <commit>:<file>` — and the fixture is
 * built to break the two searches apart: two files carry the string, introduced
 * in two different commits, and the first alphabetical `grep` hit is NOT the one
 * the oldest `log -S` names. A one-file fixture cannot catch that mispairing,
 * because there both searches trivially agree.
 */

test("a present flag survives the reader's own git show check", async () => {
  const { writeFileSync, mkdirSync } = await import("node:fs");
  const { join: joinPath } = await import("node:path");
  const { createBucketTriageHandler } = await import("../server/runtime/bucket-triage-handler.ts");
  const { repo, git } = await makeRepo("bucket-triage-present-");

  // `zzz-late.tsx` is introduced FIRST (oldest `log -S`), `aaa-early.tsx`
  // alphabetically FIRST (first `grep -l`). Pairing across the two searches
  // names a file that did not exist at that commit — the bug this guards.
  mkdirSync(joinPath(repo, "components"));
  writeFileSync(joinPath(repo, "components", "zzz-late.tsx"), 'export const a = "Save changes";\n');
  git("add", "-A");
  git("commit", "-q", "-m", "first file carries the label");
  writeFileSync(joinPath(repo, "components", "aaa-early.tsx"), 'export const b = "Save changes";\n');
  git("add", "-A");
  git("commit", "-q", "-m", "second file carries the label");

  const handler = createBucketTriageHandler({
    execFile,
    now: () => 1_700_000_000_000,
    listCards: async () => ({
      cards: [{
        id: "card_a",
        displayName: "the form",
        prompt: 'the button says "Save changes"',
        status: "draft",
        kind: "research",
        projectId: "proj_fixture",
      }],
    }),
    rootFor: async () => repo,
  });
  const payload = await handler({ projectId: null });
  const flags = payload.verdicts.card_a.flags;
  assert.equal(flags.length, 1, "the one quoted string on master produces one flag");
  assert.equal(flags[0].kind, "present");
  assert.match(flags[0].label, /possibly done/, "it claims possibility, never that the card is finished");

  const [file, commit] = flags[0].evidence.split(" in ");
  assert.ok(file && commit, `the evidence names a file and a commit: ${flags[0].evidence}`);
  // The reader's check, unchanged: this is the whole promise of the flag.
  git("show", `${commit}:${file}`); // throws if the pair is wrong
  assert.ok(
    git("show", `${commit}:${file}`).includes("Save changes"),
    `that commit's version of that file contains the string: ${flags[0].evidence}`,
  );
});

test("a string only on an unmerged branch is not reported as removed", async () => {
  const { writeFileSync, mkdirSync } = await import("node:fs");
  const { join: joinPath } = await import("node:path");
  const { createBucketTriageHandler } = await import("../server/runtime/bucket-triage-handler.ts");
  const { repo, git } = await makeRepo("bucket-triage-branch-");

  writeFileSync(joinPath(repo, "readme.md"), "nothing here\n");
  git("add", "-A");
  git("commit", "-q", "-m", "init");
  git("checkout", "-q", "-b", "feature");
  mkdirSync(joinPath(repo, "components"));
  writeFileSync(joinPath(repo, "components", "form.tsx"), 'export const l = "Presets (1)";\n');
  git("add", "-A");
  git("commit", "-q", "-m", "propose the label on an unmerged branch");
  git("checkout", "-q", "master");

  const handler = createBucketTriageHandler({
    execFile,
    now: () => 1_700_000_000_000,
    listCards: async () => ({
      cards: [{
        id: "card_c",
        displayName: "presets",
        prompt: 'the section header says "Presets (1)"',
        status: "draft",
        kind: "research",
        projectId: "proj_fixture",
      }],
    }),
    rootFor: async () => repo,
  });
  const payload = await handler({ projectId: null });
  const flag = payload.verdicts.card_c.flags[0];
  assert.notEqual(
    flag.kind,
    "removed",
    "master never had this string, so nothing was removed from master",
  );
  assert.equal(flag.kind, "unmerged", "it is on a branch, and the flag says exactly that");
  assert.doesNotMatch(flag.label, /removed/, "the label must not claim a removal that never happened");
});

test("a string no commit ever carried is reported unverified, not as a finding", async () => {
  const { writeFileSync } = await import("node:fs");
  const { join: joinPath } = await import("node:path");
  const { createBucketTriageHandler } = await import("../server/runtime/bucket-triage-handler.ts");
  const { repo, git } = await makeRepo("bucket-triage-miss-");

  writeFileSync(joinPath(repo, "readme.md"), "nothing here\n");
  git("add", "-A");
  git("commit", "-q", "-m", "init");

  const handler = createBucketTriageHandler({
    execFile,
    now: () => 1_700_000_000_000,
    listCards: async () => ({
      cards: [{
        id: "card_b",
        displayName: "a wish",
        prompt: 'add a "Delete everything" button',
        status: "draft",
        kind: "research",
        projectId: "proj_fixture",
      }],
    }),
    rootFor: async () => repo,
  });
  const payload = await handler({ projectId: null });
  const flags = payload.verdicts.card_b.flags;
  assert.equal(flags.length, 1);
  assert.equal(
    flags[0].kind,
    "never",
    "an uncommitted string is not called stale — it never existed to go stale",
  );
});

/**
 * The pathspec bug: a project not laid out like this plugin.
 *
 * `git grep <ref> -- <nonexistent dirs>` exits 1 with empty output, which the
 * check read as "no commit carries this string". A Go project is the cheapest
 * way to prove the search covers the tree rather than this plugin's directories.
 */
test("a string is found in a project whose layout is not this plugin's", async () => {
  const { writeFileSync, mkdirSync } = await import("node:fs");
  const { join: joinPath } = await import("node:path");
  const { createBucketTriageHandler } = await import("../server/runtime/bucket-triage-handler.ts");
  const { repo, git } = await makeRepo("bucket-triage-layout-");

  mkdirSync(joinPath(repo, "cmd"));
  writeFileSync(joinPath(repo, "cmd", "main.go"), 'package main\n\n// Save changes\n');
  git("add", "-A");
  git("commit", "-q", "-m", "add the go command");

  const handler = createBucketTriageHandler({
    execFile,
    now: () => 1_700_000_000_000,
    listCards: async () => ({
      cards: [{
        id: "card_d",
        displayName: "go",
        prompt: 'the label says "Save changes"',
        status: "draft",
        kind: "research",
        projectId: "proj_fixture",
      }],
    }),
    rootFor: async () => repo,
  });
  const payload = await handler({ projectId: null });
  const flag = payload.verdicts.card_d.flags[0];
  assert.equal(flag.kind, "present", `the tree is searched, not six hard-coded dirs: ${flag.evidence}`);
  assert.ok(flag.evidence.includes("cmd/main.go"), flag.evidence);
});
