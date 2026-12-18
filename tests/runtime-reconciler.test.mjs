import assert from "node:assert/strict";
import test from "node:test";
import Database from "better-sqlite3";
import { startReconciler } from "../server/runtime/reconciler.ts";

const CARD_ROWS = [
  ["live", "in-progress", "thread-1", "running"],
  ["done", "completed", null, "idle"],
  ["finished", "completed", "thread-2", "idle"],
  ["blocked", "blocked", "thread-3", "idle"],
];

function fixtureDb() {
  const db = new Database(":memory:");
  db.exec("CREATE TABLE cards (id TEXT PRIMARY KEY, status TEXT, worker_thread_id TEXT, activity TEXT)");
  db.exec(`CREATE TABLE inbox_events (
    id TEXT PRIMARY KEY, card_id TEXT NOT NULL, kind TEXT NOT NULL,
    summary TEXT NOT NULL, dedupe_key TEXT NOT NULL UNIQUE,
    occurred_at INTEGER NOT NULL, read_at INTEGER, archived_at INTEGER,
    resolved_at INTEGER, resolved_reason TEXT, severity INTEGER,
    severity_reasons TEXT, occurrences INTEGER
  )`);
  const insert = db.prepare("INSERT INTO cards VALUES (?, ?, ?, ?)");
  for (const row of CARD_ROWS) insert.run(...row);
  return db;
}

test("reconciler refreshes live cards only and disposes its timer", () => {
  const db = fixtureDb();
  const calls = { synced: [], severity: 0, cleared: false };
  let scheduledTick;
  const reconciler = startReconciler({
    db,
    bb: { realtime: { publish: () => {} } },
    now: () => 10_000,
    syncThreadState: async (id) => { calls.synced.push(id); },
    maybeBumpSeverity: async () => { calls.severity += 1; },
    onError: (phase, error) => { throw new Error(`${phase}: ${error}`); },
    scheduler: {
      setInterval: (callback, delay) => {
        assert.equal(delay, 45_000);
        scheduledTick = callback;
        return 1;
      },
      clearInterval: (timer) => {
        assert.equal(timer, 1);
        calls.cleared = true;
      },
    },
  });
  try {
    scheduledTick();
    assert.deepEqual(calls.synced, ["live"], "only the live card is synced");
    assert.equal(calls.severity, 1);
    reconciler.dispose();
    assert.equal(calls.cleared, true);
    db.close();
    reconciler.tick();
    assert.equal(calls.severity, 1, "a closed database skips reconciliation");
  } finally {
    if (db.open) db.close();
  }
});
