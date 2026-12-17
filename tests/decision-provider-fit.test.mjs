import assert from "node:assert/strict";
import { providerServesPoint } from "../lib/decision-api.mjs";
import {
  DECISION_POINTS,
  autoContinueQuestions,
  needsSchemaForPoint,
  pointsServedBySchema,
  questionKindsForPoint,
  retryTransientQuestions,
  severityBumpQuestions,
} from "../lib/decision-points.mjs";
import {
  criteriaEvidenceQuestion,
  semanticCriterionToScore,
} from "../lib/skill-criteria.mjs";

// Provider fit is mechanical: labels-schema answers Choice only.
assert.equal(providerServesPoint("classifier", ["choice"]), true, "labels serve Choice points");
assert.equal(providerServesPoint("classifier", ["noul"]), false, "labels cannot serve Noul points");
assert.equal(providerServesPoint("classifier", ["score", "noul"]), false, "labels cannot serve Score points");
assert.equal(providerServesPoint("simplejev", ["noul"]), true, "jev-schema serves everything");
assert.equal(providerServesPoint("jev", ["score"]), true, "keyed jev serves everything");
assert.equal(providerServesPoint("mystery", ["noul"]), true, "unknown providers degrade to the jev default");
assert.equal(providerServesPoint("classifier", []), false, "empty kinds never claim fit");

// Declared needs match the builders' real output: a builder that drifts
// its question type without updating its entry fails here, not in prod.
function builtKinds(questions) {
  return [...new Set(Object.values(questions).map((question) => question.type))].sort();
}
const cases = [
  ["auto-continue", autoContinueQuestions()],
  ["inbox-severity", severityBumpQuestions()],
  ["retry-transient", retryTransientQuestions()],
];
for (const [id, questions] of cases) {
  assert.deepEqual(builtKinds(questions), [...questionKindsForPoint(id)].sort(), `${id} builders match declared kinds`);
}
assert.deepEqual(
  [...builtKinds(semanticCriterionToScore({ id: "x", text: "y" })), ...builtKinds(criteriaEvidenceQuestion())].sort(),
  [...questionKindsForPoint("artifact-criteria")].sort(),
  "criteria builders match declared kinds",
);

// needsSchema derives from kinds.
assert.equal(needsSchemaForPoint("auto-continue"), "jev", "veto needs jev-schema");
assert.equal(needsSchemaForPoint("retry-transient"), "jev", "retry needs jev-schema");
assert.equal(needsSchemaForPoint("artifact-criteria"), "jev", "criteria need jev-schema");
assert.equal(
  needsSchemaForPoint("strategy-suggestion"),
  "jev",
  "one yes/no per candidate needs jev-schema, so a labels provider keeps the shortlist",
);
assert.equal(needsSchemaForPoint("no-such-point"), "jev", "unknown points fail closed");

// The served list is derived, never pasted: no current point is Choice-only.
assert.deepEqual(
  pointsServedBySchema("labels"),
  [],
  "labels serve no current point",
);
assert.equal(
  pointsServedBySchema("jev").length,
  DECISION_POINTS.length,
  "jev-schema serves every registered point",
);

console.log("decision provider fit test ok: mechanical fit, builder consistency, derived lists");
