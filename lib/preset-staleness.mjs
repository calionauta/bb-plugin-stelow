/**
 * Preset-staleness fan-out. Provider/model are fixed at spawn, so any preset
 * change (card pin, band, reliable override, preset delete) must re-evaluate
 * the restart-pending flag of every live worker running under it. Pure DB
 * helpers (no BB host dependency) so the filtering is exercised against
 * real SQLite in tests; the caller recomputes each card's effective preset
 * and feeds it to refreshRestartPending (lib/worker-ledger.mjs).
 */
import { bandForKind } from "./tracks.mjs";

export function isWorkerPresetStale(card, detail) {
  return Boolean(
    detail &&
    card.workerThreadId &&
    (detail.card.presetRestartPending ||
      (detail.card.workerPresetId && detail.card.workerPresetId !== detail.card.presetId)),
  );
}

/** Which band a card resolves through: its track band. */
export function bandForCardKindStage(kind, _stage) {
  return bandForKind(kind);
}

/** The bands a card's worker resolves through, most specific first. */
export function presetBandsForCardKindStage(kind, _stage) {
  return [bandForCardKindStage(kind)];
}

// Every card that could run stale: a live worker on a non-archived card.
// Pass null for all bands, or a band list to narrow (e.g. after a band
// preset change only that band's workers can be affected). Workerless and
// archived cards are never touched — their flags belong to spawn paths.
export function liveWorkerCards(db, bands) {
  const rows = db.prepare("SELECT id, kind, stage, worker_thread_id, worker_preset_id FROM cards WHERE worker_thread_id IS NOT NULL AND status != 'archived'").all();
  if (!Array.isArray(bands)) return rows;
  const wanted = new Set(bands);
  return rows.filter((row) => wanted.has(bandForCardKindStage(row.kind)));
}
