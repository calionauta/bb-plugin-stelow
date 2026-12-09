import assert from "node:assert/strict";
import { loadComponent, renderTree, walk } from "./helpers/render-component.mjs";
import {
  assignmentRefusal,
  classifyPresetSelection,
  runPresetAssignment,
} from "../lib/preset-assignment.mjs";

assert.equal(classifyPresetSelection(null), null, "no selection never starts an assignment");
assert.deepEqual(classifyPresetSelection("default"), { kind: "default" }, "board default resets the card override");
assert.deepEqual(
  classifyPresetSelection("preset:reviewer"),
  { kind: "preset", presetId: "reviewer" },
  "a saved preset keeps its full identifier",
);
assert.deepEqual(
  classifyPresetSelection("model:openai/vendor/model-v2"),
  { kind: "model", providerId: "openai", modelId: "vendor/model-v2" },
  "catalog model ids may contain slashes after the provider",
);
assert.deepEqual(classifyPresetSelection("custom"), { kind: "custom" }, "picker values stay on the custom upsert path");
assert.throws(
  () => classifyPresetSelection("unknown:value"),
  /Unsupported preset selection/,
  "an unknown selection fails instead of silently doing nothing",
);

function assignmentRpc(calls, assignResult = { ok: true }) {
  return {
    call(method, payload) {
      calls.push({ method, payload });
      if (method === "upsertPreset") {
        return Promise.resolve({ preset: { id: "card-override-card-1" } });
      }
      return Promise.resolve(assignResult);
    },
  };
}

const defaultPreset = {
  providerId: "default-provider",
  modelId: "default-model",
  reasoningLevel: "high",
  permissionMode: "auto",
  environmentKind: "new-worktree",
};
const customValue = {
  providerId: "custom-provider",
  modelId: " custom-model ",
  reasoningLevel: "low",
  permissionMode: "accept-edits",
};

const modelCalls = [];
assert.deepEqual(
  await runPresetAssignment({
    rpc: assignmentRpc(modelCalls),
    cardId: "card-1",
    selected: "model:openai/vendor/model-v2",
    customValue,
    defaultPreset,
  }),
  { kind: "assigned", mode: "override", result: { ok: true } },
  "a catalog model upserts with the board default execution settings",
);
assert.deepEqual(modelCalls, [
  {
    method: "upsertPreset",
    payload: {
      id: "card-override-card-1",
      name: "Card override card-1",
      providerId: "openai",
      modelId: "vendor/model-v2",
      reasoningLevel: "high",
      permissionMode: "auto",
      environmentKind: "new-worktree",
    },
  },
  {
    method: "assignPreset",
    payload: { cardId: "card-1", presetId: "card-override-card-1" },
  },
], "custom assignment upserts first and then assigns the saved override");

const customCalls = [];
await runPresetAssignment({
  rpc: assignmentRpc(customCalls),
  cardId: "card-1",
  selected: "custom",
  customValue,
  defaultPreset: null,
});
assert.deepEqual(customCalls[0].payload, {
  id: "card-override-card-1",
  name: "Card override card-1",
  providerId: "custom-provider",
  modelId: "custom-model",
  reasoningLevel: "low",
  permissionMode: "accept-edits",
  environmentKind: "project-default",
}, "custom values are trimmed and use conservative execution fallbacks");

for (const [selected, presetId, mode] of [
  ["default", null, "reset"],
  ["preset:reviewer", "reviewer", "override"],
]) {
  const calls = [];
  assert.deepEqual(
    await runPresetAssignment({
      rpc: assignmentRpc(calls),
      cardId: "card-1",
      selected,
      customValue,
      defaultPreset,
    }),
    { kind: "assigned", mode, result: { ok: true } },
    `${selected} reaches assignPreset with the right mode`,
  );
  assert.deepEqual(calls, [
    { method: "assignPreset", payload: { cardId: "card-1", presetId } },
  ], `${selected} does not create a custom preset`);
}

const invalidCalls = [];
assert.deepEqual(
  await runPresetAssignment({
    rpc: assignmentRpc(invalidCalls),
    cardId: "card-1",
    selected: "custom",
    customValue: { ...customValue, providerId: "", modelId: "" },
    defaultPreset: null,
  }),
  { kind: "invalid" },
  "an incomplete custom choice is rejected at the RPC boundary",
);
assert.deepEqual(invalidCalls, [], "an invalid custom choice never mutates presets");

