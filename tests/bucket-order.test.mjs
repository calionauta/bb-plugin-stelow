import assert from "node:assert/strict";
import test from "node:test";
import {
  BUCKET_SORT_LAST_CHANGED,
  BUCKET_SORT_NEWEST,
  BUCKET_SORT_OLDEST,
  BUCKET_SORT_OPTIONS,
  BUCKET_SORT_VALUE,
  bucketReasonLine,
  bucketValueSignals,
  normalizeBucketSort,
  orderBucketCards,
} from "../lib/bucket-order.mjs";
import { filterAndGroupBuildCards } from "../lib/build-panel-state.mjs";

/**
 * The Bucket's order is a judgement, so the test is about the judgement.
 *
 * Two things can go wrong with a "worth doing first" sort and both are worse
 * than no sort at all: the key can be a number nobody can explain, and it can be
 * a number that is not reproducible. So this file asserts the order AND the words
 * that justify it — one reason per weight that scored — and it proves
 * reproducibility by running the same call twice on the same clock.
 *
 * Acceptance criterion 4 is the reproducibility one, and it is read two ways, both
 * of them behaviour: the output is equal across two calls while every reachable
 * I/O channel throws if touched, and the module refuses to answer at all without
 * an explicit clock — so a `Date.now()` default added there cannot pass either.
 */

const NOW = Date.UTC(2026, 11, 1);
const DAY = 24 * 60 * 60 * 1000;

function card(overrides = {}) {
  return {
    id: "card_aaaa0001",
    intent: "feature",
    prompt: "",
    displayName: overrides.id ?? "A request",
    createdAt: NOW - DAY,
    updatedAt: NOW - DAY,
    ...overrides,
  };
}

/**
 * Run `body` with every channel an order could reach replaced by a throw, so a
 * `fetch`, a storage read or a hidden clock added to the module fails here instead
 * of passing on whatever machine ran the test.
 */
function withPoisonedChannels(body) {
  const poisoned = ["fetch", "XMLHttpRequest", "localStorage", "sessionStorage"];
  const saved = new Map();
  const boom = () => {
    throw new Error("the order reached a channel it must not touch");
  };
  for (const name of poisoned) {
    saved.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, { value: boom, configurable: true, writable: true });
  }
  const realNow = Date.now;
  Date.now = boom;
  try {
    return body();
  } finally {
    Date.now = realNow;
    for (const name of poisoned) {
      const descriptor = saved.get(name);
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else delete globalThis[name];
    }
  }
}

const threeCards = () => [
  card({ id: "card_bbbb0002", intent: "investigate", createdAt: NOW - 40 * DAY }),
  card({ id: "card_aaaa0001", intent: "bugfix", prompt: "blocked by card_cccc0003", createdAt: NOW - 2 * DAY }),
  card({ id: "card_cccc0003", intent: "feature", createdAt: NOW - 10 * DAY }),
];

test("the value key is reproducible: same cards, same clock, same order", () => {
  const cards = threeCards();
  const first = orderBucketCards(cards, BUCKET_SORT_VALUE, NOW).map((entry) => entry.id);
  const second = orderBucketCards(cards, BUCKET_SORT_VALUE, NOW).map((entry) => entry.id);
  assert.deepEqual(first, second, "the same call on the same clock returns the same order");
  assert.deepEqual(
    [...bucketValueSignals(cards, NOW)],
    [...bucketValueSignals(cards, NOW)],
    "and so do the signals behind it, so the order is not a lucky tie-break",
  );
  assert.notDeepEqual(
    first,
    orderBucketCards(cards, BUCKET_SORT_LAST_CHANGED, NOW).map((entry) => entry.id),
    "and it is not the default order under another name",
  );
});

test("the ordering reaches no network and writes nothing", () => {
  // Behavior rather than a grep of the module's text: every channel an order could
  // reach is poisoned, and the order must come back byte-identical twice over. A
  // `fetch`, a storage read or a `Date.now()` added to the module then throws here
  // instead of quietly making the answer depend on the machine it ran on.
  const cards = threeCards();
  const answers = withPoisonedChannels(() => [
    JSON.stringify(orderBucketCards(cards, BUCKET_SORT_VALUE, NOW)),
    JSON.stringify(orderBucketCards(cards, BUCKET_SORT_VALUE, NOW)),
    JSON.stringify(orderBucketCards(cards, BUCKET_SORT_OLDEST, NOW)),
    JSON.stringify(orderBucketCards(cards, BUCKET_SORT_OLDEST, NOW)),
  ]);
  assert.equal(answers[0], answers[1], "two calls on the same clock and the same cards agree exactly");
  assert.equal(
    answers[2],
    answers[3],
    "and so does a date order, so the guarantee is not the value order's alone",
  );
});

