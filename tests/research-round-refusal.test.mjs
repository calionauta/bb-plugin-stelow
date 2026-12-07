import assert from "node:assert/strict";
import test from "node:test";
import { createResearchStrategyRoundHandler } from "../server/runtime/research-strategy-rounds.ts";

// One writer to the plan. While a plan still owes rounds, a manual "Explore
// another strategy" would run a strategy twice or reorder the chain, so it is
// refused with the remaining steps named — and the sweep, which IS the plan, is
// allowed through the same door.

function handler(card) {
  return createResearchStrategyRoundHandler({
    getCard: () => card,
    errors: { cardNotFound: "card not found", cardArchived: "card is archived" },
  });
}

test("a manual round is refused while the plan owes steps, and names them", async () => {
  const run = handler({
    kind: "research",
    status: "in-progress",
    research_strategy: "pricing",
    research_plan: JSON.stringify({ steps: ["ads", "promotions"], attempts: 0 }),
  });
  const result = await run({ cardId: "card-1", strategy: "pricing" });
  assert.equal(result.ok, false);
  assert.match(result.error, /still running its plan/);
  assert.match(result.error, /ads, promotions/, "the refusal names what is left");
});

test("the sweep's own round bypasses the manual-only guard", async () => {
  const run = handler({
    kind: "research",
    status: "in-progress",
    research_strategy: "pricing",
    research_plan: JSON.stringify({ steps: ["ads"], attempts: 0 }),
  });
  // The rest of the machinery is absent here; what matters is that the plan
  // refusal did NOT fire for the plan's own step.
  const result = await run({ cardId: "card-1", strategy: "ads", viaPlan: true })
    .catch(() => ({ ok: false, error: "threw further down" }));
  assert.doesNotMatch(String(result.error ?? ""), /still running its plan/);
});

test("with an empty plan the manual round is allowed through", async () => {
  const run = handler({
    kind: "research",
    status: "in-progress",
    research_strategy: "pricing",
    research_plan: null,
  });
  const result = await run({ cardId: "card-1", strategy: "pricing" })
    .catch(() => ({ ok: false, error: "threw further down" }));
  assert.doesNotMatch(String(result.error ?? ""), /still running its plan/);
});
