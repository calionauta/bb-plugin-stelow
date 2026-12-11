import assert from "node:assert/strict";
import test from "node:test";
import { WORKFLOW_STAGES } from "../lib/workflow-vocabulary.mjs";
import { createCardOperationsHandlers } from "../server/runtime/card-operations.ts";

function card(overrides = {}) {
  return {
    id: "card-1",
    kind: "research",
    status: "in-progress",
    stage: "execution",
    worker_thread_id: "thread-1",
    workspace_kind: "project",
    ...overrides,
  };
}

function harness(options = {}) {
  const calls = [];
  const cardValue = card();
  const deps = testDeps(calls, cardValue, options);
  return { handlers: createCardOperationsHandlers(deps), calls, cardValue };
}

function testDeps(calls, cardValue, { live = null, fresh = { ok: true, error: null }, held = null, heldOnSend = null }) {
  return {
    db: {
      prepare: () => ({
        get: () => {
          calls.push("open-proposal");
          return null;
        },
      }),
    },
    bb: testBb(calls, live, held, heldOnSend),
    getCard: () => cardValue,
    workers: testWorkers(calls, fresh),
    updateCard: (...args) => calls.push(["update", ...args]),
    releaseClaims: async () => calls.push("release"),
    recordStageEvent: (...args) => calls.push(["stage", ...args]),
    cardStageSlug: async () => "triage",
    fetchPendingAsks: async () => [],
    openExpiredQuestionIds: () => [],
    logCardComment: (...args) => {
      calls.push(["comment", ...args]);
      return "comment-1";
    },
    resetAutoContinue: () => ({ count: 0, stage: null }),
    buildNudge: () => "continue",
    buildContinueInput: (text) => [{ type: "text", mentions: [], text }],
    splitRequestNudge: "propose split",
    phaseEntryStages: {
      analysis: "analysis",
      planning: "planning",
      execution: "execution",
      review: "review",
    },
    // The real stage-to-phase map, because the same-column guard asks which
    // phase a card is in. A simplified stand-in would either miss the
    // intermediate stages (so a card mid-phase looks like it is in no phase) or
    // invent stages this fake does not model.
    stagePhases: Object.fromEntries(WORKFLOW_STAGES.map(({ id, phase }) => [id, phase])),
    errors: { cardNotFound: "not found", cardArchived: "archived" },
  };
}

function testBb(calls, live, held, heldOnSend) {
  const row = heldOnSend ?? held;
  return {
    sdk: {
      threads: {
        // The host answers a dispatch with a discriminated union. A fake that
        // returns nothing would make every caller read the missing field as a
        // dispatch, which is the bug this suite exists to keep fixed.
        send: async () => {
          calls.push("send");
          if (live) throw live;
          return row
            ? { ok: true, delivery: "queued", queuedMessage: row }
            : { ok: true, delivery: "sent" };
        },
        queuedMessages: {
          list: async () => {
            calls.push("queue.list");
            return held ? [held] : [];
          },
        },
      },
    },
    realtime: {
      publish: (...args) => calls.push(["publish", ...args]),
    },
  };
}

function testWorkers(calls, fresh) {
  return {
    fresh: async (...args) => {
      calls.push(["fresh", ...args]);
      return fresh;
    },
    stop: async (threadId) => calls.push(["stop", threadId]),
  };
}

test("retry reads the hold, then sends, resets the card and publishes its live state", async () => {
  const { handlers, calls } = harness();
  assert.deepEqual(await handlers.retryWorker({ cardId: "card-1" }), {
    ok: true,
    error: null,
  });
  // The queue read comes FIRST, before the send. That order is the fix: a retry
  // that sends before checking would queue a second copy of a message the host
  // is already holding, which is what card_e3u00eb4's ten stacked nudges were.
  assert.equal(calls[0], "queue.list");
  assert.equal(calls[1], "send");
  assert.deepEqual(calls[2], [
    "update",
    "card-1",
    {
      activity: "running",
      last_error: null,
      auto_continue_count: 0,
      auto_continue_stage: null,
    },
  ]);
  assert.deepEqual(calls[3], ["publish", "card-state", { cardId: "card-1" }]);
});

test("retry send failure is a negative control and never records a false resume", async () => {
  const { handlers, calls } = harness({ live: new Error("send failed") });
  assert.deepEqual(await handlers.retryWorker({ cardId: "card-1" }), {
    ok: false,
    error: "send failed",
  });
  assert.deepEqual(calls, ["queue.list", "send"]);
  assert.equal(calls.some(([name]) => name === "update"), false, "a failed send never records a resume");
});

