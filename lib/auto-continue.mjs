// Auto-continue bookkeeping columns and reset for card completion.
import { ensureColumns } from "./sqlite-columns.mjs";

export function ensureAutoContinueColumns(db) {
  ensureColumns(db, "cards", [
    ["auto_continue_count", "INTEGER NOT NULL DEFAULT 0"],
    ["auto_continue_stage", "TEXT"],
    // The text of the turn that was running the last time the card idled. This
    // is the baseline the resume rule compares against, and it is deliberately
    // NOT the same column as `last_assistant_text`: the running projection
    // rewrites that one on every sync, and a sync is reached from a card-detail
    // READ as well as from a thread event. Comparing against a field a reader
    // can overwrite made "did this turn produce anything new" depend on whether
    // anyone happened to look at the card mid-turn. Written only when the card
    // parks or resumes, so it survives reads.
    ["last_idle_text", "TEXT"],
  ]);
}

export function resetAutoContinue() {
  return { count: 0, stage: null };
}

