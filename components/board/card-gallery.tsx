import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { TEXT_META } from "../../lib/design-tokens";
import { STORAGE_KEYS } from "../../lib/panel-storage.mjs";
import {
  BUCKET_SORT_OPTIONS,
  bucketReasonLine,
  bucketSortOption,
  bucketValueSignals,
  normalizeBucketSort,
  orderBucketCards,
  type BucketSort,
} from "../../lib/bucket-order.mjs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { BoardCard, type BoardCardItem } from "./board-cards";

type OpenCard = (card: BoardCardItem) => void;

type CardGalleryDialogProps = {
  open: boolean;
  title: string;
  description: string;
  cards: BoardCardItem[];
  emptyText: string;
  onOpenCard: (card: BoardCardItem) => void;
  onClose: () => void;
  /** The Bucket orders by choice; a hill pile is one position and keeps its order. */
  sortable?: boolean;
};

// The reader's chosen order, remembered the way the board remembers a view.
//
// The board already persists its view choice in `localStorage` under a versioned
// key in `lib/panel-storage.mjs`, so the bucket's order takes the same route
// rather than inventing component state: a reader who ordered the bucket by
// value once should not have to choose again after reopening the modal.
function readStoredSort(): BucketSort {
  if (typeof window === "undefined") return normalizeBucketSort(null);
  try {
    return normalizeBucketSort(window.localStorage.getItem(STORAGE_KEYS.bucketSort));
  } catch {
    return normalizeBucketSort(null);
  }
}

function storeSort(sort: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.bucketSort, sort);
  } catch {
    // Persistence is a convenience; a storage failure must not close the bucket.
  }
}

function useBucketSort() {
  const [sort, setSort] = useState<BucketSort>(readStoredSort);
  return [
    sort,
    (next: string) => {
      const chosen = normalizeBucketSort(next);
      storeSort(chosen);
      setSort(chosen);
    },
  ] as const;
}

/**
 * The order control, in the modal's own header.
 *
 * It is a labelled `<select>` rather than a row of buttons because the four
 * orders are alternatives, not toggles, and the chosen one has to read as a
 * sentence. The hint under it says what the chosen order means, which is where
 * the value order earns its trust: a reader can see what "worth doing first"
 * weighs before trusting the order it produced.
 */
function BucketSortControl({ sort, onChange }: { sort: BucketSort; onChange: (next: string) => void }) {
  const current = bucketSortOption(sort);
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label className="flex min-w-0 items-center gap-2">
        <span className={TEXT_META}>Sort</span>
        <select
          value={current.id}
          onChange={(event) => onChange(event.target.value)}
          className="h-11 min-w-0 cursor-pointer rounded-md border bg-background px-2 text-sm font-normal text-foreground"
        >
          {BUCKET_SORT_OPTIONS.map((option) => (
            <option key={option.id} value={option.id}>{option.label}</option>
          ))}
        </select>
      </label>
      <p className={TEXT_META}>{current.hint}</p>
    </div>
  );
}

/**
 * The tiles, in the reader's chosen order, each with the reason behind its place.
 *
 * The reason line is the whole point of the value order: a card that leads
 * because a bug fix other cards name is worth nothing to a reader who cannot see
 * that. `bucketReasonLine` decides what the line may repeat, and the order in
 * which a tile is placed is the order in which it renders — one list, so the two
 * cannot disagree.
 */
function GalleryTiles({
  cards,
  sortable,
  sort,
  onOpenCard,
}: {
  cards: BoardCardItem[];
  sortable: boolean;
  sort: BucketSort;
  onOpenCard: (card: BoardCardItem) => void;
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
      className="grid content-start items-start justify-start gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),320px))]"
    >
      {ordered.map((card) => {
        const reason = signals ? bucketReasonLine(signals.get(card.id), sort) : null;
        return (
          <li key={card.id} className="min-w-0">
            <BoardCard
              card={card}
              onOpen={() => onOpenCard(card)}
            />
            {reason ? <p className={`mt-1 ${TEXT_META}`}>{reason}</p> : null}
          </li>
        );
      })}
    </ul>
  );
}

