/**
 * The factory between a card and a repository.
 *
 * AC-12 rests on this choice: a live checkout is read at its HEAD, and a card
 * whose workspace is gone is read at the commit it recorded, labelled as such.
 * Nothing above this file could prove that — the section tests inject a payload,
 * so gutting the factory body would have stayed green.
 */
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import test from "node:test";

import { createSettledDecisionsRead } from "../server/runtime/settled-decisions-surface.ts";

const RECORD = `---
id: recorded-decision
title: A decision committed on the card branch
status: active
author: deploy
date: 2026-10-28
---

body
`;

function repoWithRecord() {
  const dir = mkdtempSync(join(tmpdir(), "settled-surface-"));
  execFileSync("git", ["init", "-q"], { cwd: dir });
  execFileSync("git", ["config", "user.email", "t@example.com"], { cwd: dir });
  execFileSync("git", ["config", "user.name", "T"], { cwd: dir });
  mkdirSync(join(dir, "docs", "settled"), { recursive: true });
  writeFileSync(join(dir, "docs", "settled", "a.md"), RECORD);
  execFileSync("git", ["add", "-A"], { cwd: dir });
  execFileSync("git", ["commit", "-q", "-m", "record"], { cwd: dir });
  const head = execFileSync("git", ["rev-parse", "HEAD"], { cwd: dir, encoding: "utf8" }).trim();
  return { dir, head };
}

const card = { id: "card_1", kind: "build" };

test("a live workspace is read at its HEAD and labelled as a workspace read", async () => {
  const { dir, head } = repoWithRecord();
  const read = createSettledDecisionsRead({
    getCard: () => card,
    cardWorkspace: async () => ({ path: dir, hostId: null }),
    recordedCommit: () => ({ gitRoot: dir, headSha: head }),
  }).settledDecisions;

  const out = await read({ cardId: "card_1" });
  assert.equal(out.state, "populated");
  assert.equal(out.source, "workspace");
  assert.equal(out.head, head);
  assert.deepEqual(out.records.map((row) => row.id), ["recorded-decision"]);
});

test("a card whose checkout is gone reads its recorded commit and says so", async () => {
  const { dir, head } = repoWithRecord();
  const read = createSettledDecisionsRead({
    getCard: () => card,
    cardWorkspace: async () => null,
    recordedCommit: () => ({ gitRoot: dir, headSha: head }),
  }).settledDecisions;

  const out = await read({ cardId: "card_1" });
  assert.equal(out.state, "populated");
  assert.equal(out.source, "recorded", "the fallback must be labelled, or a snapshot reads as current");
  assert.equal(out.head, head);
});

test("no workspace and no recorded commit is no-workspace, never empty", async () => {
  const read = createSettledDecisionsRead({
    getCard: () => card,
    cardWorkspace: async () => null,
    recordedCommit: () => null,
  }).settledDecisions;

  const out = await read({ cardId: "card_1" });
  assert.equal(out.state, "unreadable");
  assert.equal(out.cause, "no-workspace");
});

test("a card this section does not mount on is refused rather than read", async () => {
  const read = createSettledDecisionsRead({
    getCard: () => ({ id: "card_2", kind: "explore" }),
    cardWorkspace: async () => ({ path: "/tmp", hostId: null }),
    recordedCommit: () => null,
  }).settledDecisions;

  const out = await read({ cardId: "card_2" });
  assert.equal(out.state, "unreadable");
  assert.equal(out.cause, "no-workspace");
});
