export declare const SUGGEST_SHORTLIST_SIZE: number;
export declare const SUGGEST_MIN_SHORTLIST: number;
export declare function shortlistStrategies(
  prompt: string,
  strategies?: unknown[],
  options?: { limit?: number },
): string[];
export interface SuggestionResolution {
  picks: string[];
  source: "api" | "rules";
  reason: string;
}
export declare function resolveSuggestion(options: {
  answers?: Record<string, unknown> | null;
  shortlist?: string[];
  routeAt?: number;
  cap?: number;
}): SuggestionResolution;
