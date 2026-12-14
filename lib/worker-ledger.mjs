/**
 * Worker-thread ledger + preset-staleness transitions. Pure DB helpers (no BB
 * host dependency) so the lifecycle is exercised against real SQLite in tests.
 *
 * Background: provider/model are fixed at spawn, so a preset change only
 * lands on a fresh worker. Staleness is explicit state
 * (`preset_restart_pending`), not id inference — ids can lie when a stored
 * preset id claims an override the running thread predates.
 */

export function recordWorkerThread(db, cardId, threadId, presetId, endedReason) {
  const ts = Date.now();
  const close = db.prepare("UPDATE card_threads SET ended_at = ?, ended_reason = ? WHERE card_id = ? AND ended_at IS NULL").run(ts, endedReason, cardId);
  db.prepare("INSERT INTO card_threads (thread_id, card_id, preset_id, started_at, ended_at, ended_reason) VALUES (?, ?, ?, ?, NULL, NULL)").run(threadId, cardId, presetId, ts);
  return close.changes;
}

export function stallCount(db, cardId) {
  try {
    return db.prepare("SELECT COUNT(*) AS count FROM inbox_events WHERE card_id = ? AND kind = 'paused'").get(cardId).count;
  } catch {
    return 0;
  }
}

/**
 * Recompute the restart-pending flag after an override assign/reset.
 * Returns the flag value written.
 */
export function refreshRestartPending(db, cardId, workerThreadId, workerPresetId, effectivePresetId) {
  const pending = workerThreadId != null && effectivePresetId !== workerPresetId ? 1 : 0;
  db.prepare("UPDATE cards SET preset_restart_pending = ? WHERE id = ?").run(pending, cardId);
  return pending;
}

/**
 * Flag a thread that provably predates the current preset override (born
 * before it was assigned). Returns true when the flag was raised.
 * Never clears — only spawn paths clear, so a flagged card keeps offering
 * Restart until it actually happens.
 */
/**
 * Flag a thread that provably predates the current preset override (born
 * before it was assigned). Returns true when the flag was raised.
 * Never clears — only spawn paths clear, so a flagged card keeps offering
 * Restart until it actually happens.
 */
export function assignedPreset(db, cardId) {
  return db.prepare("SELECT preset_id, assigned_at FROM card_presets WHERE card_id = ?").get(cardId);
}

/**
 * The explicit clear for `healPresetStaleness`'s never-clears rule. Spawn
 * paths call this when a fresh worker starts: a new thread was born after
 * every override, so a carried flag would offer a Restart for staleness
 * that no longer exists. Returns true when a raised flag was lowered.
 */
export function clearPresetStaleness(db, cardId) {
  return db.prepare("UPDATE cards SET preset_restart_pending = 0 WHERE id = ? AND preset_restart_pending != 0")
    .run(cardId).changes > 0;
}

/** How long after a thread is born a preset write is still the create itself.
 *
 * Creation spawns the thread and only then pins the card's preset, so a brand-new
 * card's own override lands a few hundred milliseconds after its thread exists.
 * Without this window every composer-created card reads as "preset changed —
 * needs a fresh worker" from its first second: Retry and Resume disappear and
 * only Restart is offered, which throws the live thread away. A person's preset
 * edit is seconds to days later, so five seconds separates the two.
 */
const CREATE_WINDOW_MS = 5000;

export function healPresetStaleness(db, cardId, threadBorn, flagSet) {
  if (flagSet) return false;
  if (typeof threadBorn !== "number") return false;
  const override = assignedPreset(db, cardId);
  if (!override || !(threadBorn < override.assigned_at - CREATE_WINDOW_MS)) return false;
  db.prepare("UPDATE cards SET preset_restart_pending = 1 WHERE id = ?").run(cardId);
  return true;
}
