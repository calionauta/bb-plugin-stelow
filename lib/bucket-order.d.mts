/**
 * The card fields the bucket's order reads: its identity, what it asks for, and
 * the clocks it is parked between.
 */
export type BucketOrderCard = {
  id: string;
  intent: string;
  prompt?: string | null;
  displayName?: string | null;
  name?: string | null;
  createdAt?: number | null;
  updatedAt: number;
};

export type BucketSort = "last-changed" | "oldest" | "newest" | "value";

/** Why a reason is there, so a surface can choose which of them it repeats. */
export type BucketReasonKind =
  | "intent"
  | "referenced"
  | "files"
  | "names"
  | "duplicate"
  | "age";

export type BucketValueSignal = {
  /**
   * The sum of `reasons[].points`, and nothing else. `signalsFor` derives it that
   * way rather than accumulating it alongside, so the identity cannot drift.
   */
  score: number;
  reasons: Array<{ kind: BucketReasonKind; text: string; points: number }>;
};

export type BucketSortOption = {
  id: BucketSort;
  label: string;
  hint: string;
};

export const BUCKET_SORT_LAST_CHANGED: "last-changed";
export const BUCKET_SORT_OLDEST: "oldest";
export const BUCKET_SORT_NEWEST: "newest";
export const BUCKET_SORT_VALUE: "value";
export const DEFAULT_BUCKET_SORT: BucketSort;
export const BUCKET_SORT_OPTIONS: BucketSortOption[];

export function bucketValueSignals<T extends BucketOrderCard>(
  cards: T[],
  now: number,
): Map<string, BucketValueSignal>;

export function normalizeBucketSort(value: unknown): BucketSort;

export function bucketSortOption(sort: unknown): BucketSortOption;

export function bucketReasonLine(
  signal: BucketValueSignal | undefined | null,
  sort?: BucketSort,
): string | null;

export function orderBucketCards<T extends BucketOrderCard>(
  cards: T[],
  sort?: BucketSort,
  now?: number,
): T[];
