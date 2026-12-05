/**
 * Resume, asserted as behaviour rather than as prose.
 *
 * The resume half of the ticket, split from `card-pause.test.mjs` to hold the
 * repo's file budget:
 *
 *   AC2 — resume returns to the stage the card PAUSED in, not to the phase's
 *         entry stage. `restoreTargetStatus` is the status rule, so the test
 *         uses a stage whose status would differ from `in-progress`.
 *   AC3 — resume refuses a card that is not paused and names the state it is in.
 *
 * A resume also has to land in the checkout the pause kept, which is why the last
 * case here is about the environment rather than about a status.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { createCardPauseHandlers } from "../server/runtime/card-pause.ts";
import { resumeRefusal } from "../lib/card-pause.mjs";
import { buildCard, harness } from "./helpers/card-pause-harness.mjs";

// --- the rule ------------------------------------------------------------

test("resume names the state a non-paused card is actually in", () => {
  assert.match(resumeRefusal(buildCard()), /This card is not paused \(In progress\)/, "it quotes the real state");
  assert.match(resumeRefusal(buildCard()), /nothing here is stopped/, "and says why the action does not apply");
  assert.equal(resumeRefusal(buildCard({ status: "paused", worker_thread_id: null })), null);
});

// --- the handler ---------------------------------------------------------

test("AC2: resume spawns at the paused stage, never at the phase entry", async () => {
  // `triage` derives `draft` and `verification` derives `in-progress`; using
  // triage means a resume that re-derived the stage instead of reading the row
  // would land on the wrong status as well as the wrong stage.
  const { deps, calls } = harness({
    cardValue: buildCard({ status: "paused", stage: "triage", worker_thread_id: null, activity: "idle" }),
  });
  const handlers = createCardPauseHandlers(deps);
  assert.deepEqual(await handlers.resumeCard({ cardId: "card-1" }), { ok: true, error: null });

  const update = calls.find(([kind]) => kind === "update");
  assert.deepEqual(update[2], { status: "draft", activity: "idle" }, "the status follows the KEPT stage");
  assert.equal(Object.hasOwn(update[2], "stage"), false, "AC2: resume never writes a stage");
  assert.deepEqual(calls.find(([kind]) => kind === "fresh"), ["fresh", "card-1", "restart"], "a new worker starts");
  const kinds = calls.map(([kind]) => kind);
  assert.ok(kinds.indexOf("update") < kinds.indexOf("fresh"), "the status flips BEFORE the spawn, which refuses a paused card");
  assert.match(calls.find(([kind]) => kind === "comment")[5], /Resumed at Triage/, "the trail names the returned-to stage");
});

test("AC2: a failed spawn rolls the status back instead of claiming a worker it does not have", async () => {
  const { deps, calls } = harness({
    cardValue: buildCard({ status: "paused", stage: "triage", worker_thread_id: null, activity: "idle" }),
    fresh: { ok: false, error: "spawn failed" },
  });
  const handlers = createCardPauseHandlers(deps);
  assert.deepEqual(await handlers.resumeCard({ cardId: "card-1" }), { ok: false, error: "spawn failed" });

  const updates = calls.filter(([kind]) => kind === "update");
  assert.equal(updates.length, 2, "the flip and its rollback");
  assert.deepEqual(updates[1][2], { status: "paused", activity: "idle" }, "the card goes back to paused, not to a phantom in-progress");
});

test("AC3: resume refuses a card that is not paused, and nothing spawns", async () => {
  const { deps, calls } = harness({ cardValue: buildCard() });
  const handlers = createCardPauseHandlers(deps);
  const result = await handlers.resumeCard({ cardId: "card-1" });
  assert.equal(result.ok, false);
  assert.match(result.error, /This card is not paused \(In progress\)/);
  assert.deepEqual(calls, [], "a refused resume touches nothing");
});

// --- the checkout ---------------------------------------------------------
//
// The pause clears `worker_thread_id`, and the environment a replacement spawns
// into was keyed off exactly that id — so on a `new-worktree` preset Resume
// asked for a NEW managed worktree and stranded the paused one, while four
// surfaces said the checkout was kept. The card's recorded `workspace_path` is
// the surviving pointer, so the reuse rule reads it too.
test("a replacement reuses the checkout a paused card recorded", async () => {
  const { continuingEnvironment } = await import("../server/workers-environment.ts");
  const card = { workspace_path: "/env/wt-card-1", workspace_host_id: "host-1", worker_thread_id: null };
  const bb = {
    sdk: {
      threads: { get: async () => ({ environmentId: null }) },
      environments: {
        get: async () => null,
        list: async ({ path }) => [{ id: "env_wt_card_1", path, hostId: "host-1", status: "ready" }],
      },
    },
  };
  const fallback = { type: "host", hostId: "host-1", workspace: { type: "managed-worktree", baseBranch: { kind: "default" } } };

  const resumed = await continuingEnvironment({ bb }, card, fallback);
  assert.deepEqual(
    resumed,
    { type: "reuse", environmentId: "env_wt_card_1" },
    "Resume lands in the paused tree instead of provisioning another one",
  );

  // A torn-down tree must fall through to the caller's choice rather than
  // pointing a spawn at a directory that is gone.
  const gone = { ...bb, sdk: { ...bb.sdk, environments: { ...bb.sdk.environments, list: async () => [] } } };
  assert.deepEqual(await continuingEnvironment({ bb: gone }, card, fallback), fallback);
});
