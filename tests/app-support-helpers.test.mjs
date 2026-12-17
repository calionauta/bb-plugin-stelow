import assert from "node:assert/strict";
import { accessoryTone, activeCardCount } from "../lib/app-support-state.mjs";

// The tab count has to match the board it labels. A card in the Bucket is
// counted on the Bucket's own header button, so counting it here showed the
// same card twice and made the tab disagree with the columns beside it.
const cards = [
  { id: "parked", kind: "research", status: "pending" },
  { id: "research", kind: "research", status: "in-progress" },
  { id: "explore", kind: "explore", status: "in-progress" },
  { id: "done", kind: "research", status: "completed" },
  { id: "archived", kind: "explore", status: "archived" },
];
assert.equal(activeCardCount(cards), 2, "sidebar counts only cards in each track's Doing column");
assert.equal(activeCardCount([]), 0, "an empty board has no active cards");
// Terminality is read off the column, so a terminal status is excluded for a
// reason that survives a new terminal outcome being added to the catalog: this
// pair of cards differ from the counted ones ONLY in status.
assert.equal(
  activeCardCount([
    { id: "done", kind: "research", status: "completed" },
    { id: "archived", kind: "explore", status: "archived" },
  ]),
  0,
  "a completed or archived card is history, whatever its stage or worker",
);
assert.equal(
  activeCardCount([{ id: "parked", kind: "research", status: "pending" }]),
  0,
  "a parked Bucket card is not on a board column, so the tab does not count it",
);
assert.equal(
  activeCardCount([{ id: "parked", kind: "research", status: "pending" }]),
  0,
  "the lightweight Bucket parks on status, and a research card reads as Bucket the same way",
);
assert.equal(
  activeCardCount([{ id: "legacy", kind: "explore", status: "paused" }]),
  0,
  "an unmapped legacy status parks in the Bucket, not in Doing",
);
assert.equal(
  accessoryTone(2, "active-tone"),
  "active-tone",
  "a nonzero accessory count uses the track's attention tone",
);
assert.equal(
  accessoryTone(0, "active-tone"),
  "bg-muted text-muted-foreground",
  "an empty accessory uses the quiet tone",
);

console.log("app support helpers test ok: counts and tones");