test("the clock is an argument, so neither entry point may guess one", () => {
  const cards = [card({ id: "card_aaaa0001", createdAt: NOW - 2 * DAY })];
  assert.throws(
    () => orderBucketCards(cards, BUCKET_SORT_VALUE),
    /needs the clock it measures age against/,
    "the order refuses to answer without the clock it measures age against",
  );
  assert.throws(
    () => bucketValueSignals(cards),
    /needs the clock it measures age against/,
    "and so do the signals behind it — a `Date.now()` default would turn either throw into an answer",
  );
});

test("a bug fix other cards point at leads an investigation nobody mentions", () => {
  const blocking = card({
    id: "card_aaaa0001",
    intent: "bugfix",
    prompt: "fix the shared checkout",
    createdAt: NOW - 2 * DAY,
  });
  const investigating = card({ id: "card_bbbb0002", intent: "investigate", createdAt: NOW - 2 * DAY });
  const dependents = [
    card({ id: "card_cccc0003", prompt: "needs card_aaaa0001 first" }),
    card({ id: "card_dddd0004", prompt: "also needs card_aaaa0001 first" }),
  ];
  const ordered = orderBucketCards([investigating, blocking, ...dependents], BUCKET_SORT_VALUE, NOW);
  assert.equal(ordered[0].id, "card_aaaa0001", "the bug fix two other cards name comes first");
  assert.equal(ordered.at(-1).id, "card_bbbb0002", "the unmentioned investigation comes last");
});

test("every card that scores says why, in words", () => {
  const blocker = card({
    id: "card_aaaa0001",
    intent: "bugfix",
    prompt: "fix the header",
    createdAt: NOW - 34 * DAY,
  });
  const dependent = card({ id: "card_cccc0003", prompt: "card_aaaa0001 blocks this", createdAt: NOW });
  const signals = bucketValueSignals([blocker, dependent], NOW);
  const reasons = signals.get("card_aaaa0001").reasons.map((reason) => reason.text);
  assert.deepEqual(
    reasons,
    ["bug fix", "named by 1 card", "parked 34 days"],
    "the reasons name the intent, the one card that points at it, and how long it has waited",
  );
  assert.equal(
    signals.get("card_aaaa0001").score,
    4 + 3 + 1,
    "and the score is exactly the weights of those reasons: bug fix 4, named-by 3, one month parked 1",
  );
  assert.equal(
    bucketReasonLine(signals.get("card_aaaa0001"), BUCKET_SORT_VALUE),
    "intent: bug fix · named by 1 card · parked 34 days",
    "the tile's own line carries all of them once the value order is what placed it",
  );
});

test("the score is the sum of the printed reasons, even where a cap bites", () => {
  // The earlier version of this claim used a fixture where no cap could be reached,
  // so it asserted the identity on the one input that could not violate it. Here
  // every cap is exceeded at once: four referrers (cap 3), six named files (cap 3),
  // two hundred days parked (cap 3 months).
  const crowded = card({
    id: "card_aaaa0001",
    intent: "bugfix",
    prompt: "lib/a.mjs lib/b.mjs lib/c.mjs lib/d.mjs lib/e.mjs lib/f.mjs",
    createdAt: NOW - 200 * DAY,
  });
  const referrers = ["card_r1", "card_r2", "card_r3", "card_r4"].map((id) =>
    card({ id, prompt: "this needs card_aaaa0001 first", createdAt: NOW }));
  const signal = bucketValueSignals([crowded, ...referrers], NOW).get("card_aaaa0001");
  const summed = signal.reasons.reduce((total, reason) => total + reason.points, 0);
  assert.equal(signal.score, summed, "the score is the sum of the reasons' own points");
  assert.equal(signal.score, 4 + 9 + 3 + 3, "bug fix 4, four referrers capped to 3×3, six files capped to 3×1, "
    + "200 days capped to 3 months");
  // Both numbers, because both are true and they are different facts: how many cards
  // point at it, and how many of them the position was bought with.
  assert.equal(
    bucketReasonLine(signal, BUCKET_SORT_VALUE),
    "intent: bug fix · named by 4 cards, 3 counted · names 6 files, 3 counted · parked 200 days, 3 months counted",
    "a cap that stopped a count from counting for more says so, rather than letting the line imply "
    + "the uncapped total",
  );
});

