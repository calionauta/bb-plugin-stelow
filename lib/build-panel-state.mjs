import { buildBoardColumnFor } from "./workflow-vocabulary.mjs";
import { cardTitle } from "./card-naming.mjs";
import { matchesFilterValue } from "./kanban-layout.mjs";
import { orderBucketCards } from "./bucket-order.mjs";

/**
 * The board's columns, each in the order the board has always kept: newest write
 * first.
 *
 * The Bucket — the `inbox` column, cards nobody has started — is the one column
 * whose order is a judgement rather than a record, so it goes through the same
 * function the bucket modal sorts with. It keeps the default order here: no card
 * is started from this list, and a control inside a modal must never reorder the
 * board behind it. That is also why no other column is touched.
 */
export function filterAndGroupBuildCards(cards, filters) {
  const filtered = cards.filter((card) => buildCardMatches(card, filters));
  const groups = Object.fromEntries(
    filters.columns.map((column) => [column, []]),
  );
  for (const card of filtered) {
    // The title decision travels WITH the card: a list row prints a name, not a
    // request, and `cardTitle` needs the prompt to tell a title from the
    // heuristic — a surface that only prints is the wrong place to ask.
    const { text, absent } = cardTitle(card);
    (groups[buildBoardColumnFor(card)] ?? groups.analysis).push({ ...card, title: text, titleAbsent: absent });
  }
  for (const column of Object.keys(groups)) {
    groups[column] = column === "inbox"
      ? orderBucketCards(groups[column])
      : groups[column].sort((left, right) => right.updatedAt - left.updatedAt);
  }
  return groups;
}

export function buildCardMatches(card, filters) {
  if (!matchesFilterValue(filters.projectIds, card.projectId)) return false;
  if (!matchesFilterValue(filters.intents, card.intent)) return false;
  if (!matchesFilterValue(filters.statuses, buildBoardColumnFor(card))) return false;
  if (!matchesFilterValue(filters.activities, card.activity)) return false;
  if (!matchesFilterValue(filters.stages, card.stage)) return false;
  return !filters.attention || card.needsAttention;
}

export function reviewGatesAfterDefaults(current, defaults, hasStoredSelection) {
  return hasStoredSelection ? current : defaults;
}
