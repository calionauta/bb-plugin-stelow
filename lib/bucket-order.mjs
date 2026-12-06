/**
 * What the Bucket is worth doing first, as a key a reader can check.
 *
 * The Bucket is where requests sit before anyone starts them, so its order is a
 * judgement about value — and a judgement nobody can explain is worse than no
 * ordering at all. So every weight below is derived from what the card already
 * holds (its intent, the references in its own prompt, its twin in the same
 * list, its parked clock), it costs no model call and no second read, and every
 * point a card earns arrives with the words that say why — a `points` field on
 * the reason, so the score is the sum of `reasons[].points` by construction
 * rather than by promise. A count that a cap stopped counting for more says both
 * numbers ("named by 6 cards, 3 counted"), because the true count is the fact and
 * the counted amount is what the position was bought with.
 *
 * One module drives both orders that need it: this orders the Bucket modal, and
 * `filterAndGroupBuildCards` uses the same functions for its inbox group, so the
 * category grouping and the whole-bucket order cannot drift apart.
 *
 * This module imports nothing on purpose. Given the same cards and the same
 * clock it returns the same order, with no network call and no database write —
 * which its test asserts by poisoning every channel the order could reach, and
 * by calling it without a clock, which must throw rather than guess.
 */

export const BUCKET_SORT_LAST_CHANGED = "last-changed";
export const BUCKET_SORT_OLDEST = "oldest";
export const BUCKET_SORT_NEWEST = "newest";
export const BUCKET_SORT_VALUE = "value";

/** The board's existing order. A reader who has chosen nothing keeps it. */
export const DEFAULT_BUCKET_SORT = BUCKET_SORT_LAST_CHANGED;

/**
 * The four orders the control offers. `hint` is rendered under the control, so
 * the value order explains itself where it is chosen rather than in a tooltip
 * nobody opens.
 */
export const BUCKET_SORT_OPTIONS = [
  {
    id: BUCKET_SORT_LAST_CHANGED,
    label: "Last changed",
    hint: "Newest write first — the order the board keeps.",
  },
  {
    id: BUCKET_SORT_OLDEST,
    label: "Oldest first",
    hint: "Captured longest ago first, by the card's own creation date.",
  },
  {
    id: BUCKET_SORT_NEWEST,
    label: "Newest first",
    hint: "Captured most recently first, by the card's own creation date.",
  },
  {
    id: BUCKET_SORT_VALUE,
    label: "Worth doing first",
    hint: "A bug fix, or a request other cards depend on, outranks an investigation. "
      + "Each card names below what it earned.",
  },
];

/**
 * What each intent is worth, in the words the tiles already use for it.
 *
 * A bug fix unblocks work that is already moving, so it leads; an investigation
 * commits to nothing yet, so it waits. The weight travels WITH its label because
 * the score has to be explainable: if the intent decided the position, the card
 * says the intent. An intent missing from this table scores nothing and claims
 * nothing.
 */
const INTENT_WEIGHT = {
  bugfix: { weight: 4, label: "bug fix" },
  feature: { weight: 3, label: "feature" },
  "new-product": { weight: 3, label: "new product" },
  refactor: { weight: 1, label: "refactor" },
  investigate: { weight: 1, label: "investigate" },
};

const REFERRAL_WEIGHT = 3;
const REFERRAL_CAP = 3;
const NAMED_FILE_WEIGHT = 1;
const NAMED_FILE_CAP = 3;
const NAMED_CARD_WEIGHT = 1;
const NAMED_CARD_CAP = 2;
const DUPLICATE_WEIGHT = -3;
const AGE_STEP_DAYS = 30;
const AGE_WEIGHT_CAP = 3;

const DAY_MS = 24 * 60 * 60 * 1000;

/** A card id named in a prompt: the cards a request depends on or blocks. */
const CARD_REFERENCE = /\bcard_[a-z0-9]{4,}\b/g;
/** A repository path named in a prompt: how concrete the request already is. */
const FILE_REFERENCE = /\b(?:lib|server|components|tests|docs|scripts)\/[\w./-]*\.\w+\b/g;

