/**
 * Which captured requests repeat each other, and which name something the
 * repository already has — decided from the cards' own text, with no model call.
 *
 * The Bucket is where requests wait, so it accumulates the same request twice and
 * keeps asking for work that landed months ago. Both are answerable without
 * reading the code, which is why they belong here rather than behind a paid
 * classification: two requests that ask for the same thing share their content
 * words, and a card that quotes a UI string names something `git grep` can find.
 *
 * Every verdict this module produces carries the evidence it was decided on —
 * the shared words, the quoted string, the commit. A flag a reader cannot check
 * is worse than no flag, so nothing here returns a bare score.
 *
 * Measured against the 12 parked cards in the author's own store, with the
 * tokenizer below (the commands and numbers are in `docs/bucket-triage.md`):
 * the highest-scoring pair of genuinely different requests scores 0.308, and a
 * re-filing of the same request scores 1.000. The gate sits at 0.55, inside that
 * gap. It matches a request whose WORDING is close — a copy, a re-ordering, the
 * same request with a clause added. A paraphrase in different words scores 0.25
 * or lower and is NOT flagged; that is the deliberate limit of a lexical check,
 * and lowering the gate to chase it starts pairing cards that share only a topic.
 *
 * Like `bucket-order.mjs` this module imports nothing and reads no clock, so its
 * output is a function of its arguments alone.
 */

/** Overlap at or above this fraction marks two cards as the same request. */
export const DUPLICATE_THRESHOLD = 0.55;

/**
 * Most pairs two cards must share before they can be called the same request.
 * Three shared words at 0.55 was measured on the real store and held; two was
 * noise ("presets, custom" is a shared topic, not a shared request).
 */
export const DUPLICATE_MIN_SHARED = 3;

/**
 * Most cards one check will compare. The pairwise pass is O(n^2) on the RPC's
 * main thread, so a pathological bucket must degrade to "not checked" instead of
 * freezing the panel: at 400 cards it is 79,800 comparisons (a few milliseconds),
 * at 4,000 it would be 8M. Enforced by `findRequestDuplicates`, which returns no
 * pairs rather than a partial answer, and by the caller, which reports every card
 * as unchecked instead of reporting an empty result as a clean bucket.
 */
export const TRIAGE_CARD_CAP = 400;

/**
 * Words that carry no request. Two arms, both deliberate:
 *
 * - function words in English and Portuguese, because the store's cards are
 *   written in both and a card may be re-filed in the other language;
 * - the product's own nouns, because every card here is about the board, the
 *   plugin or its presets — those words are the subject, never the request.
 *
 * Deliberately narrow: a word dropped here can no longer make two requests look
 * alike, so over-pruning only loses detections, and under-pruning only adds noise
 * that the threshold already filters.
 */
const REQUEST_STOP_WORDS = new Set((
  "a o e de da do das dos que para pra no na nos nas um uma uns umas com sem por sobre entre qual quais "
  + "ser seria ter tem faz fazer nao sim mais menos como quando onde isso isto aquilo ja foi pelo pela os as se eu "
  + "minha meu q d la ao aos ate cada porque pois entao tambem muito muita todo toda todos todas "
  + "the and for with that this from into over under about would should could to of in on at it is be can do not but "
  + "also when where which what how why all any each some more most than then them they there here "
  + "card cards bucket board stelow plugin feature bugfix investigate unknown draft build research explore"
).split(/\s+/));

/** A string the card quotes in double quotes: how a card names a piece of the UI. */
const QUOTED_STRING = /"([^"\n]{3,60})"/g;