test("a reason that moved the score by nothing is not printed", () => {
  // Under a month earns no age points, so the tile must not name a wait as though it
  // had been one of the reasons — the failure mode the caps above create if the line
  // and the points are allowed to disagree.
  const young = card({ id: "card_aaaa0001", intent: "feature", createdAt: NOW - 5 * DAY });
  const signal = bucketValueSignals([young], NOW).get("card_aaaa0001");
  assert.equal(signal.score, 3, "only the intent scored");
  assert.equal(
    bucketReasonLine(signal, BUCKET_SORT_VALUE),
    "intent: feature",
    "and the line names only that, not a five-day wait worth zero",
  );
});

test("an intent outside the table scores nothing and claims nothing", () => {
  // `intent` arrives from a DB row, and the table is a plain object literal, so an
  // inherited key (`constructor`, `toString`, …) must not read as a weight: that
  // yielded a NaN score and a reason with no text on the shipped code, which sorted
  // as 0 and rendered an empty line.
  for (const intent of ["constructor", "toString", "hasOwnProperty", "unknown-intent"]) {
    const signal = bucketValueSignals([card({ id: "card_aaaa0001", intent, createdAt: NOW })], NOW)
      .get("card_aaaa0001");
    assert.equal(Number.isNaN(signal.score), false, `"${intent}" must not produce a NaN score`);
    assert.equal(signal.score, 0, `"${intent}" is not a weight`);
    assert.deepEqual(signal.reasons, [], `"${intent}" must not claim a reason`);
    assert.equal(
      bucketReasonLine(signal, BUCKET_SORT_VALUE),
      null,
      `"${intent}" must yield no line at all, rather than an empty one`,
    );
  }
});

test("a date order does not repeat what the tile already states", () => {
  const parked = card({ id: "card_aaaa0001", intent: "bugfix", createdAt: NOW - 34 * DAY });
  const original = card({ id: "card_cccc0004", displayName: "A request", createdAt: NOW - 40 * DAY });
  const repeat = card({ id: "card_aaaa0001", intent: "bugfix", displayName: "a request", createdAt: NOW - 34 * DAY });
  const signals = bucketValueSignals([parked, original, repeat], NOW);
  assert.equal(
    bucketReasonLine(signals.get("card_aaaa0001"), BUCKET_SORT_VALUE),
    "intent: bug fix · duplicate of an older card here · parked 34 days",
    "under the value order every reason that scored is shown, so the score can be retraced",
  );
  assert.equal(
    bucketReasonLine(signals.get("card_aaaa0001"), BUCKET_SORT_OLDEST),
    "duplicate of an older card here",
    "under a date order the score's parts stay quiet — the intent already has a pill and the idle "
    + "time is already on the tile — but a duplicate still warns the reader",
  );
  assert.equal(
    bucketReasonLine(signals.get("card_cccc0004"), BUCKET_SORT_OLDEST),
    null,
    "and a card with nothing left to warn about carries no line at all",
  );
});

test("a duplicate request ranks below the card it repeats, and says so", () => {
  const original = card({
    id: "card_aaaa0001",
    intent: "investigate",
    displayName: "Fix the header",
    createdAt: NOW - 5 * DAY,
  });
  const repeat = card({
    id: "card_bbbb0002",
    intent: "investigate",
    displayName: "fix the   HEADER",
    createdAt: NOW - 2 * DAY,
  });
  const signals = bucketValueSignals([original, repeat], NOW);
  assert.ok(
    signals.get("card_bbbb0002").score < signals.get("card_aaaa0001").score,
    "the newer copy of one title scores below the older one",
  );
  assert.ok(
    signals.get("card_bbbb0002").reasons.some((reason) => reason.text === "duplicate of an older card here"),
    "and it says why it lost, rather than losing points silently",
  );
  assert.ok(
    !signals.get("card_aaaa0001").reasons.some((reason) => reason.kind === "duplicate"),
    "while the card it repeats is not itself called a duplicate",
  );
});

