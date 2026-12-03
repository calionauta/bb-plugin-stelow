export declare const SETTLED_ROW_CAP: number;

export type SettledDecisionRow = {
  id: string;
  title: string;
  author: string;
  date: string;
  path: string;
  head: string;
  supersedes: string[];
};

export type SettledDecisionRefusalEntry = {
  kind: "record" | "file" | "corpus";
  files: string[];
  field: string | null;
  value: string | null;
  reason: string;
  door: string;
};

export type SettledReadSource = "workspace" | "recorded";

export type SettledDecisionsRead =
  | {
      state: "empty";
      head: string;
      recordedHead: string | null;
      /** Records the corpus holds that are retired by their own `status`; `0` means nothing is committed. */
      retired: number;
      source?: SettledReadSource;
    }
  | {
      state: "refused";
      head: string;
      recordedHead: string | null;
      refusals: SettledDecisionRefusalEntry[];
      /** Records retired by their own `status`, so a refusal count never stands for the whole corpus. */
      retired: number;
      source?: SettledReadSource;
    }
  | {
      state: "populated";
      head: string;
      recordedHead: string | null;
      records: SettledDecisionRow[];
      refusals: SettledDecisionRefusalEntry[];
      remaining: number;
      /** Records the corpus holds that are retired by their own `status`, excluded from the rows. */
      retired: number;
      /** Oldest date across the whole ordered corpus, not just the returned page. */
      oldestDate?: string;
      /** True when the read stopped at its path cap before opening every listed file. */
      truncated?: boolean;
      /** How many paths the listing returned, when the read was truncated. */
      listedPaths?: number;
      source?: SettledReadSource;
    };

export declare function foldSettledDecisions(input: {
  entries: Array<
    | { path: string; record?: import("./settled-decisions.mjs").SettledDecisionRecord }
    | { path: string; refusal: SettledDecisionRefusalEntry }
  >;
  commit: string;
  recordedCommit?: string | null;
  cap?: number;
  listedPaths?: number | null;
}): SettledDecisionsRead;
