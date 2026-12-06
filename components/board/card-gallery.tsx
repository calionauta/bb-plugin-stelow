import { useMemo, useState } from "react";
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
import type { TriageRunState } from "../../lib/bucket-triage-run.mjs";
import { BucketCheckControl, useBucketTriage, type BucketTriageState } from "./bucket-check-control";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { BoardCard, type BoardCardItem } from "./board-cards";
import type { BucketTriageView } from "./bucket-triage-flags";
import { ReasonLine } from "./bucket-reason-line";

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
  /**
   * The bucket check's state, owned by whoever keeps the dialog mounted.
   *
   * It cannot live in this component: opening a card closes the dialog, so the
   * dialog unmounts and its state dies — the reader who presses Check, follows a
   * flag into a card and comes back got "Not checked yet" and paid for a second
   * git sweep. `useBucketGallery` already holds `open` and the sort across that
   * cycle, so the check's result belongs beside them.
   */
  triage?: BucketTriageState;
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
function GalleryTiles({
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
      className="grid content-start items-start justify-start gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),320px))]"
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
/**
 * The gallery's header: what this pile is, and the two controls that read it.
 *
 * The order control and the check share this header on purpose — it is the one
 * surface the sort work already established, and a second toolbar for the check
 * would be a second place to look for the same pile's controls. The check is
 * Bucket-only (`sortable`): a hill pile is a position, not a backlog, so
 * comparing its cards with each other would be advice about a pile that is not
 * waiting on anything.
 *
 * Split out of the dialog body so neither grows past what one function can say.
 */
function GalleryHeader({ title, description, sortable, empty, sort, onSort, run, onRun }: {
  title: string;
  description: string;
  sortable: boolean;
  empty: boolean;
  sort: BucketSort;
  onSort: (sort: string) => void;
  run: TriageRunState;
  onRun: () => void;
}) {
  return (
    <DialogHeader>
      <DialogTitle>{title}</DialogTitle>
      <DialogDescription>{description}</DialogDescription>
      {sortable && !empty ? (
        <div className="flex min-w-0 flex-wrap items-start gap-4">
          <BucketSortControl sort={sort} onChange={onSort} />
          <BucketCheckControl run={run} onRun={onRun} />
        </div>
      ) : null}
    </DialogHeader>
  );
}

/** The check's opening state, for the piles that render the gallery without one. */
const NO_CHECK: TriageRunState = { state: "never" };

export function CardGalleryDialog({
  open,
  title,
  description,
  cards,
  emptyText,
  onOpenCard,
  onClose,
  sortable = false,
  triage,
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
        <GalleryHeader
          title={title}
          description={description}
          sortable={sortable}
          empty={cards.length === 0}
          sort={sort}
          onSort={setSort}
          run={triage?.run ?? NO_CHECK}
          onRun={triage?.runCheck ?? (() => {})}
        />
        <GalleryBody
          cards={cards}
          sortable={sortable}
          sort={sort}
          onOpenCard={onOpenCard}
          emptyText={emptyText}
          verdicts={triage?.verdicts ?? {}}
        />
      </DialogContent>
    </Dialog>
  );
}

/**
 * The tiles, or the empty note.
 *
 * The hill piles render this dialog without a bucket check (they are not the
 * Bucket), which is why `verdicts` defaults to empty here rather than the dialog
 * insisting on one.
 */
function GalleryBody({
  cards,
  sortable,
  sort,
  onOpenCard,
  emptyText,
  verdicts,
}: {
  cards: BoardCardItem[];
  sortable: boolean;
  sort: BucketSort;
  onOpenCard: (card: BoardCardItem) => void;
  emptyText: string;
  verdicts: Record<string, BucketTriageView>;
}) {
  if (cards.length === 0) return <p className="text-sm text-muted-foreground">{emptyText}</p>;
  return (
    <GalleryTiles
      cards={cards}
      sortable={sortable}
      sort={sort}
      onOpenCard={onOpenCard}
      verdicts={verdicts}
    />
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
  // Beside `open`, not inside the dialog: following a flag into a card closes the
  // dialog, and a result that does not survive that cycle is a result the reader
  // cannot act on.
  const triage = useBucketTriage();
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
      triage={triage}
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
