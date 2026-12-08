import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { TEXT_META } from "../../lib/design-tokens";
import {
  REVIEW_QUEUE_RAIL_STYLE,
  REVIEW_QUEUE_ROW_PX,
  queueAgeCell,
  queueOwnerCell,
} from "../../lib/review-queue.mjs";
import type { ReviewQueueRow } from "../../lib/review-queue.mjs";
import { Button } from "../ui/button";

type RailProps = {
  id: string;
  open: boolean;
  rows: ReviewQueueRow[];
  nowMs: number;
  checking: boolean;
  ledgerOk: boolean;
  onRetry: () => void;
  onClose: () => void;
  onOpenCard: (cardId: string) => void;
};

const ROW_CLASS = "h-auto w-full justify-start gap-2 whitespace-normal px-1 py-1 text-left font-normal";

/**
 * The rail: a fixed reading surface beside the board.
 *
 * It is a region, not a dialog. Nothing here traps focus, dims the board or
 * blocks a click, because the queue is read beside the work rather than instead
 * of it — a reader comparing a row against a column must be able to touch the
 * column.
 *
 * It states four facts per row — the card, its gate, how long it has waited and
 * who it waits on — and states nothing else. A missing fact is a cell that is not
 * there: no `—` standing in for a number, no sentence explaining why a number is
 * absent, and no legend teaching the glyphs, because there are no glyphs left to
 * teach. A legend under a list of rows reads as more rows, which is what made
 * this surface unreadable.
 */
export function ReviewQueueRail(props: RailProps) {
  const { id, open, rows, nowMs, checking, ledgerOk, onRetry, onClose, onOpenCard } = props;
  const roving = useRovingRows(rows, onClose, open);

  if (!open) return null;

  return (
    <aside
      id={id}
      role="region"
      aria-label="Review queue"
      tabIndex={-1}
      data-review-queue-rail
      style={REVIEW_QUEUE_RAIL_STYLE}
      className="flex flex-col gap-2 overflow-y-auto border-l border-border bg-card p-3 shadow-lg"
      onKeyDown={roving.onKeyDown}
    >
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-sm font-semibold text-foreground">Review queue</h2>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="min-h-11 shrink-0"
          onClick={onClose}
        >
          Close
        </Button>
      </div>
      {checking ? (
        <p className={TEXT_META} data-review-queue-checking>
          Checking what is waiting…
        </p>
      ) : null}
      {checking ? null : (
        <RailRows rows={rows} nowMs={nowMs} ledgerOk={ledgerOk} roving={roving} onOpenCard={onOpenCard} />
      )}
      {checking ? null : <ReadFailure ledgerOk={ledgerOk} onRetry={onRetry} />}
    </aside>
  );
}

/**
 * Roving tab index: the list is one tab stop, arrows walk it.
 *
 * Escape closes only from inside the panel. `board-filters` already owns the one
 * document-level Escape on this screen, and a second one would fight it.
 */
function useRovingRows(rows: ReviewQueueRow[], onClose: () => void, open: boolean) {
  const rowRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const active = Math.min(activeIndex, Math.max(0, rows.length - 1));

  // Opening lands on the oldest row, so the arrows work without a Tab first and
  // Escape lands somewhere inside the panel. Pointer and keyboard open alike: the
  // panel appears, and the panel is where the reading happens.
  useEffect(() => {
    if (open) rowRefs.current[0]?.focus();
  }, [open, rows.length]);

  function focusRow(index: number) {
    setActiveIndex(index);
    rowRefs.current[index]?.focus();
  }

  function onKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();
      return;
    }
    if (rows.length === 0) return;
    const moves: Record<string, number> = {
      ArrowDown: Math.min(active + 1, rows.length - 1),
      ArrowUp: Math.max(active - 1, 0),
      Home: 0,
      End: rows.length - 1,
    };
    const next = moves[event.key];
    if (next === undefined) return;
    event.preventDefault();
    focusRow(next);
  }

  return { active, rowRefs, onKeyDown };
}

type Roving = ReturnType<typeof useRovingRows>;

type QueueRowProps = {
  row: ReviewQueueRow;
  index: number;
  nowMs: number;
  roving: Roving;
  onOpenCard: (cardId: string) => void;
};

type RowsProps = {
  rows: ReviewQueueRow[];
  nowMs: number;
  ledgerOk: boolean;
  roving: Roving;
  onOpenCard: (cardId: string) => void;
};

function RailRows({ rows, nowMs, ledgerOk, roving, onOpenCard }: RowsProps) {
  if (rows.length === 0 && ledgerOk) {
    return (
      <p className={TEXT_META} data-review-queue-empty>
        Nothing is waiting on you.
      </p>
    );
  }
  return (
    <ul role="list" className="flex flex-col">
      {rows.map((row, index) => (
        <li key={row.id} role="listitem">
          <QueueRow row={row} index={index} nowMs={nowMs} roving={roving} onOpenCard={onOpenCard} />
        </li>
      ))}
    </ul>
  );
}

/**
 * One row, scannable in one pass: the card over its gate and who owes the move,
 * with the wait in the column the eye runs down. Its only action is the row
 * itself — a queue made of two-line facts and one button per row is the whole
 * design, and every control added here costs the scan it exists for.
 */
function QueueRow({ row, index, nowMs, roving, onOpenCard }: QueueRowProps) {
  const wait = queueAgeCell(row, nowMs);
  const owner = queueOwnerCell(row);
  const spoken = [row.name, row.gate, wait && `${wait} in gate`, owner && `waiting on ${owner}`]
    .filter(Boolean)
    .join(", ");
  return (
    <Button
      ref={(element) => {
        roving.rowRefs.current[index] = element;
      }}
      type="button"
      variant="ghost"
      size="sm"
      className={ROW_CLASS}
      style={{ minHeight: REVIEW_QUEUE_ROW_PX }}
      tabIndex={index === roving.active ? 0 : -1}
      aria-label={spoken}
      data-review-queue-row={row.id}
      data-waiting-on={row.waitingOn}
      data-age-source={row.ageSource}
      onClick={() => onOpenCard(row.id)}
    >
      <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
        <span
          data-review-queue-title
          className={`w-full truncate ${row.titleAbsent ? "text-muted-foreground" : "text-foreground"}`}
        >
          {row.name}
        </span>
        <span className="w-full truncate text-muted-foreground">
          {owner ? `${row.gate} · ${owner}` : row.gate}
        </span>
      </span>
      {wait ? (
        <span
          data-review-queue-wait
          className="shrink-0 font-mono tabular-nums text-muted-foreground"
        >
          {wait}
        </span>
      ) : null}
    </Button>
  );
}

/**
 * The one thing a failed read took, and the retry that re-issues it.
 *
 * A failed read is never an empty queue: the rows that came from the board are
 * still here and still carry their gate ages, because the clock comes from the
 * card. What the failure took is the ownership, so that is what this line says
 * was not checked. Silence would be a lie with the shape of good news.
 *
 * One line, not one per gate — there is a single ledger read behind this rail, so
 * four lines described a failure that never happened per gate.
 */
function ReadFailure({ ledgerOk, onRetry }: { ledgerOk: boolean; onRetry: () => void }) {
  if (ledgerOk) return null;
  return (
    <p data-review-queue-failure="ledger" className={`flex items-center gap-2 ${TEXT_META}`}>
      <span className="min-w-0">Could not check what is waiting</span>
      <Button
        type="button"
        variant="link"
        size="sm"
        className="h-auto min-h-11 shrink-0 p-0"
        onClick={onRetry}
      >
        Retry
      </Button>
    </p>
  );
}