// One expanded modal serves Bucket and hill piles with the same board tiles.
//
// Its width follows the content rather than a fixed share of the viewport. `sm:w-[70vw]`
// was chosen for a full grid and reads as a mistake for four cards: the modal stayed wide
// while the tiles huddled left. The bounds below let a small bucket sit at a readable
// measure and a large one grow, without either of them centring a void.
//
// The tile grid is `auto-fit` with the board column's own bounds, never `auto-fill`.
// `auto-fill` creates phantom tracks to fill the width, so four cards in a wide modal
// reserved the empty columns as real tracks and every tile huddled left — the void in the
// screenshot. `auto-fit` collapses those empty tracks, which is the whole fix.
//
// The upper bound stays `320px` rather than becoming `1fr`: a tile is the board's own tile at
// the board's own size, and `1fr` would stretch it to fill a wide modal. That was my first
// attempt at this fix, and the existing assertion in kanban-layout.test.mjs caught it —
// `no gallery track stretches to fill the modal` is a real rule, not a formatting preference.
//
// `min(240px,100%)` keeps a card readable on a phone without overflowing it: the `100%` arm
// wins below 260px, which is what makes one column work at 375px.
export function CardGalleryDialog({
  open,
  title,
  description,
  cards,
  emptyText,
  onOpenCard,
  onClose,
  sortable = false,
}: CardGalleryDialogProps) {
  const [sort, setSort] = useBucketSort();
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent
        fullscreenOnMobile
        className="h-[85dvh] overflow-y-auto sm:w-auto sm:min-w-[min(92vw,32rem)] sm:max-w-[min(92vw,64rem)]"
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
          {sortable && cards.length > 0 ? <BucketSortControl sort={sort} onChange={setSort} /> : null}
        </DialogHeader>
        {cards.length === 0 ? (
          <p className="text-sm text-muted-foreground">{emptyText}</p>
        ) : (
          <GalleryTiles cards={cards} sortable={sortable} sort={sort} onOpenCard={onOpenCard} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function bucketGalleryCopy(cardCount: number) {
  return {
    title: "Bucket",
    description:
      cardCount > 0
        ? `Captured, nothing running yet — ${cardCount} card${cardCount === 1 ? "" : "s"} waiting to start.`
        : "Captured, nothing running yet.",
    emptyText:
      "Bucket's empty — new cards land here until their worker starts.",
  };
}

export function useBucketGallery(cards: BoardCardItem[], onOpenCard: OpenCard) {
  const [open, setOpen] = useState(false);
  const copy = bucketGalleryCopy(cards.length);

  function openCard(card: BoardCardItem) {
    setOpen(false);
    onOpenCard(card);
  }

  const bucketGallery = (
    <CardGalleryDialog
      open={open}
      title={copy.title}
      description={copy.description}
      cards={cards}
      emptyText={copy.emptyText}
      onOpenCard={openCard}
      onClose={() => setOpen(false)}
      sortable
    />
  );

  return {
    openBucketGallery: () => setOpen(true),
    bucketGallery,
  };
}

export function BucketGalleryButton({
  cards,
  onOpenCard,
}: {
  cards: BoardCardItem[];
  onOpenCard: OpenCard;
}) {
  const gallery = useBucketGallery(cards, onOpenCard);
  return (
    <>
      <Button
        className="min-h-11 w-full cursor-pointer sm:w-auto sm:flex-none"
        variant="outline"
        onClick={gallery.openBucketGallery}
        title="Open the Bucket — captured cards waiting to start"
      >
        <Icon
          name="PackageReceive"
          className="h-4 w-4"
          aria-hidden
        />
        Bucket{cards.length > 0 ? ` (${cards.length})` : ""}
      </Button>
      {gallery.bucketGallery}
    </>
  );
}
