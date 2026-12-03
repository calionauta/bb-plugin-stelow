import { type BbPluginApi } from "@get-bb/plugin-sdk";

/** A card's newest recorded verification commit: where it ran and what it saw. */
export type RecordedCommit = { gitRoot: string; headSha: string };

type Db = ReturnType<BbPluginApi["storage"]["database"]>;

/**
 * The commit a card recorded for itself, used only when its workspace is gone.
 *
 * Discard removes the worktree and deletes its branch, so a record committed on
 * a card branch would otherwise vanish and the panel would answer `unreadable`
 * on exactly the cards this feature exists for. `verification_runs` carries
 * both `git_root` and `head_sha` as NOT NULL with a card-scoped index, which is
 * the only card-level commit evidence the schema has: the `cards` table stores
 * no commit, and `question_evidence` rows only exist when an artifact-bearing
 * question was asked.
 *
 * The honest limit, stated here rather than discovered later: `git_root` is the
 * path git ran in. If that path no longer resolves the read answers
 * `no-workspace` — this reader never pretends the recorded commit is stronger
 * than a surviving repository.
 *
 * Precedent for the query shape: `server/runtime/card-ledger.ts` reads the same
 * newest row for the ledger's verified HEAD.
 */
export function createRecordedCommitReader(db: Db) {
  return function recordedCommit(cardId: string): RecordedCommit | null {
    try {
      const row = db
        .prepare(
          "SELECT git_root, head_sha FROM verification_runs WHERE card_id = ? ORDER BY created_at DESC LIMIT 1",
        )
        .get(cardId) as { git_root: string; head_sha: string } | undefined;
      if (!row?.git_root || !row?.head_sha) return null;
      return { gitRoot: row.git_root, headSha: row.head_sha };
    } catch {
      return null;
    }
  };
}
