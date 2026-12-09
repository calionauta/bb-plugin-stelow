import assert from "node:assert/strict";
import {
  aggregateShadow,
  shadowRowsFromActions,
} from "../lib/question-ownership-metrics.mjs";

const row = (cardId, kind, at) => ({ cardId, kind, at });

// Pairing reads the action log's own rows: an ownership row immediately before
// a question.asked marks that ask `flow`; the following close row ends it.
assert.deepEqual(
  shadowRowsFromActions([
    row("card_a", "question.ownership", 1_000),
    row("card_a", "question.asked", 2_000),
    row("card_a", "question.answered", 5_000),
  ]),
  [{ cardId: "card_a", kind: "flow", openedAtMs: 2_000, answeredAtMs: 5_000 }],
);

// An ask with no shadow record is still an ask, but `other`: the measurement
// counts every question and only sums parked hours on the flow ones.
assert.deepEqual(
  shadowRowsFromActions([
    row("card_a", "question.asked", 2_000),
    row("card_a", "question.expired", 9_000),
  ]),
  [{ cardId: "card_a", kind: "other", openedAtMs: 2_000, answeredAtMs: 9_000 }],
);

// A shadow record with no ask behind it means the ask was refused after it was
// classified: nothing reached the person, so it is dropped, never counted.
assert.deepEqual(
  shadowRowsFromActions([row("card_a", "question.ownership", 1_000)]),
  [],
);

// `question.persisted` closes an open ask exactly like an answer: the question
// moved onto the card, and the wait ended when it did.
assert.deepEqual(
  shadowRowsFromActions([
    row("card_a", "question.ownership", 1_000),
    row("card_a", "question.asked", 2_000),
    row("card_a", "question.persisted", 8_000),
  ]),
  [{ cardId: "card_a", kind: "flow", openedAtMs: 2_000, answeredAtMs: 8_000 }],
);

// A shadow record marks one ask, not every ask after it on that card.
assert.deepEqual(
  shadowRowsFromActions([
    row("card_a", "question.ownership", 1_000),
    row("card_a", "question.asked", 2_000),
    row("card_a", "question.answered", 3_000),
    row("card_a", "question.asked", 4_000),
    row("card_a", "question.answered", 5_000),
  ]),
  [
    { cardId: "card_a", kind: "flow", openedAtMs: 2_000, answeredAtMs: 3_000 },
    { cardId: "card_a", kind: "other", openedAtMs: 4_000, answeredAtMs: 5_000 },
  ],
);

// Cards never cross-pair: each card's rows are paired inside that card, even
// when the log interleaves the two cards' events.
const newestFirst = [
  row("card_b", "question.persisted", 4_000),
  row("card_a", "question.answered", 3_000),
  row("card_a", "question.asked", 2_500),
  row("card_b", "question.asked", 2_000),
  row("card_b", "question.ownership", 1_500),
  row("card_a", "question.ownership", 1_000),
];
const byCard = (rows) => rows.sort((left, right) => left.cardId.localeCompare(right.cardId));
const paired = byCard(shadowRowsFromActions(newestFirst));
assert.deepEqual(paired, [
  { cardId: "card_a", kind: "flow", openedAtMs: 2_500, answeredAtMs: 3_000 },
  { cardId: "card_b", kind: "flow", openedAtMs: 2_000, answeredAtMs: 4_000 },
]);
// The action log returns newest-first; the pairing sorts per card, so feeding
// the same rows oldest-first must produce the same result.
assert.deepEqual(byCard(shadowRowsFromActions([...newestFirst].reverse())), paired);

// The paired rows are what the metric folds: one flow ask parked for an hour.
const flowPair = shadowRowsFromActions([
  row("card_a", "question.ownership", 0),
  row("card_a", "question.asked", 2_000),
  row("card_a", "question.answered", 3_602_000),
]);
assert.equal(aggregateShadow(flowPair).perCard[0].flow, 1);
assert.equal(aggregateShadow(flowPair).parkedHoursOnFlow, 1);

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
