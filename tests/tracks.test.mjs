import assert from "node:assert/strict";
import {
  CARD_KINDS,
  BOARD_MOVE_COLUMNS,
  LIGHTWEIGHT_KINDS,
  LIGHTWEIGHT_COLUMNS,
  LIGHTWEIGHT_COLUMN_LABELS,
  LIGHTWEIGHT_VISIBLE_COLUMNS,
  LIGHTWEIGHT_STATUS_BY_COLUMN,
  bandForKind,
  describeCardEnvironment,
  isLightweightKind,
  isValidKind,
  normalizeKind,
} from "../lib/tracks.mjs";

// The two tracks exist exactly once: research and explore. Build was removed
// with its board; `normalizeKind` still maps legacy rows forward so historic
// cards stay reachable instead of crashing a reader that meets one.
assert.deepEqual(CARD_KINDS, ["research", "explore"], "card kinds");
assert.deepEqual(LIGHTWEIGHT_KINDS, ["research", "explore"], "lightweight kinds");
// Bucket is the one word for "captured, nothing running yet" on every track
// (the stored key stays "inbox" — only the label changed, so no migration).
assert.deepEqual(LIGHTWEIGHT_COLUMNS, ["inbox", "doing", "done", "archived"], "lightweight columns");
assert.deepEqual(LIGHTWEIGHT_VISIBLE_COLUMNS, ["doing", "done", "archived"], "rendered lightweight boards hide the Bucket too");
assert.equal(LIGHTWEIGHT_COLUMN_LABELS.inbox, "Bucket", "the first column reads Bucket");
assert.equal(LIGHTWEIGHT_COLUMN_LABELS.done, "Done", "column labels");
assert.deepEqual(LIGHTWEIGHT_STATUS_BY_COLUMN, { inbox: "pending", doing: "in-progress", done: "completed", archived: "archived" }, "lightweight move mapping");
// With the Build board gone there is one catalog left, so the manual targets
// are exactly its columns — no merge, and nothing to dedupe.
assert.deepEqual(BOARD_MOVE_COLUMNS, ["inbox", "doing", "done", "archived"], "manual targets are the lightweight board's own columns");

// Membership predicates agree with the catalogs.
assert.equal(isValidKind("build"), false, "build is no longer a kind");
assert.equal(isValidKind("research"), true, "research is valid");
assert.equal(isValidKind("explore"), true, "explore is valid");
assert.equal(isLightweightKind("research"), true, "research is lightweight");
assert.equal(isLightweightKind("explore"), true, "explore is lightweight");

// One place normalizes a stored kind: an unrecognized value becomes research,
// which is where a legacy build row lands now that its track is gone.
assert.equal(normalizeKind("build"), "research", "a legacy build row resolves to research");
assert.equal(normalizeKind("bogus"), "research", "unknown falls back to research");

// Worker bands: each surviving track has its own, and a legacy or unknown kind
// lands on the research band — the same forward map `normalizeKind` applies, so
// a historic build row cannot be handed a band that no longer exists.
assert.equal(bandForKind("build"), "research", "a legacy build row takes the research band");
assert.equal(bandForKind("research"), "research", "research band");
assert.equal(bandForKind("explore"), "explore", "explore band");
assert.equal(bandForKind("bogus"), "research", "an unrecognized kind takes the research band");

// Spawn environment in one stored word: the open card reads it instead of
// guessing shared-vs-worktree from paths.
assert.equal(describeCardEnvironment({ exploratory: true }), "exploratory", "exploratory wins");
assert.equal(describeCardEnvironment({ exploratory: false, envType: "project-default" }), "managed", "BB-managed checkout");
assert.equal(describeCardEnvironment({ exploratory: false, envType: "host", workspaceType: "managed-worktree" }), "worktree", "managed worktree");
assert.equal(describeCardEnvironment({ exploratory: false, envType: "host", workspaceType: "unmanaged" }), "shared", "shared project checkout");
assert.equal(describeCardEnvironment({ exploratory: false, envType: "host", workspaceType: "personal" }), "personal", "personal workspace");
assert.equal(describeCardEnvironment({}), "unknown", "missing facts read as unknown, never a guess");

console.log("tracks test ok: kinds, lightweight lifecycle, bands, kind normalization");
