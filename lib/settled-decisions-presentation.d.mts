export declare const SETTLED_EMPTY_COPY: string;
export declare function settledEmptyCopy(read: unknown): string;
export declare const SETTLED_UNREADABLE_COPY: Record<string, string>;
export declare function shortSha(sha: unknown): string;
export declare function settledCounts(
  read: unknown,
): { active: number; shown: number; remaining: number; retired: number; refused: number; truncated?: boolean } | null;
export declare function settledAgeWeeks(read: unknown): number | null;
export declare function settledHintText(read: unknown): string;
export declare function settledRefusalSuffix(read: unknown): string;
export declare function settledSubtitle(read: unknown): string;
