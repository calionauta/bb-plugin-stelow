import assert from "node:assert/strict";
import {
  DECISION_POINTS,
  DECISION_POINT_QUESTION_OWNERSHIP,
  getDecisionPoint,
  isDecisionPoint,
  modesForPoint,
  questionKindsForPoint,
} from "../lib/decision-points.mjs";

assert.equal(DECISION_POINT_QUESTION_OWNERSHIP, "question-ownership");
assert.equal(isDecisionPoint("question-ownership"), true);

const point = getDecisionPoint("question-ownership");
assert.ok(point, "the point is registered");
assert.equal(point.defaultMode, "rules", "deterministic rules first; no model call by default");
assert.ok(modesForPoint("question-ownership").includes("rules"));
assert.ok(!modesForPoint("question-ownership").includes("preset"), "not a preset-hot path");
assert.deepEqual(questionKindsForPoint("question-ownership"), ["choice"]);

// The invariant: no point sits at a stage transition or artifact acceptance.
// The registry entry carries no transition/approval coupling — a point that
// gated a transition would have to name one, and none does.
const approvalFields = ["transition", "approves", "artifact", "gate"];
for (const entry of DECISION_POINTS) {
  for (const field of approvalFields) {
    assert.equal(Object.hasOwn(entry, field), false, `${entry.id} must not carry ${field}`);
  }
}