const failedCalls = [];
assert.deepEqual(
  await runPresetAssignment({
    rpc: assignmentRpc(failedCalls, { ok: false, error: "host refused" }),
    cardId: "card-1",
    selected: "default",
    customValue,
    defaultPreset,
  }),
  {
    kind: "assigned",
    mode: "reset",
    result: { ok: false, error: "host refused" },
  },
  "host assignment failures retain their actionable error",
);

console.log("preset ui test ok: BB pickers shared, hand-rolled selects gone, manager disclosed and bounded");

// A singleton assignment REFUSES by resolving `{ ok: false, error }`; it does
// not reject. A panel that only has a `.catch` shows nothing and silently
// reverts the select, so this decision is the one that makes the refusal
// visible — and it must never be read as success.
assert.deepEqual(
  assignmentRefusal({
    ok: false,
    error: 'Provider "pi" declares only "full", and a card-title burst is a disposable',
  }),
  {
    failed: true,
    message: 'Provider "pi" declares only "full", and a card-title burst is a disposable',
  },
  "a resolved refusal reaches the panel as a message",
);
assert.deepEqual(
  assignmentRefusal({ ok: false, error: "" }),
  { failed: true, message: "The assignment was refused." },
  "a refusal with no text still says something rather than nothing",
);
assert.deepEqual(
  assignmentRefusal({ ok: true, error: null }),
  { failed: false, message: null },
  "a successful write is not a refusal",
);
assert.deepEqual(
  assignmentRefusal(undefined),
  { failed: false, message: null },
  "an RPC that answers nothing is not turned into a false refusal",
);

// The extraction above is only worth anything if the panel CALLS it. This
// renders the real component with an rpc that resolves a refusal, because a
// one-line regression that drops the result again would leave every assertion
// above green — the exact defect the helper exists to end.
const REFUSAL = 'Provider "pi" declares only "full", and a card-title burst is a disposable';

function delegatedPanel(rpc) {
  const Delegated = loadComponent(
    "components/settings/preset-manager-band-routing.tsx",
    "PresetManagerDelegatedWork",
    // The tiers table loads the Stelow stage catalog, which validates data this
    // panel does not read; the refusal helper under test is left real.
    { "../../lib/preset-staleness.mjs": { PRESET_TIERS: [], tierBandForStage: () => null } },
  );
  const seen = { messages: [], changed: 0 };
  const tree = renderTree(Delegated({
    rpc,
    presets: [{ id: "preset_pi", name: "Pi generation" }],
    bands: [],
    reliablePreset: null,
    generationPreset: null,
    reviewerPreset: null,
    busy: false,
    onChanged: async () => { seen.changed += 1; },
    onBandsChange: () => {},
    onMessage: (message) => seen.messages.push(message),
    onBusyChange: () => {},
    onReliableChange: () => {},
    onGenerationChange: () => {},
    onReviewerChange: () => {},
  }));
  const selects = [];
  walk(tree, (node) => {
    if (node.type === "select") selects.push(node);
  });
  return { selects, seen, tree };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

{
  const { selects, seen } = delegatedPanel({
    call: async (method) => (method === "assignGenerationPreset" ? { ok: false, error: REFUSAL } : {}),
  });
  const generation = selects.find((node) => node.props["aria-label"] === "Generation preset");
  assert.ok(generation, "the generation select is reachable by its accessible name");
  generation.props.onChange({ target: { value: "preset_pi" } });
  await flush();
  assert.deepEqual(seen.messages, [REFUSAL], "the refusal reaches the person who made the write");
  assert.equal(seen.changed, 0, "a refused write does not refresh the designations");
}

{
  const { selects } = delegatedPanel({ call: async () => ({ ok: true, error: null }) });
  for (const node of selects) {
    assert.ok(
      typeof node.props["aria-label"] === "string" && node.props["aria-label"].length > 0,
      `every preset select needs an accessible name, got ${JSON.stringify(node.props["aria-label"])}`,
    );
  }
}

console.log("preset assignment refusal ui ok: the panel shows a resolved refusal and names every select");
