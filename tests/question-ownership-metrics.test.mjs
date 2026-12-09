import assert from "node:assert/strict";
import { aggregateShadow } from "../lib/question-ownership-metrics.mjs";

const result = aggregateShadow([
  { cardId: "card_a", kind: "flow", openedAtMs: 0, answeredAtMs: 3_600_000 },
  { cardId: "card_a", kind: "other", openedAtMs: 0, answeredAtMs: 1_800_000 },
  { cardId: "card_b", kind: "flow", openedAtMs: 0, answeredAtMs: 7_200_000 },
  { cardId: "card_b", kind: "flow" },
]);

assert.deepEqual(result.perCard, [
  { cardId: "card_a", flow: 1, total: 2 },
  { cardId: "card_b", flow: 2, total: 2 },
]);
// 1h + 2h of answered flow time; the unanswered flow row adds no hours.
assert.equal(result.parkedHoursOnFlow, 3);

// Rows with no card id are ignored; an empty input is empty output.
assert.deepEqual(aggregateShadow([]), { perCard: [], parkedHoursOnFlow: 0 });
assert.deepEqual(aggregateShadow([{ kind: "flow" }]).perCard, []);
