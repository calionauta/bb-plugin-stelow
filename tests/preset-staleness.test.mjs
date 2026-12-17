import assert from "node:assert/strict";
import Database from "better-sqlite3";
import {
  bandForCardKindStage,
  isWorkerPresetStale,
  liveWorkerCards,
  presetBandsForCardKindStage,
} from "../lib/preset-staleness.mjs";
import { refreshRestartPending } from "../lib/worker-ledger.mjs";
import { resolveReliablePreset } from "../lib/reliable-preset.mjs";

// Preset-staleness fan-out: any preset change (card pin, band, reliable
// override, preset delete) re-evaluates every live worker running under it.

assert.equal(bandForCardKindStage("research", "whatever"), "research", "research owns its band");
assert.equal(bandForCardKindStage("explore", "whatever"), "explore", "explore owns its band");
assert.equal(bandForCardKindStage("unknown", "anything"), "research", "unknown kinds normalize to research");
assert.deepEqual(presetBandsForCardKindStage("research", "research"), ["research"], "each track has one band");
assert.deepEqual(presetBandsForCardKindStage("explore", "explore"), ["explore"], "each track has one band");

const currentPreset = { presetId: "preset-a", workerPresetId: "preset-a", presetRestartPending: false };
assert.equal(
  isWorkerPresetStale({ workerThreadId: "thr_1" }, { card: currentPreset }),
  false,
  "a worker on the current preset is current",
);
assert.equal(
  isWorkerPresetStale(
    { workerThreadId: "thr_1" },
    { card: { ...currentPreset, presetId: "preset-b" } },
  ),
  true,
  "an id mismatch requires a fresh worker",
);
assert.equal(
  isWorkerPresetStale(
    { workerThreadId: "thr_1" },
    { card: { ...currentPreset, presetRestartPending: true } },
  ),
  true,
  "an explicit restart-pending flag wins over matching ids",
);
assert.equal(isWorkerPresetStale({ workerThreadId: null }, { card: currentPreset }), false, "a workerless card has no running preset to restart");
assert.equal(isWorkerPresetStale({ workerThreadId: "thr_1" }, null), false, "an unloaded detail cannot claim stale state");

const db = new Database(":memory:");
db.exec(`
  CREATE TABLE cards (id TEXT PRIMARY KEY, kind TEXT NOT NULL, stage TEXT NOT NULL, status TEXT NOT NULL, worker_thread_id TEXT, worker_preset_id TEXT, preset_restart_pending INTEGER NOT NULL DEFAULT 0);
  CREATE TABLE card_presets (card_id TEXT PRIMARY KEY, preset_id TEXT NOT NULL, assigned_at INTEGER NOT NULL);
  CREATE TABLE presets (id TEXT PRIMARY KEY, name TEXT NOT NULL);
  CREATE TABLE stage_presets (band TEXT PRIMARY KEY, preset_id TEXT NOT NULL, assigned_at INTEGER NOT NULL);
  CREATE TABLE reliable_preset (id INTEGER PRIMARY KEY CHECK (id = 1), preset_id TEXT NOT NULL, assigned_at INTEGER NOT NULL);
`);
const addCard = (id, kind, stage, status, thread, preset) =>
  db.prepare("INSERT INTO cards (id, kind, stage, status, worker_thread_id, worker_preset_id) VALUES (?, ?, ?, ?, ?, ?)").run(id, kind, stage, status, thread, preset);
addCard("live-research", "research", "research", "in-progress", "thr_1", "preset_band");
addCard("live-explore", "explore", "explore", "in-progress", "thr_2", "preset_band");
addCard("live-pinned", "research", "research", "in-progress", "thr_3", "preset_pin");
addCard("archived", "research", "research", "archived", "thr_4", "preset_band");
addCard("workerless", "explore", "explore", "in-progress", null, "preset_band");
db.prepare("INSERT INTO card_presets (card_id, preset_id, assigned_at) VALUES ('live-pinned', 'preset_pin', 1)").run();

assert.deepEqual(
  liveWorkerCards(db, null).map((row) => row.id).sort(),
  ["live-explore", "live-pinned", "live-research"],
  "only live workers on live cards are re-evaluated",
);
assert.deepEqual(
  liveWorkerCards(db, ["research"]).map((row) => row.id).sort(),
  ["live-pinned", "live-research"],
  "a research band change touches research workers only",
);
assert.deepEqual(
  liveWorkerCards(db, ["explore"]).map((row) => row.id),
  ["live-explore"],
  "an explore band change touches explore workers only",
);

const effectiveFor = (cardId) => {
  const pin = db.prepare("SELECT preset_id FROM card_presets WHERE card_id = ?").get(cardId);
  const reliable = db.prepare("SELECT preset_id FROM reliable_preset WHERE id = 1").get();
  const resolved = resolveReliablePreset({ cardPin: pin?.preset_id ?? null, reliableOverride: reliable?.preset_id ?? null, bandPreset: "preset_band", defaultPreset: "preset_default" });
  return resolved.presetId ?? "preset_default";
};
db.prepare("INSERT INTO reliable_preset (id, preset_id, assigned_at) VALUES (1, 'preset_reliable', 1)").run();
for (const card of liveWorkerCards(db, null)) {
  refreshRestartPending(db, card.id, card.worker_thread_id, card.worker_preset_id, effectiveFor(card.id));
}
const pending = (id) => db.prepare("SELECT preset_restart_pending AS p FROM cards WHERE id = ?").get(id).p;
assert.equal(pending("live-research"), 1, "an unpinned live worker flags restart under a new override");
assert.equal(pending("live-pinned"), 0, "a pinned worker is unaffected by the override");
assert.equal(pending("archived"), 0, "archived cards are never touched");
assert.equal(pending("workerless"), 0, "workerless cards are never touched");

console.log("preset staleness test ok: track band mapping, live filtering, cascade composition");
