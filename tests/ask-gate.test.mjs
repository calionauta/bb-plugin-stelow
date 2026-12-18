import assert from "node:assert/strict";
import { decideAskGate } from "../lib/question-gate.mjs";

const clean = {
  liveCount: 0,
  expiredCount: 0,
  forced: false,
  groups: [{ question: "Which direction should launch?", options: [{ label: "Keep it", description: "go", preview: null, artifact: null }] }],
};

assert.deepEqual(decideAskGate(clean), { allowed: true, reason: null, code: 0 }, "a clean ask passes");
assert.equal(decideAskGate({ ...clean, liveCount: 2 }).code, 1, "duplicate is transient");
assert.match(decideAskGate({ ...clean, expiredCount: 1 }).reason ?? "", /still answerable/);
assert.match(decideAskGate({ ...clean, liveCount: 1, forced: true }).reason ?? "", /already pending/);
assert.match(decideAskGate({ ...clean, groups: [{ question: "ping", options: [{ label: "a" }] }] }).reason ?? "", /placeholder/);
assert.equal(decideAskGate({ ...clean, groups: [{ question: "Choose?", options: [{ label: "First choice" }, { label: "Second choice" }] }] }).allowed, true);
console.log("ask gate test ok: duplicate, expired, substance and shape precedence pinned");