// The hold the card used to hide behind a Resume button. The refusal has to
// name the way out, because a refusal that only says "no" is a deadlock with a
// good error message.
const hostHoldRow = {
  id: "qmsg_1",
  waitingOn: {
    kind: "plugin",
    pluginId: "concurrency-limit",
    reason: "4 of 4 running on host ubuntu-8gb-hel1-1",
  },
};

test("retry refuses a held card, names the release, and never sends", async () => {
  const { handlers, calls } = harness({ held: hostHoldRow });
  const result = await handlers.retryWorker({ cardId: "card-1" });

  assert.equal(result.ok, false);
  assert.match(result.error, /4 of 4 running on host ubuntu-8gb-hel1-1/);
  assert.match(result.error, /no action needed/, "the refusal names what releases it");
  assert.deepEqual(calls, ["queue.list"], "nothing is queued a second time");
});

// The narrow window: the hold read said clear, then the host filled up between
// the read and the send. The card must land on the hold, not on `running`.
test("a retry the host queues lands on held, not on running", async () => {
  const { handlers, calls } = harness({ held: null, heldOnSend: hostHoldRow });
  const result = await handlers.retryWorker({ cardId: "card-1" });

  assert.equal(result.ok, false);
  assert.match(result.error, /no action needed/);
  const update = calls.find(([name]) => name === "update");
  assert.equal(update[2].activity, "held", "the card is held, so it must not claim to be running");
  assert.equal(
    Object.hasOwn(update[2], "auto_continue_count"),
    false,
    "a dispatch the host held spends no auto-continue budget",
  );
});

test("a parked move that cannot spawn refuses and leaves the card parked", async () => {
  const { handlers, calls, cardValue } = harness({
    fresh: { ok: false, error: "spawn failed" },
  });
  cardValue.worker_thread_id = null;
  cardValue.status = "pending";
  // Leaving the Bucket is what spawns a parked card, so a failed spawn is the
  // move's failure rather than a status write followed by a lie.
  assert.deepEqual(
    await handlers.moveCard({ cardId: "card-1", status: "doing" }),
    { ok: false, error: "spawn failed" },
  );
  assert.deepEqual(calls[0], ["fresh", "card-1", "start"]);
  assert.equal(
    calls.some(([name]) => name === "update"),
    false,
    "a move that could not spawn writes no status",
  );
});

test("a parked card leaving the Bucket spawns before it is marked Doing", async () => {
  const { handlers, calls, cardValue } = harness();
  cardValue.worker_thread_id = null;
  cardValue.status = "pending";

  assert.deepEqual(
    await handlers.moveCard({ cardId: "card-1", status: "doing" }),
    { ok: true, error: null },
  );
  assert.deepEqual(calls, [
    ["fresh", "card-1", "start"],
    ["update", "card-1", { status: "in-progress" }, { suppressCompletionEvent: true }],
  ], "the spawn precedes the status write, so a failed start cannot read as Doing");
});

test("a card already in Doing is not respawned by a repeat move", async () => {
  const { handlers, calls } = harness();

  assert.deepEqual(
    await handlers.moveCard({ cardId: "card-1", status: "doing" }),
    { ok: true, error: null },
  );
  assert.deepEqual(calls, [], "a no-op drag touches nothing");
});

test("archiving through a drag writes idle, not a live-looking worker state", async () => {
  // Five cards were archived within three seconds of each other by a bulk drag
  // and kept `activity` at error (three), running (one) and awaiting-answer
  // (one): the hero rendered a live-looking state on a card the reader had just
  // put away. `cancelCard` always wrote `{status:"archived", activity:"idle"}`;
  // the drag reached the same place by a path that did not.
  const { handlers, calls } = harness();

  assert.deepEqual(
    await handlers.moveCard({ cardId: "card-1", status: "archived" }),
    { ok: true, error: null },
  );
  assert.deepEqual(calls, [
    ["stop", "thread-1"],
    ["update", "card-1", { status: "archived", activity: "idle" }, { suppressCompletionEvent: true }],
    "release",
  ]);
});

test("a non-terminal move does not touch activity", async () => {
  const { handlers, calls } = harness();

  await handlers.moveCard({ cardId: "card-1", status: "done" });
  const update = calls.find(([name]) => name === "update");
  assert.equal(
    Object.hasOwn(update[2], "activity"),
    false,
    "a live card's activity belongs to its worker, not to the drag",
  );
});

test("split receipt is written only after the worker accepts the request", async () => {
  const { handlers, calls, cardValue } = harness();
  cardValue.kind = "build";
  cardValue.stage = "triage";
  assert.equal((await handlers.requestSplitProposal({ cardId: "card-1" })).ok, true);
  assert.equal(calls[0], "open-proposal");
  assert.equal(calls[1], "send");
  assert.equal(calls[2][0], "comment");
  assert.equal(calls[3][0], "publish");
});
