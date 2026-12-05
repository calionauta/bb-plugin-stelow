export function joinStrategyLabels(
  ids: Array<string | null | undefined>,
  byId: ReadonlyMap<string, string>,
): string | null;

export function statusTone(status: string): string;

export declare function statusGlyph(status: string): string;

export function liveBorderClass(card: {
  activity: string;
  needsAttention: boolean;
}): string;

/** The label a stopped card shows, or null when it is not stopped. */
export declare function errorActivityLabel(card: {
  activity: string;
  lastError?: string | null;
}): { label: string; detail: string } | null;

/**
 * The tile's accessible name. `role="button"` makes a tile's chips presentational,
 * so a stall's reason and the bucket check's verdict are only heard if they ride
 * this string; `verdict` arrives already worded, and is appended when present.
 */
export declare function tileAriaLabel(
  card: {
    displayName: string;
    activity?: string;
    lastError?: string | null;
    runFailure?: { label: string; detail: string } | null;
  },
  options: {
    ariaNoun: string;
    selected?: boolean;
    selectMode?: boolean;
    verdict?: string | null;
  },
): string;

/** The label a paused card shows, or null when it is not paused. */
export declare function pausedActivityLabel(card: {
  activity: string;
  needsAttention?: boolean;
  lastError?: string | null;
}): { label: string; detail: string } | null;

/** The label a card a PERSON paused shows, or null when its status is not paused. */
export declare function pausedCardLabel(card: { status: string } | null | undefined): {
  label: string;
  detail: string;
} | null;

/**
 * How long an idle card has been waiting, or null when it is not idle.
 * A compact duration (`2d 4h`), never an absolute date: the tile row it lands
 * in is one line wide, and a locale timestamp overflows it.
 */
export declare function idleDurationLabel(
  card: {
    activity: string;
    lastIdleAt?: number | null;
    updatedAt?: number | null;
  },
  now?: number,
): string | null;
