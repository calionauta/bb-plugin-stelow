import assert from "node:assert/strict";
import test from "node:test";
import { workflowSchema } from "../server/contracts.ts";

// Retiring a stored key is a DATA question, and the answer must not be a
// per-key tombstone. `state.md` and `stelow.json` hold rows written by an older
// build; those rows carry keys this version no longer has. The replacement rule
// is a property of the READER, not of the retired key: the persisted shape
// tolerates unknown keys, so a row from any older build parses, its retired
// keys vanish, and the fields that still mean something survive.

const legacyCard = {
  id: "card_legacy",
  name: "Seeded before the knob retired",
  description: "",
  status: "in-progress",
  stage: "research",
  quality: "production",
  explorationCount: 3,
  explorationHybrid: true,
  reviewMode: "Auto",
  reviewGates: [],
  dirHash: "abc123",
  phases: [],
  scopes: [],
  artifacts: [],
};

test("a stored row carrying a retired key still parses, and keeps what matters", () => {
  const row = workflowSchema.safeParse({
    ...legacyCard,
    supervisor: "high",
    reviewGates: ["spec", "interface", "scope"],
  });
  assert.equal(row.success, true, "an older row must never be rejected or silently reset");
  assert.deepEqual(row.data.reviewGates, ["spec", "interface", "scope"], "the surviving config keeps its value");
  assert.equal("supervisor" in row.data, false, "the retired key is dropped, not carried along");
});

test("tolerance is generic, so the NEXT retirement needs no schema change", () => {
  const row = workflowSchema.safeParse({
    ...legacyCard,
    quality: "experimental",
    someKnobFromAnotherBranch: "whatever",
    anotherRetiredThing: [1, 2, 3],
  });
  assert.equal(row.success, true, "an unknown key cannot be refused, or every retirement becomes a migration");
  assert.equal("someKnobFromAnotherBranch" in row.data, false, "only keys this schema declares come out the other side");
});

test("tolerance did not make the schema lax: a malformed KNOWN value still fails", () => {
  assert.equal(
    workflowSchema.safeParse({ ...legacyCard, explorationCount: "three" }).success,
    false,
    "a wrong-typed known value is still refused",
  );
  assert.equal(
    workflowSchema.safeParse({ ...legacyCard, id: undefined }).success,
    false,
    "a missing required key is still refused: tolerance is about UNKNOWN keys only",
  );
});
