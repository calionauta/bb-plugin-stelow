import assert from "node:assert/strict";
import {
  DECISION_POINT_RETRY_TRANSIENT,
  getDecisionPoint,
  isDecisionPoint,
  modesForPoint,
  resolveRetryTransient,
  retryTransientQuestions,
} from "../lib/decision-points.mjs";

assert.equal(isDecisionPoint(DECISION_POINT_RETRY_TRANSIENT), true, "retry-transient is registered");
assert.ok(getDecisionPoint(DECISION_POINT_RETRY_TRANSIENT), "retry-transient resolves in the registry");
assert.deepEqual(modesForPoint(DECISION_POINT_RETRY_TRANSIENT), ["rules", "api"], "retry-transient refuses preset mode");

// Retry-transient: one Noul, fail-fast everywhere except confident transient.
const retryQuestion = retryTransientQuestions();
assert.equal(retryQuestion.transient.type, "noul", "retry asks one yes/no question");
assert.match(retryQuestion.transient.instructions, /transient/i, "the question names transience");
assert.deepEqual(
  resolveRetryTransient({ apiNoul: 0.9, routeAt: 0.7 }),
  { retry: true, source: "api", confidence: 0.9 },
  "confident transient spends budget",
);
assert.deepEqual(
  resolveRetryTransient({ apiNoul: 0.5, routeAt: 0.7 }).retry,
  false,
  "low confidence keeps fail-fast",
);
assert.deepEqual(
  resolveRetryTransient({ apiNoul: null, routeAt: 0.7 }),
  { retry: false, source: "rules" },
  "missing answer degrades to rules",
);
assert.equal(
  resolveRetryTransient({ apiNoul: "0.9", routeAt: 0.7 }).retry,
  false,
  "non-numeric answers never retry",
);
assert.equal(
  getDecisionPoint(DECISION_POINT_RETRY_TRANSIENT).defaultThresholds.routeAt,
  0.7,
  "retry spends budget only at high confidence",
);

console.log("decision new points test ok: retry-transient registry, builder, resolver");