/** The comparative scaffolding every request shares; shared, it means nothing. */
function normalizeWord(word) {
  return word.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/**
 * The content words of a request: what it asks for, once the filler is gone.
 *
 * Both the title and the prompt are read, because a card's title is a summary
 * its author wrote once and its prompt is the request — a duplicate can match on
 * either, and matching on both is what makes the two arms one signal.
 */
export function requestWords(text) {
  const words = new Set();
  for (const raw of String(text ?? "").toLowerCase().split(/[^a-z0-9_\u00c0-\u017f-]+/)) {
    const word = normalizeWord(raw);
    if (word.length >= 4 && !REQUEST_STOP_WORDS.has(word)) words.add(word);
  }
  return words;
}

/**
 * How much of the shorter request the longer one also asks for, and in which
 * words.
 *
 * Containment rather than Jaccard: a duplicate is usually one card written out
 * at length and the same card filed again in a sentence, so the two have very
 * different sizes and Jaccard would punish the short one for being short. What
 * matters is whether every content word of the smaller request appears in the
 * larger one — that is what "asks for the same thing" means.
 */
export function requestOverlap(left, right) {
  const [small, large] = left.size <= right.size ? [left, right] : [right, left];
  if (small.size === 0) return { score: 0, shared: [] };
  const shared = [...small].filter((word) => large.has(word));
  return { score: shared.length / small.size, shared };
}

/** A card's title and prompt as one text, which is what a request is. */
function requestText(card) {
  const title = card?.displayName ?? card?.name ?? "";
  return `${title}\n${typeof card?.prompt === "string" ? card.prompt : ""}`;
}

/**
 * Pairs of cards that ask for the same thing, strongest first.
 *
 * Both halves of the gate are required: a high fraction alone called two short
 * cards a pair on two shared words, and a shared-word count alone called every
 * pair about the board a pair. The threshold and the floor were measured
 * together against a real bucket (see `docs/bucket-triage.md`), and `shared` is
 * returned so the flag can name the words it was decided on rather than a score.
 *
 * What it matches is a re-filed request whose wording is close. A paraphrase in
 * different words — "interrupt the agent and come back later" for "pausar e
 * retomar cards" — scores 0.25 and is not flagged. This is a lexical duplicate
 * check, not a semantic one, and saying so is part of the contract.
 */
export function findRequestDuplicates(cards, options = {}) {
  const threshold = options.threshold ?? DUPLICATE_THRESHOLD;
  const minShared = options.minShared ?? DUPLICATE_MIN_SHARED;
  // No partial answer: half a pairwise pass would report a bucket as free of
  // duplicates on the strength of the cards it happened to reach first.
  if (cards.length > (options.cardCap ?? TRIAGE_CARD_CAP)) return [];
  const words = new Map(cards.map((card) => [card.id, requestWords(requestText(card))]));
  const pairs = [];
  for (let left = 0; left < cards.length; left += 1) {
    for (let right = left + 1; right < cards.length; right += 1) {
      const a = cards[left];
      const b = cards[right];
      const { score, shared } = requestOverlap(words.get(a.id), words.get(b.id));
      if (score < threshold || shared.length < minShared) continue;
      pairs.push({ a: a.id, b: b.id, score, shared: [...shared].sort() });
    }
  }
  return pairs.sort((x, y) => y.score - x.score || compare(x.a, y.a) || compare(x.b, y.b));
}

function compare(left, right) {
  if (left === right) return 0;
  return left < right ? -1 : 1;
}

/**
 * The strings a card quotes — how a card names a piece of the product without a path.
 *
 * A bare word is skipped unless it is long enough to be a label rather than a
 * common verb: `"open"`, `"next"` and `"Edit"` are quoted for emphasis and match
 * hundreds of files, so grepping them tells a reader nothing. What survives is a
 * phrase (`"Save changes"`), a label carrying punctuation (`"Presets (1)"`), or a
 * long single token — the shapes that are distinctive enough for a hit to mean
 * the card is talking about that exact thing.
 */
export function quotedStrings(text) {
  const found = new Set();
  for (const match of String(text ?? "").matchAll(QUOTED_STRING)) {
    const quoted = match[1].trim();
    if (quoted.length < 3) continue;
    const distinctive = quoted.includes(" ") || /[^\p{L}\s]/u.test(quoted) || quoted.length >= 10;
    if (!distinctive) continue;
    found.add(quoted);
  }
  return [...found];
}

/**
 * One card's quoted strings as greppable evidence, in the order a reader meets
 * them. Separated from the search so the extraction is testable without git.
 */
export function quotedEvidence(cards) {
  return cards.map((card) => ({ cardId: card.id, needles: quotedStrings(requestText(card)) }));
}
