export declare const RELEASE_WINDOW: number;
export declare const NO_TAKEAWAY: string;

export type ReleaseTag = { version: string; day: string };
export type ReleaseRow = {
  version: string;
  day: string;
  documented: boolean;
  takeaway: string | null;
};
export type ReleaseSummary = {
  rows: ReleaseRow[];
  undocumentedCount: number;
  notesAhead: boolean;
  newest: ReleaseRow | null;
};
export type FleetProject = { state: string; newest: ReleaseRow | null };

export declare function plainText(value: unknown): string;
export declare function normalizeVersion(value: unknown): string;
export declare function parseReleaseHeadings(
  text: string | null | undefined,
): Array<{ version: string; day: string | null; body: string }>;
export declare function extractTakeaway(body: string | null | undefined): string | null;
export declare function byRecency(a: { day: string; version: string }, b: { day: string; version: string }): number;
export declare function releaseTags(tags: Array<{ version?: unknown; day?: unknown }> | null | undefined): ReleaseTag[];
export declare function buildReleaseRows(input: {
  tags: Array<{ version?: unknown; day?: unknown }> | null | undefined;
  changelog?: string | null;
  window?: number;
}): ReleaseSummary;
export declare function summarizeRelease(rows: ReleaseRow[] | null | undefined): string;
export declare function summarizeFleet(projects: FleetProject[] | null | undefined): string;
