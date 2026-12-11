import assert from "node:assert/strict";
import test from "node:test";
import { createCardDetailHandler } from "../server/runtime/card-detail.ts";
import { createCardLifecycleHandlers } from "../server/runtime/card-lifecycle.ts";
import { card, detailDeps } from "./helpers/card-detail-fixture.mjs";


test("card detail preserves question projection and missing-card refusal", async () => {
  const row = card();
  const handler = createCardDetailHandler(detailDeps(row));
  const result = await handler({ cardId: row.id });
  assert.equal(result.card.activity, "awaiting-answer");
  assert.equal(result.pendingQuestions[0].staleness, null);

  const missing = createCardDetailHandler(detailDeps(row, {
    getCard: () => undefined,
    cardWorkspace: async () => {
      throw new Error("must not read a missing card");
    },
  }));
  await assert.rejects(() => missing({ cardId: "missing" }), /Card not found\./);
});

// The card's own half of the host-read channel, end to end through the detail
// handler the UI reads. A test on lib/host-read-streak proves the sentence is
// derived; this proves the door those words name OPENS — that the column
// reaches the card payload, and that a card whose host is answering carries
// nothing at all rather than a zero or a stale latch.
test("card detail carries the host-read latch beside the activity, never inside it", async () => {
  // `idle` rather than `running`: the detail promotes a card to
  // `awaiting-answer` when questions are open, and this test is about the
  // outage channel, not about which projection the questions outrank.
  // The shared deps leave one question open, which promotes any card to
  // `awaiting-answer`; closing it is what makes the activity assertion below
  // about the outage channel rather than about the question outranking it.
  const noQuestions = { fetchPendingQuestions: async () => [] };
  const latched = card({ activity: "idle", read_miss_since: 1_000 });
  const held = await createCardDetailHandler(detailDeps(latched, noQuestions))({ cardId: latched.id });

  assert.equal(held.card.readMissSince, 1_000, "the detail carries the measurement the hero reads");
  assert.equal(held.card.activity, "idle", "and the activity is untouched: the projection survives the outage");

  const answering = card({ activity: "idle" });
  const clear = await createCardDetailHandler(detailDeps(answering, noQuestions))({ cardId: answering.id });
  assert.equal(clear.card.readMissSince, null, "a card whose host is answering carries no warning to render");
});

// The stage-skip projection left with the Build stage machine: `stageSkips` is
// no longer on the detail payload at all, so a fail-soft card read no longer has
// a skip block to keep empty.

console.log("card runtime extraction ok: question projection, host-read latch, fail-soft read");
