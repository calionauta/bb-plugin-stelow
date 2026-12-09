import assert from "node:assert/strict";
import {
  POLICY_RULE_IDS,
  POLICY_RULES,
  resolvePolicyDecision,
} from "../lib/question-policy.mjs";

// The table is the single source of decisions: named ids, ordered, first-match.
assert.deepEqual(POLICY_RULE_IDS, [
  "dirty-shared-checkout",
  "transient-run-failure",
  "question-expired-unanswered",
  "host-saturated",
  "done-in-worktree",
]);
assert.equal(POLICY_RULES.length, POLICY_RULE_IDS.length, "every rule has an id");
assert.equal(new Set(POLICY_RULE_IDS).size, POLICY_RULE_IDS.length, "ids are unique");

// A named situation resolves to its own rule and decision.
const dirty = resolvePolicyDecision({ situation: "dirty-shared-checkout" });
assert.equal(dirty.ruleId, "dirty-shared-checkout");
assert.equal(dirty.decision, "use-side-worktree");
assert.equal(dirty.escalate, false, "first answer never escalates");

// First-match order is the array order: find returns the first entry.
const first = POLICY_RULES.find((rule) => rule.when === "host-saturated");
assert.equal(first.id, "host-saturated");
assert.equal(resolvePolicyDecision({ situation: "host-saturated" }).decision, "wait-and-ask-nothing");

// An unknown situation is never guessed.
assert.deepEqual(resolvePolicyDecision({ situation: "nonsense" }), {
  ruleId: null,
  decision: null,
  escalate: false,
  previouslyTried: [],
});

// The same rule answering twice with no progress escalates, carrying evidence.
const again = resolvePolicyDecision({
  situation: "transient-run-failure",
  attempts: 1,
  madeProgress: false,
  previouslyTried: ["retried once, run failed again"],
});
assert.equal(again.escalate, true);
assert.deepEqual(again.previouslyTried, ["retried once, run failed again"]);

// Progress between the two answers keeps it decided, not escalated.
assert.equal(
  resolvePolicyDecision({ situation: "transient-run-failure", attempts: 1, madeProgress: true }).escalate,
  false,
);
