import { Icon } from "@/components/ui/icon";
import { CONTROL_PERIMETER } from "@/components/ui/button";
import {
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SECTION_SURFACE } from "../disclosure";
import { TEXT_META } from "../../lib/design-tokens";
import {
  BUCKET_SORT_OPTIONS,
  bucketSortOption,
  type BucketSort,
} from "../../lib/bucket-order.mjs";
import { triageRunLine, type TriageRunState } from "../../lib/bucket-triage-run.mjs";
import { BucketCheckControl } from "./bucket-check-control";

/**
 * The gallery's header: what this pile is, then the band that reads it.
 *
 * One band for both controls, on the one surface the card already uses for a
 * section (`SECTION_SURFACE`), because two loose stacks under the title were
 * what made the header ragged: the order control's caption and the check's
 * run line have different lengths, so `items-start` left the two controls at
 * different heights and nothing separated "what this pile is" from "what you
 * can do to it". With the band control-only and one caption underneath, both
 * controls sit on one line at one density and the band is one boundary.
 *
 * The caption merges the two sentences the controls used to carry. It is
 * clamped to two lines in a reserved box with the full text in `title`, so the
 * longest hint (the value order's, 111 characters) cannot reflow the tiles
 * below it and changing the order never moves a card.
 *
 * The check is Bucket-only (`sortable`): a hill pile is a position, not a
 * backlog, so comparing its cards with each other would be advice about a pile
 * that is not waiting on anything. An empty Bucket has nothing to order and
 * nothing to compare, so it gets no band at all rather than a phantom control.
 */
export function BucketGalleryHeader({
  title,
  description,
  sortable,
  empty,
  sort,
  onSort,
  run,
  onRun,
}: {
  title: string;
  description: string;
  sortable: boolean;
  empty: boolean;
  sort: BucketSort;
  onSort: (sort: string) => void;
  run: TriageRunState;
  onRun: () => void;
}) {
  const current = bucketSortOption(sort);
  const runLine = triageRunLine(run);
  const showBand = sortable && !empty;
  return (
    <DialogHeader>
      <DialogTitle>{title}</DialogTitle>
      {/* Hidden, not unmounted: the compact shell points aria-describedby here always. */}
      <DialogDescription className={empty ? "sr-only" : undefined}>
        {description}
      </DialogDescription>
      {showBand ? (
        <>
          <div
            role="group"
            aria-label="Bucket controls"
            className={`mt-2 flex min-w-0 flex-wrap items-end gap-2 p-2 ${SECTION_SURFACE}`}
          >
            <BucketSortControl sort={sort} onChange={onSort} />
            <BucketCheckControl run={run} onRun={onRun} />
          </div>
          <p title={`${current.hint} ${runLine}`} className={`m-0 line-clamp-2 min-h-8 ${TEXT_META}`}>
            <span>{current.hint}</span>
            <span> — </span>
            <span>{runLine}</span>
          </p>
        </>
      ) : null}
    </DialogHeader>
  );
}

/**
 * The painted select, one token group per line.
 *
 * It is the outline `Button`'s perimeter plus the two things a native select
 * needs to sit beside it: a fixed height and a reserved chevron gutter
 * (`pr-9`, which the decorative icon occupies), because `appearance-none`
 * removes the platform indicator instead of leaving room for it.
 */
const SORT_SELECT_CLASS = [
  "h-11 min-w-0 cursor-pointer appearance-none rounded-md py-0 pr-9 pl-3",
  "text-sm font-medium text-foreground",
  "focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none",
  CONTROL_PERIMETER,
].join(" ");

/**
 * The order control, in the band.
 *
 * It is a labelled `<select>` rather than a row of buttons because the four
 * orders are alternatives, not toggles, and the chosen one has to read as a
 * sentence. The platform select is kept underneath — it is the keyboard and
 * screen-reader baseline, and `base-select` can theme the open list later — and
 * it is painted with the same perimeter as an outline `Button` beside it, with a
 * decorative chevron standing in for the indicator that `appearance-none`
 * removes.
 */
function BucketSortControl({ sort, onChange }: { sort: BucketSort; onChange: (next: string) => void }) {
  const current = bucketSortOption(sort);
  return (
    <label className="flex min-w-0 flex-col gap-1">
      <span className={`m-0 ${TEXT_META}`}>Sort</span>
      <span className="relative flex min-w-0">
        <select
          value={current.id}
          onChange={(event) => onChange(event.target.value)}
          className={SORT_SELECT_CLASS}
        >
          {BUCKET_SORT_OPTIONS.map((option) => (
            <option key={option.id} value={option.id}>{option.label}</option>
          ))}
        </select>
        <Icon
          name="ChevronDown"
          className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
      </span>
    </label>
  );
}
