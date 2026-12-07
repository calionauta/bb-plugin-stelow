import assert from "node:assert/strict";
import test from "node:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { loadCardScopes, runScopeCommand } from "../server/scopes.ts";
import { cardDetailRpcContract } from "../server/card-detail-rpc-contract.ts";
import { createAdvancePreflight } from "../server/execution-advance-preflight.ts";
import { auditableBuildDone, buildCard, callsNamed, cliHarness } from "./helpers/cli-harness.mjs";

// "If tasks were written, they must be executed, and a scope may only be marked
// complete when its tasks are resolved" — the rule this file pins at each door
// that can finish one. card_r1u468bh read `Tasks 17/17 open` while every scope
// read `tasks 0/N`: the tracked tasks were open (the helper refused them), and
// the seventeen rows the spec declared had never been claimed by anyone. The
// counts excluded those rows; nothing refused them. Two outcomes of one cause.
//
// The refusals are enforced where the mutations happen — `server/scopes.ts`
// before `deps.runHelper`, and the done/advance chain — never in a CLI binding
// that only delegates.

const SPEC = `### SCOPE-1: Overlay split

| # | Task | Done Criterion |
|---|------|----------------|
| 1.1 | Split overlay root | Root renders |
| 1.2 | Wire trigger | Trigger opens overlay |
`;

/** A real workspace on disk: the gate reads stelow.json and the plan, not a
 * harness's virtual file map, so a fixture that stubs those proves nothing. */
function workspace(scopes, spec = SPEC) {
  const root = mkdtempSync(join(tmpdir(), "stelow-reconcile-"));
  const state = join(root, ".stelow", "2026-09-21", "hash1");
  mkdirSync(join(state, "plans"), { recursive: true });
  writeFileSync(join(state, "plans", "spec-tech_1.md"), spec);
  writeFileSync(
    join(root, "stelow.json"),
    JSON.stringify({ workflows: [{ workflowId: "card_1", dirHash: "hash1", created: "2026-09-21", scopes }] }),
  );
  return root;
}

async function scopeDone(root, argv = ["done", "--scope", "scope-1"]) {
  const helperCalls = [];
  const result = await runScopeCommand(["scope", ...argv], { threadId: "thr_worker" }, {
    getCardByWorkerThread: (threadId) => threadId === "thr_worker" ? buildCard() : undefined,
    cardWorkspace: async () => ({ path: root }),
    projectRoot: async () => root,
    workflowStateDir: async () => join(root, ".stelow", "state"),
    ensureProjectArtifacts: async () => null,
    runHelper: async (args) => {
      helperCalls.push(args);
      return { code: 0, stdout: "scope done", stderr: "" };
    },
    recordTrackableEvent: () => {},
    bb: { realtime: { publish: () => {} } },
  });
  return { result, helperCalls };
}

