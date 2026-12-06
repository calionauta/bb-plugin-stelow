/**
 * The collaborators `createCardPauseHandlers` takes, recorded rather than faked:
 * every call a handler makes lands in `calls`, so a test can assert both what ran
 * and — for a refusal — that nothing ran at all.
 *
 * Shared by `card-pause.test.mjs` (the pause half) and
 * `card-pause-resume.test.mjs` (the resume half), so the ticket's two halves each
 * stay under the repo's file budget without copying the fixture.
 */
import Database from "better-sqlite3";
import { ensureInboxResolvedReasonColumn } from "../../lib/inbox-events.mjs";
import { ensureInboxOccurrencesColumn } from "../../lib/inbox-error-event.mjs";

/** Only the tables the pause path touches, with the real column migrations. */
export function schema() {
  const db = new Database(":memory:");
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE cards (id TEXT PRIMARY KEY);
    CREATE TABLE inbox_events (
      id TEXT PRIMARY KEY, card_id TEXT NOT NULL, kind TEXT NOT NULL,
      summary TEXT NOT NULL, dedupe_key TEXT NOT NULL UNIQUE, occurred_at INTEGER NOT NULL,
      read_at INTEGER, archived_at INTEGER, resolved_at INTEGER,
      severity INTEGER NOT NULL DEFAULT 1, severity_reasons TEXT NOT NULL DEFAULT '[]',
      holder_card_id TEXT, holder_file TEXT,
      FOREIGN KEY (card_id) REFERENCES cards(id) ON DELETE CASCADE
    );
  `);
  ensureInboxResolvedReasonColumn(db);
  ensureInboxOccurrencesColumn(db);
  return db;
}

export function harness({
  cardValue,
  fresh = { ok: true, error: null },
  environmentId = null,
  livePush = null,
} = {}) {
  const calls = [];
  const db = schema();
  db.prepare("INSERT OR IGNORE INTO cards VALUES (?)").run("card-1");
  const deps = {
    cardEnvironmentId: async () => environmentId,
    livePushShell: async (id) => {
      calls.push(["livePushShell", id]);
      return livePush;
    },
    db,
    bb: {
      realtime: { publish: (...args) => calls.push(["publish", ...args]) },
    },
    now: () => 500,
    getCard: () => cardValue,
    updateCard: (...args) => calls.push(["update", ...args]),
    workers: {
      stop: async (...args) => calls.push(["stop", ...args]),
      fresh: async (...args) => {
        calls.push(["fresh", ...args]);
        return fresh;
      },
    },
    stopOwnedRuns: async (...args) => {
      calls.push(["stopOwnedRuns", ...args]);
      return true;
    },
    cancelScopeBatches: (...args) => calls.push(["cancelBatches", ...args]),
    releaseClaims: async (...args) => calls.push(["releaseClaims", ...args]),
    logCardComment: (...args) => calls.push(["comment", ...args]),
    errors: { cardNotFound: "not found" },
  };
  return { deps, calls, db };
}

/** A started card, so every refusal test has to opt out of the happy shape. */
export const buildCard = (overrides = {}) => ({
  id: "card-1",
  kind: "build",
  status: "in-progress",
  stage: "verification",
  activity: "running",
  worker_thread_id: "thr_live",
  ...overrides,
});
