export declare type WorkerActionCard = {
  /** `build`, `research` or `explore` — only a Build card keeps a stage to pause into. */
  kind?: string | null;
  status?: string | null;
  activity?: string | null;
  /** The UI's spelling. */
  workerThreadId?: string | null;
  /** The card row's spelling, for the server-side callers. */
  worker_thread_id?: string | null;
} | null | undefined;

export declare function isArchivedCard(card: WorkerActionCard): boolean;

/** Whether a person has stopped this card on purpose. */
export declare function isPausedCard(card: WorkerActionCard): boolean;

export declare function stripArchivedResuscitation(
  previousStatus: string | null | undefined,
  fields: Record<string, unknown> | null | undefined,
): Record<string, unknown> | null | undefined;

/** The same rule for `paused`, which a person owns and Resume leaves. */
export declare function stripPausedResuscitation(
  previousStatus: string | null | undefined,
  fields: Record<string, unknown> | null | undefined,
  leavePaused?: boolean,
): Record<string, unknown> | null | undefined;

/** Both rules together: what every card write choke point should call. */
export declare function stripResuscitations(
  previousStatus: string | null | undefined,
  fields: Record<string, unknown> | null | undefined,
  options?: { leavePaused?: boolean },
): Record<string, unknown> | null | undefined;

export declare function workerActionPolicy(card: WorkerActionCard, needsAttention?: boolean): {
  archived: boolean;
  paused: boolean;
  hasActiveWorker: boolean;
  showPresetControls: boolean;
  showRestartFresh: boolean;
  showPause: boolean;
  showResume: boolean;
  showArchive: boolean;
  showDelete: boolean;
  showRestore: boolean;
  showDiscard: boolean;
};

export declare function workerSectionPolicy(card: WorkerActionCard, needsAttention?: boolean, content?: {
  hasGithubLink?: boolean;
  historyCount?: number;
}): ReturnType<typeof workerActionPolicy> & {
  showSection: boolean;
};
