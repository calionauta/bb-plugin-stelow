import type { WorkerCard } from "../workers-types.js";
import type { RecordedCommit } from "./card-recorded-commit.js";
import {
  readSettledDecisionsAt,
  type SettledReadDeps,
  type UnreadableRead,
} from "./settled-decisions-read.js";
import type { SettledDecisionsRead } from "../../lib/settled-decisions-corpus.mjs";

type Workspace = { path: string; hostId: string | null };

export type SettledDecisionsDeps = {
  getCard: (cardId: string) => WorkerCard | undefined;
  cardWorkspace: (card: WorkerCard) => Promise<Workspace | null>;
  recordedCommit: (cardId: string) => RecordedCommit | null;
  /** Injected runner/fs checks, so a test drives the read without a process. */
  readDeps?: SettledReadDeps;
};

/**
 * The section's own RPC: `cardId` in, one read out.
 *
 * No logic lives here beyond choosing which repository to read. A live
 * workspace is read at its HEAD and labelled with the commit the card recorded,
 * when it has one; a discarded workspace is read at the recorded commit in the
 * repository that recorded it. With neither, the answer is `no-workspace` — the
 * one state that says "this card's checkout is gone", never `empty`.
 */
export function createSettledDecisionsRead(deps: SettledDecisionsDeps) {
  async function readCard(input: { cardId: string }): Promise<SettledDecisionsRead | UnreadableRead> {
    const cardId = input.cardId;
    const card = deps.getCard(cardId);
    if (!card) return missing("no-workspace");
    if (card.kind !== "build") return missing("no-workspace");

    const recorded = deps.recordedCommit(cardId);
    const recordedHead = recorded?.headSha ?? null;

    const workspace = await deps.cardWorkspace(card).catch(() => null);
    if (workspace?.path) {
      const live = await readSettledDecisionsAt(
        { repoPath: workspace.path, recordedHead },
        deps.readDeps,
      );
      return { ...live, source: "workspace" as const };
    }
    if (recorded) {
      // The checkout is gone; the caption has to say so, or a snapshot reads as
      // the project's current decision set (AC-12).
      const fallback = await readSettledDecisionsAt(
        { repoPath: recorded.gitRoot, commit: recorded.headSha, recordedHead },
        deps.readDeps,
      );
      return { ...fallback, source: "recorded" as const };
    }
    return missing("no-workspace");
  }

  return { settledDecisions: readCard };
}

function missing(cause: "no-workspace"): UnreadableRead {
  return { state: "unreadable", cause, head: null, recordedHead: null };
}
