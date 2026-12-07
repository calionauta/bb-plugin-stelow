import assert from "node:assert/strict";
import test from "node:test";
import { lifecycleRpcContract } from "../server/lifecycle-rpc-contract.ts";

// The creation contract is the only door a research card comes through, so the
// multi-pick rules are asserted here rather than in the dialog: the dialog is
// one caller, and a disabled control is not a protection.

const schema = lifecycleRpcContract.createResearchCard.input;
const base = {
  projectId: "project_1",
  environment: null,
  prompt: "Who are our buyers?",
  attachments: [],
};

function parse(extra) {
  return schema.safeParse({ ...base, ...extra });
}

test("an ordered multi pick is accepted as sent", () => {
  const result = parse({ strategies: ["pricing", "job-to-be-done", "ads"] });
  assert.equal(result.success, true);
  assert.deepEqual(result.data.strategies, ["pricing", "job-to-be-done", "ads"], "the order is the plan");
});

test("the legacy single pick still parses, so an old caller keeps working", () => {
  const result = parse({ strategy: "pricing" });
  assert.equal(result.success, true);
  assert.equal(result.data.strategy, "pricing");
});

test("sending both fields is refused, never silently resolved", () => {
  const result = parse({ strategy: "pricing", strategies: ["ads"] });
  assert.equal(result.success, false);
  assert.match(result.error.issues.map((issue) => issue.message).join(" "), /not both/);
});

test("sending neither field is refused, so no card can start with no strategy", () => {
  const result = parse({});
  assert.equal(result.success, false);
  assert.match(result.error.issues.map((issue) => issue.message).join(" "), /at least one/);
});

test("more than the cap is refused at the schema, not only in the picker", () => {
  const result = parse({ strategies: ["a", "b", "c", "d"] });
  assert.equal(result.success, false);
});

test("an unknown key is still refused by .strict()", () => {
  const result = parse({ strategy: "pricing", strategiesNote: "extra" });
  assert.equal(result.success, false);
});