test("scope done refuses while the scope's tracked tasks are still open", async () => {
  const root = workspace([
    {
      id: "scope-1", name: "Overlay split", status: "in-progress",
      tasks: [
        { id: "1.1", name: "Split overlay root", status: "in-progress" },
        { id: "1.2", name: "Wire trigger", status: "done" },
      ],
    },
  ]);
  try {
    const { result, helperCalls } = await scopeDone(root);
    assert.equal(result.exitCode, 1);
    assert.match(result.stderr, /Scope scope-1 cannot complete: 1 tracked task\(s\) are still open/);
    assert.match(result.stderr, /1\.1 Split overlay root/, "the refusal names the task, not just a count");
    assert.match(result.stderr, /Mark each one done or skipped/, "and names the exit");
    assert.deepEqual(helperCalls, [], "the helper never mutates a scope the gate refuses");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("scope done refuses rows the plan declares and no worker claimed", async () => {
  const root = workspace([{ id: "scope-1", name: "Overlay split", status: "in-progress", tasks: [] }]);
  try {
    const { result, helperCalls } = await scopeDone(root);
    assert.equal(result.exitCode, 1);
    assert.match(result.stderr, /2 task\(s\) the technical spec declares were never claimed by any worker/);
    assert.match(result.stderr, /1\.1 Split overlay root/);
    assert.match(result.stderr, /claim the row/);
    assert.match(result.stderr, /remove\/adapt it in the plan, record why/, "both exits are named");
    assert.deepEqual(helperCalls, [], "a refusal with no write leaves the workspace scope state as it was");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("scope done proceeds once every declared row is claimed and resolved", async () => {
  const root = workspace([
    {
      id: "scope-1", name: "Overlay split", status: "in-progress",
      tasks: [
        { id: "1.1", name: "Split overlay root", status: "done" },
        { id: "1.2", name: "Wire trigger", status: "skipped" },
      ],
    },
  ]);
  try {
    const { result, helperCalls } = await scopeDone(root);
    assert.equal(result.exitCode, 0, result.stderr);
    assert.equal(helperCalls.length, 1, "the claim and the skip are what let the transition through");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("an unclaimed plan row is shown apart and never counted as a task", async () => {
  const root = workspace([{ id: "scope-1", name: "Overlay split", status: "done", tasks: [] }]);
  try {
    const display = loadCardScopes(root, "card_1");
    assert.equal(display[0].tasks.length, 0, "a finished card whose tracker recorded no status prints no task total");
    assert.deepEqual(display[0].unclaimedTasks.map((task) => task.id), ["1.1", "1.2"], "the rows are still shown");
    const tasksTotal = display.reduce((total, scope) => total + scope.tasks.length, 0);
    assert.equal(tasksTotal, 0, "and the detail's done ratio is 0/0, never 0/17");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("the same rows refuse the card and the stage at done", async () => {
  const root = workspace([{ id: "scope-1", name: "Overlay split", status: "done", tasks: [] }]);
  try {
    const { invoke, calls } = cliHarness({ ...auditableBuildDone(), projectRoot: root, workspacePath: root });
    const result = await invoke(["done"]);
    assert.equal(result.exitCode, 1);
    assert.match(result.stderr, /This card cannot complete: 2 task\(s\) the technical spec declares/);
    assert.match(result.stderr, /1\.1 Split overlay root/);
    assert.match(result.stderr, /claim the row/, "the card's refusal names the same exits");
    assert.deepEqual(callsNamed(calls, "updateCard"), [], "unclaimed rows never complete the card");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("claimed rows leave the card's done chain to its other gates", async () => {
  const root = workspace([
    {
      id: "scope-1", name: "Overlay split", status: "done",
      tasks: [
        { id: "1.1", name: "Split overlay root", status: "done" },
        { id: "1.2", name: "Wire trigger", status: "done" },
      ],
    },
  ]);
  try {
    const { invoke } = cliHarness({ ...auditableBuildDone(), projectRoot: root, workspacePath: root });
    const result = await invoke(["done"]);
    assert.doesNotMatch(String(result.stderr ?? ""), /technical spec declares were never claimed/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("the card detail contract keeps the unclaimed rows", () => {
  // The host parses every RPC output through this schema and returns the parsed
  // value, so a field the schema does not declare is stripped before the card
  // sees it: the Unclaimed list would be written, tested and dead. This runs the
  // element the scope list is actually validated by.
  const element = cardDetailRpcContract.cardDetail.output.shape.scopes.element;
  const parsed = element.safeParse({
    id: "scope-1", name: "Overlay split", kind: "scope", status: "done",
    claimed: null, tasks: [], conditions: [], claimFiles: [], blockedFiles: [],
    unclaimedTasks: [{ id: "1.1", name: "Split overlay root", source: "planned", note: "Root renders" }],
  });
  assert.equal(parsed.success, true, parsed.error?.message);
  assert.deepEqual(
    parsed.data.unclaimedTasks.map((row) => [row.id, row.note]),
    [["1.1", "Root renders"]],
    "the rows survive the output schema, with the done criterion they carry",
  );
});

test("advance audit refuses the same rows at the stage door", async () => {
  // `advance audit` is the other way out of execution: the stage that owns the
  // scopes closes there, so the spec's unclaimed rows close with it or not at
  // all. Entering execution is the opposite case — unclaimed rows are what a
  // fresh scope starts with.
  const root = workspace([{ id: "scope-1", name: "Overlay split", status: "done", tasks: [] }]);
  const helperCalls = [];
  const preflight = createAdvancePreflight({
    db: { prepare: () => ({ get: () => undefined }) },
    native: { resolveStageExecutionRoute: async () => null },
    reworkNote: async () => "",
    recordExecutionEntry: () => {},
    scopeMapApproved: async () => false,
    runHelper: async (args) => {
      helperCalls.push(args);
      return { code: 0, stdout: "{}", stderr: "" };
    },
  });
  const advance = (stage) => preflight.prepareAdvance({
    card: buildCard(), stage, rootPath: root, stateDir: null, dryRun: false, includeRework: true,
  });
  try {
    const leaving = await advance("audit");
    assert.match(leaving.error ?? "", /This card cannot complete: 2 task\(s\) the technical spec declares/);
    assert.deepEqual(helperCalls, [], "the stage is never closed by a helper call the gate refused");
    const entering = await advance("execution");
    assert.doesNotMatch(String(entering.error ?? ""), /never claimed/, "entering execution is where unclaimed rows are normal");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
