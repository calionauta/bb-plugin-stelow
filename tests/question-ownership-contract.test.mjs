import assert from "node:assert/strict";
import { decideAskGate } from "../lib/question-gate.mjs";

// The CLI seam sets ownerRequired; the gate owns the refusal.
const clean = {
  liveCount: 0,
  expiredCount: 0,
  kind: "build",
  intent: "feature",
  stage: "shape",
  tag: "standard",
  forced: false,
  groups: [{ question: "Which way?", options: [{ label: "Left", description: "a", preview: null, artifact: null }] }],
};

// A standard ask with no owner is refused, both exits named, even under --force.
const missing = decideAskGate({ ...clean, ownerRequired: true, owner: undefined });
assert.equal(missing.allowed, false);
assert.match(missing.reason ?? "", /no owner/);
assert.match(missing.reason ?? "", /product\|flow\|blocked/);
assert.equal(decideAskGate({ ...clean, ownerRequired: true, forced: true, owner: undefined }).allowed, false);

// A product owner passes.
assert.equal(decideAskGate({ ...clean, ownerRequired: true, owner: "product" }).allowed, true);

// A flow owner on an option that changes cost is refused and redirected.
const costFlow = decideAskGate({
  ...clean,
  ownerRequired: true,
  owner: "flow",
  groups: [{ question: "Which?", options: [{ label: "Option B", description: "raises the cost", preview: null, artifact: null }] }],
});
assert.equal(costFlow.allowed, false);
assert.match(costFlow.reason ?? "", /product/);

// A genuine flow ask (how/when only) is allowed this cycle — shadow, not enforce.
const realFlow = decideAskGate({
  ...clean,
  ownerRequired: true,
  owner: "flow",
  groups: [{
    question: "Side worktree or parked?",
    options: [{ label: "Side worktree", description: "build off origin/master", preview: null, artifact: null }],
  }],
});
assert.equal(realFlow.allowed, true);

// Legacy callers that pass no owner and no ownerRequired keep the old behavior.
assert.equal(decideAskGate(clean).allowed, true);
