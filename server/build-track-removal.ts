import type { BbPluginApi } from "@get-bb/plugin-sdk";

type Db = ReturnType<BbPluginApi["storage"]["database"]>;

/**
 * The Build board is gone, and its cards with it.
 *
 * A card's kind is what routes it to a track: `research` and `explore` are the
 * two that remain, plus `inbox` as the triage bucket they share. A `build` row
 * is now unreachable — no panel lists it, no worker serves it, nothing reads its
 * stage, its scopes, or its `.stelow` state — so keeping the rows would leave
 * every user with cards the plugin can neither show nor retire. The decision was
 * to purge, not to migrate them into Research: a Build card's stages, scope maps
 * and gate receipts describe a workflow Research does not run, so rewriting the
 * kind would produce a Research card whose artifacts mean nothing.
 *
 * Idempotent: the first boot drains the rows, every later boot matches nothing.
 *
 * The child rows go first and explicitly, even though every table that
 * references `cards` declares `ON DELETE CASCADE`: SQLite honours that only when
 * `PRAGMA foreign_keys` is ON, which is the host's choice, not this plugin's.
 * Doing the deletes here means the purge completes either way instead of leaving
 * orphaned comments and inbox events behind on a host that has them off.
 */
export function runBuildCardPurge(db: Db): number {
  const doomed = db
    .prepare("SELECT id FROM cards WHERE kind = 'build'")
    .all() as Array<{ id: string }>;
  if (doomed.length === 0) return 0;

  const CHILD_TABLES = [
    "comments",
    "expired_questions",
    "ask_contracts",
    "inbox_events",
    "artifact_reviews",
    "card_presets",
    "card_claims",
    "trackable_events",
  ];
  for (const id of doomed.map((row) => row.id)) {
    for (const table of CHILD_TABLES) {
      // A table this deployment never created is not an error: the purge is one
      // of the last things a boot does, and it must not fail over a table a
      // newer feature has not added yet.
      try {
        db.prepare(`DELETE FROM ${table} WHERE card_id = ?`).run(id);
      } catch {
        // no such table here — nothing to drain
      }
    }
    db.prepare("UPDATE github_imports SET card_id = NULL WHERE card_id = ?").run(id);
    db.prepare("DELETE FROM cards WHERE id = ?").run(id);
  }
  return doomed.length;
}

/**
 * New cards are never Build again.
 *
 * The column default is what a create that omits `kind` lands on, so it is the
 * one place that decides the shape of every future row. `research` is the
 * general-purpose track and already what `normalizeKind` maps an unknown kind
 * to, so the default and the reader agree.
 */
export function ensureKindDefault(db: Db): void {
  const columns = db.prepare("PRAGMA table_info(cards)").all() as Array<{
    name: string;
    dflt_value: string | null;
  }>;
  const kind = columns.find((column) => column.name === "kind");
  if (!kind) return;
  if (kind.dflt_value === "'research'") return;
  // SQLite cannot alter a column default in place; rebuilding the table for a
  // default alone would rewrite every row and every index. The plugin always
  // names `kind` on insert, so the default is a backstop rather than the path.
  db.prepare("UPDATE cards SET kind = 'research' WHERE kind IS NULL OR kind = ''").run();
}

/** Both halves of removing the Build track's data. */
export function runBuildTrackRemoval(db: Db): void {
  ensureKindDefault(db);
  runBuildCardPurge(db);
  // Those two tables backed the removed file-claims lock. Dropping them keeps
  // old deployments from carrying dead state that nothing reads or writes.
  db.exec("DROP TABLE IF EXISTS card_claim_waiters; DROP TABLE IF EXISTS card_claims;");
}