test("a date order is a date order, and the bucket defaults to last changed", () => {
  const older = card({ id: "card_aaaa0001", createdAt: NOW - 9 * DAY, updatedAt: NOW - DAY });
  const newer = card({ id: "card_bbbb0002", createdAt: NOW - 2 * DAY, updatedAt: NOW - 7 * DAY });
  assert.deepEqual(
    orderBucketCards([older, newer], BUCKET_SORT_OLDEST, NOW).map((entry) => entry.id),
    ["card_aaaa0001", "card_bbbb0002"],
    "oldest first orders by the card's own creation date, not by its last write",
  );
  assert.deepEqual(
    orderBucketCards([older, newer], BUCKET_SORT_NEWEST, NOW).map((entry) => entry.id),
    ["card_bbbb0002", "card_aaaa0001"],
    "newest first is its reverse",
  );
  assert.deepEqual(
    orderBucketCards([older, newer], undefined, NOW).map((entry) => entry.id),
    ["card_aaaa0001", "card_bbbb0002"],
    "and the default is the board's existing order, newest write first",
  );
  assert.equal(
    normalizeBucketSort("worth-doing"),
    BUCKET_SORT_LAST_CHANGED,
    "an unknown choice falls back to the default rather than emptying the bucket",
  );
});

test("the control offers four orders, and each explains itself", () => {
  assert.deepEqual(
    BUCKET_SORT_OPTIONS.map((option) => option.id),
    [BUCKET_SORT_LAST_CHANGED, BUCKET_SORT_OLDEST, BUCKET_SORT_NEWEST, BUCKET_SORT_VALUE],
    "the four the ticket names, in the order the control shows them",
  );
  for (const option of BUCKET_SORT_OPTIONS) {
    assert.ok(option.hint.length > 20, `${option.id} says what it means where it is chosen`);
  }
});

test("the board's bucket column is ordered by the shared function, and no other column moves", () => {
  const filters = {
    columns: ["inbox", "analysis"],
    projectIds: [],
    intents: [],
    statuses: [],
    activities: [],
    stages: [],
    attention: false,
  };
  const parked = { status: "draft", stage: "", activity: "idle", workerThreadId: null };
  // The load-bearing fixture: two inbox cards with the SAME `updatedAt`. The shared
  // `orderBucketCards` breaks that tie by id, so it returns them id-ordered; a plain
  // inline `updatedAt` sort is stable and leaves them in input order. Distinct
  // timestamps cannot tell the two implementations apart — the default bucket order
  // IS last-changed — which is why this test passed before it was written this way.
  const cards = [
    { ...card({ id: "card_zzzz0002", ...parked, updatedAt: NOW - DAY }), status: "draft" },
    { ...card({ id: "card_aaaa0001", ...parked, updatedAt: NOW - DAY }), status: "draft" },
    // Distinct work-column clocks, so "the other column did not move" is a claim.
    { ...card({ id: "card_cccc0003", updatedAt: NOW - 2 * DAY }), status: "in-progress", stage: "execution" },
    { ...card({ id: "card_dddd0004", updatedAt: NOW - 1 * DAY }), status: "in-progress", stage: "execution" },
  ];
  const groups = filterAndGroupBuildCards(cards, filters);
  assert.deepEqual(
    groups.inbox.map((entry) => entry.id),
    ["card_aaaa0001", "card_zzzz0002"],
    "the bucket column is ordered by the shared function, not by a second copy of it: an inline "
    + "updatedAt sort would be stable and leave the input order (zzzz, aaaa) untouched",
  );
  assert.deepEqual(
    orderBucketCards(groups.inbox).map((entry) => entry.id),
    groups.inbox.map((entry) => entry.id),
    "and that is the same answer the shared function gives on its own, so the board and the modal "
    + "cannot drift apart",
  );
  assert.deepEqual(
    groups.analysis.map((entry) => entry.id),
    ["card_dddd0004", "card_cccc0003"],
    "while a work column keeps the newest-write-first order it has always kept",
  );
  assert.deepEqual(
    filterAndGroupBuildCards(cards, filters).inbox.map((entry) => entry.id),
    groups.inbox.map((entry) => entry.id),
    "and the board column keeps that order under the DEFAULT sort — a control inside the modal "
    + "must not reorder the board behind it",
  );
});
