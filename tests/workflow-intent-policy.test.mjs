import assert from "node:assert/strict";
import { freshStatusForReseed, resolveReseedIntent } from "../lib/workflow-intent-policy.mjs";

assert.deepEqual(
  resolveReseedIntent({ kind: "research", intent: "investigate" }, "investigate"),
  { intent: "investigate", reclassified: false },
  "reseed preserves the card's stored intent",
);
assert.deepEqual(
  resolveReseedIntent({ kind: "explore", intent: "investigate" }),
  { intent: "investigate", reclassified: false },
  "omitted request intent preserves the stored intent",
);
assert.equal(
  resolveReseedIntent({ kind: "research", intent: "investigate" }, "feature"),
  null,
  "a card cannot receive a different workflow type while reseeding",
);
assert.equal(freshStatusForReseed({ kind: "research", status: "completed" }), "pending", "research restarts in the Bucket");
assert.equal(freshStatusForReseed({ kind: "explore", status: "completed" }), "pending", "explore restarts in the Bucket");
assert.equal(freshStatusForReseed({ kind: "research", status: "completed" }), "pending", "reseeding always reopens the straight-track workflow");

console.log("workflow intent policy test ok: reseed preserves intent, restarts pending");
