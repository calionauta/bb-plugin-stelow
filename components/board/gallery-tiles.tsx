import { useMemo } from "react";
import {
  bucketReasonLine,
  bucketValueSignals,
  orderBucketCards,
  type BucketSort,
} from "../../lib/bucket-order.mjs";
import { BoardCard, type BoardCardItem } from "./board-cards";
import type { BucketTriageView } from "./bucket-triage-flags";
import { ReasonLine } from "./bucket-reason-line";

/**
 * The tiles, in the reader's chosen order, each with the reason behind its place
 * and the bucket check's verdict when one has run.
 *
 * The reason line is the whole point of the value order: a card that leads
 * because a bug fix other cards name is worth nothing to a reader who cannot see
 * that. `bucketReasonLine` decides what the line may repeat, and the order in
 * which a tile is placed is the order in which it renders — one list, so the two
 * cannot disagree. The verdict travels separately because it is not a claim
 * about the position: a duplicate is worth knowing whichever way the bucket is
 * read, which is why the tile owns that line and this one does not.
 */
export function GalleryTiles({
  cards,
  sortable,
  sort,
  onOpenCard,
  verdicts,
}: {
  cards: BoardCardItem[];
  sortable: boolean;
  sort: BucketSort;
  onOpenCard: (card: BoardCardItem) => void;
  verdicts: Record<string, BucketTriageView>;
}) {
  // One clock for the order and for the reasons behind it: read separately, a
  // card parked "29 days" could sort as "30 days" and the tile would contradict
  // the place it was given.
  const { ordered, signals } = useMemo(() => {
    if (!sortable) return { ordered: cards, signals: null };
    const now = Date.now();
    return { ordered: orderBucketCards(cards, sort, now), signals: bucketValueSignals(cards, now) };
  }, [cards, sort, sortable]);
  return (
    <ul
      data-gallery-tiles
      // Left to right, row by row, then wrap: `grid-cols-*` gives every track the same
      // `minmax(0,1fr)` width, so cards are equal whatever their content, and `gap-3` is
      // the one gap between both axes. One column is the floor — below `sm` a grid of
      // columns would squeeze a card rather than stack it.
      className="grid grid-cols-1 content-start items-start gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
    >
      {ordered.map((card) => {
        const reason = signals ? bucketReasonLine(signals.get(card.id), sort) : null;
        return (
          <li key={card.id} className="min-w-0">
            <BoardCard
              card={card}
              triage={verdicts[card.id] ?? null}
              onOpen={() => onOpenCard(card)}
            />
            {reason ? <ReasonLine reason={reason} /> : null}
          </li>
        );
      })}
    </ul>
  );
}
