export type ScopeWindow = { id: string; start: number; end: number };

export type ScopeSpineRow<Runs, Artifacts> = {
  /** Null when the scope has no provable end: nothing can be placed in it. */
  window: ScopeWindow | null;
  runs: Runs[];
  artifacts: Artifacts[];
};

export type ScopeSpine<Runs, Artifacts> = {
  windows: ScopeWindow[];
  byScope: Map<string, ScopeSpineRow<Runs, Artifacts>>;
  /** Runs no window covers: card-level work, and a dispatch that failed early. */
  cardRuns: Runs[];
};

export declare function scopeWindows(scopes: unknown, nowMs?: number): ScopeWindow[];

export declare function ownerOf(windows: ScopeWindow[], at: number | null): string | null;

export declare function scopeSpine<Runs, Artifacts>(input: {
  scopes: unknown;
  runs: Runs[];
  artifacts: Artifacts[];
  nowMs?: number;
}): ScopeSpine<Runs, Artifacts>;

export declare function scopeGapItems<T>(items: T[], scope: { gap?: string | null }): T[];