function numberOrZero(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

/** The card's own creation date, with the last write as the fallback clock. */
function parkedAt(card) {
  const created = card?.createdAt;
  return typeof created === "number" && created > 0 ? created : numberOrZero(card?.updatedAt);
}

function promptOf(card) {
  return typeof card?.prompt === "string" ? card.prompt : "";
}

/** A title reduced to what makes two requests the same one. */
function titleKey(card) {
  const title = card?.displayName ?? card?.name;
  return typeof title === "string" ? title.trim().toLowerCase().replace(/\s+/g, " ") : "";
}

function distinctMatches(text, pattern) {
  return new Set(text.match(pattern) ?? []).size;
}

function plural(count, noun) {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

/**
 * A count, and — when a cap stopped it counting for more — the amount that did.
 *
 * Both halves matter: the true count is the fact about the card, and the counted
 * amount is what the position was bought with. Printing only the first would let
 * "named by 6 cards" imply 18 points on a card that scored 9; printing only the
 * second would misreport how many cards actually name it.
 */
function counted(prefix, total, scored, noun) {
  const fact = `${prefix} ${plural(total, noun)}`;
  return scored < total ? `${fact}, ${scored} counted` : fact;
}

/** The card's intent weight, and only when the table really carries that key. */
function intentOf(card) {
  const key = card?.intent;
  return typeof key === "string" && Object.hasOwn(INTENT_WEIGHT, key)
    ? INTENT_WEIGHT[key]
    : null;
}

/**
 * How many cards in this list name each card id.
 *
 * The direction is the only one prose can be trusted about: a prompt that names a
 * card id says "this touches that card", and which of the two is waiting on the
 * other is a claim a regex cannot make. So the signal is "other cards name it"
 * — the request something else already points at — and never "this blocks that".
 */
function referrerCounts(cards) {
  const counts = new Map();
  for (const card of cards) {
    for (const id of new Set(promptOf(card).match(CARD_REFERENCE) ?? [])) {
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
  }
  return counts;
}

/** Cards grouped by title, so a repeat request can be recognised as one. */
function titleIndex(cards) {
  const index = new Map();
  for (const card of cards) {
    const key = titleKey(card);
    if (!key) continue;
    index.set(key, [...(index.get(key) ?? []), card]);
  }
  return index;
}

/** True when an older card in the same list already asks for the same thing. */
function isDuplicate(card, titles) {
  return (titles.get(titleKey(card)) ?? []).some(
    (other) => other !== card && parkedAt(other) < parkedAt(card),
  );
}

/**
 * A card's signals, plus the words and points behind every part of the score.
 *
 * The score is DERIVED from `reasons` rather than accumulated alongside them, so
 * "the score is the sum of the reasons printed" is a property of the shape and
 * not a promise the numbers are trusted to keep. Each reason carries the points
 * it contributed, which is what makes that sum checkable from the outside.
 */
function signalsFor(card, referrers, titles, now) {
  const reasons = [];
  const add = (kind, text, points) => {
    if (points !== 0) reasons.push({ kind, text, points });
  };
  const intent = intentOf(card);
  if (intent) add("intent", intent.label, intent.weight);
  const namedBy = referrers.get(card.id) ?? 0;
  if (namedBy > 0) {
    const countedBy = Math.min(REFERRAL_CAP, namedBy);
    add("referenced", counted("named by", namedBy, countedBy, "card"), countedBy * REFERRAL_WEIGHT);
  }
  const files = distinctMatches(promptOf(card), FILE_REFERENCE);
  if (files > 1) {
    const countedFiles = Math.min(NAMED_FILE_CAP, files);
    add("files", counted("names", files, countedFiles, "file"), countedFiles * NAMED_FILE_WEIGHT);
  }
  const named = distinctMatches(promptOf(card), CARD_REFERENCE);
  if (named > 0) {
    const countedCards = Math.min(NAMED_CARD_CAP, named);
    add("names", counted("names", named, countedCards, "card"), countedCards * NAMED_CARD_WEIGHT);
  }
  if (isDuplicate(card, titles)) {
    add("duplicate", "duplicate of an older card here", DUPLICATE_WEIGHT);
  }
  // A month is the first age that is worth anything, so a younger card says
  // nothing: a reason that moved the score by zero would be a claim about the
  // position that is not true.
  const days = Math.floor(Math.max(0, now - parkedAt(card)) / DAY_MS);
  const months = Math.floor(days / AGE_STEP_DAYS);
  if (months >= 1) {
    const countedMonths = Math.min(AGE_WEIGHT_CAP, months);
    const wait = `parked ${plural(days, "day")}`;
    add(
      "age",
      countedMonths < months ? `${wait}, ${countedMonths} months counted` : wait,
      countedMonths,
    );
  }
  const score = reasons.reduce((total, reason) => total + reason.points, 0);
  return { score, reasons };
}

/**
 * Every card's key and the words that justify it.
 *
 * `now` is a required argument rather than `Date.now()` read here: the order is
 * then a pure function of these cards and that clock, which is what lets a test
 * pin it and what keeps the module free of I/O and of a hidden clock. The two
 * callers that want a card's age (the bucket modal, the board's grouping) read
 * the clock themselves, at the edge where reading it is honest.
 */
export function bucketValueSignals(cards, now) {
  if (!Number.isFinite(now)) {
    throw new Error("bucketValueSignals needs the clock it measures age against");
  }
  const referrers = referrerCounts(cards);
  const titles = titleIndex(cards);
  return new Map(cards.map((card) => [card.id, signalsFor(card, referrers, titles, now)]));
}

export function normalizeBucketSort(value) {
  return BUCKET_SORT_OPTIONS.some((option) => option.id === value)
    ? value
    : DEFAULT_BUCKET_SORT;
}

export function bucketSortOption(sort) {
  const id = normalizeBucketSort(sort);
  return BUCKET_SORT_OPTIONS.find((option) => option.id === id) ?? BUCKET_SORT_OPTIONS[0];
}

/**
 * The sentence a tile carries under it, or null when it has nothing to add.
 *
 * Under the value order every reason that scored is shown, because every one of
 * them moved the card: the intent word, the count of cards that name it, the
 * files it touches, how long it has waited, and whether it repeats an older card.
 *
 * Under a date order none of those moved it — the dates did — so a line claiming
 * them would be a claim about position the order did not make, and the intent is
 * already a pill on the tile. What survives every order is the duplicate warning,
 * which is not a claim about position and is worth knowing whichever way the
 * bucket is read.
 *
 * The wait is among the suppressed ones, and the honest reason is NOT that the
 * tile already covers it. A bucket tile does show a wait, but from a different
 * clock and with a different meaning: `idleDurationLabel` renders for any card
 * whose `activity` is `idle` — which a never-started card is — and falls back to
 * `updatedAt` when `lastIdleAt` is absent, as it always is for a card with no
 * worker. So the tile's duration says "how long since this row was last written",
 * and a poll that touches the row moves it; this key measures the request's whole
 * life from `createdAt`, which nothing rewrites. They agree only when the row has
 * not been touched since it was captured.
 *
 * Under a date order the line still stays quiet, for a reason that does not depend
 * on the tile: the dates placed the card, so printing the age would read as a
 * justification when it was only an observation. Where the wait IS the reason,
 * which is the value order, it is always printed — and printed from `createdAt`,
 * so the number the order used is the number the reader sees.
 *
 * The intent is the one reason the tile already shows as a chip, so it is printed
 * as `intent: <label>`: the reader sees it is a factor in the position, not a
 * second copy of the chip. Every reason still prints, which keeps the property
 * that the score is the sum of the line — dropping one would hide part of the
 * arithmetic the reader is being asked to trust.
 */
export function bucketReasonLine(signal, sort = DEFAULT_BUCKET_SORT) {
  if (!signal) return null;
  const shown = normalizeBucketSort(sort) === BUCKET_SORT_VALUE
    ? signal.reasons
    : signal.reasons.filter((reason) => reason.kind === "duplicate");
  const texts = shown
    .map((reason) => (reason.kind === "intent" ? `intent: ${reason.text}` : reason.text))
    .filter((text) => text.length > 0);
  // Empty rather than null would render an empty <p> under the tile, which reads
  // as a rendering fault rather than as a card with nothing to add.
  return texts.length > 0 ? texts.join(" · ") : null;
}

/** A fixed final tie-break, so an order never depends on the input's order. */
function byId(left, right) {
  if (left.id === right.id) return 0;
  return left.id < right.id ? -1 : 1;
}

export function orderBucketCards(cards, sort, now) {
  const mode = normalizeBucketSort(sort);
  if (mode === BUCKET_SORT_VALUE) {
    const signals = bucketValueSignals(cards, now);
    return [...cards].sort((left, right) => (
      (signals.get(right.id)?.score ?? 0) - (signals.get(left.id)?.score ?? 0)
      || parkedAt(left) - parkedAt(right)
      || byId(left, right)
    ));
  }
  if (mode === BUCKET_SORT_OLDEST) {
    return [...cards].sort((left, right) => parkedAt(left) - parkedAt(right) || byId(left, right));
  }
  if (mode === BUCKET_SORT_NEWEST) {
    return [...cards].sort((left, right) => parkedAt(right) - parkedAt(left) || byId(left, right));
  }
  return [...cards].sort(
    (left, right) => numberOrZero(right.updatedAt) - numberOrZero(left.updatedAt) || byId(left, right),
  );
}
