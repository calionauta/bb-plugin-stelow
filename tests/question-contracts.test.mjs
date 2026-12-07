import assert from "node:assert/strict";
import { checkAdvanceContracts } from "../lib/advance-contracts.mjs";
import { loadQuestionContracts, requiredForStage, validateAskContracts } from "../lib/question-contracts.mjs";
import { declaredWorkflowConfig, parseWorkflowConfig } from "../lib/workflow-config.mjs";

// The generated catalog is the host's only source for question contracts.
const contracts = loadQuestionContracts();
assert.ok(contracts.length > 0, "generated catalog contains question contracts");
assert.equal(new Set(contracts.map(({ stage, id }) => `${stage}/${id}`)).size, contracts.length, "question ids are unique per stage");

const humanModes = [
  "Product Spec + Interface Gates",
  "Product Spec + Interface + Scopes",
  "Product Spec + Interface + Tech Review",
  "Product Spec + Interface + Tech Review + Code Diff",
];
for (const reviewMode of humanModes) {
  assert.deepEqual(
    requiredForStage({ stage: "selection", reviewMode, explorationCount: 3 }),
    [{ id: "interface-pick", kind: "human-ask", receipt: "interfaces/selected-interface.md" }],
    `${reviewMode} requires the human interface pick at breadth 3`,
  );
}
// A legacy appetite string maps once to its breadth.
assert.deepEqual(
  requiredForStage({ stage: "selection", reviewMode: humanModes[0], appetite: "Core" }),
  [{ id: "interface-pick", kind: "human-ask", receipt: "interfaces/selected-interface.md" }],
  "legacy Core appetite maps to breadth 3",
);

assert.deepEqual(
  requiredForStage({ stage: "selection", reviewMode: "Auto", explorationCount: 2 }),
  [{ id: "interface-pick-auto", kind: "agent-receipt", receipt: "interfaces/selected-interface.md" }],
  "Auto requires the agent's selected-interface receipt",
);
assert.deepEqual(
  requiredForStage({ stage: "selection", reviewMode: "Product Spec Gate", explorationCount: 5, kind: "agent-receipt" }),
  [{ id: "interface-pick-auto", kind: "agent-receipt", receipt: "interfaces/selected-interface.md" }],
  "kind filtering retains the requested receipt contract",
);
assert.deepEqual(requiredForStage({ stage: "selection", reviewMode: "Unknown", explorationCount: 3 }), [], "unknown modes fail open");
assert.deepEqual(
  requiredForStage({ stage: "selection", reviewMode: humanModes[0], explorationCount: 1 }),
  [],
  "count 1 has no multi-option selection contract",
);

// The architecture stage resolves its own pick: human ask at tech-review
// modes, worker adoption below.
const ARCH_PICK = { id: "architecture-pick", kind: "human-ask", receipt: "architecture/selected-architecture.md" };
const ARCH_AUTO = { id: "architecture-pick-auto", kind: "agent-receipt", receipt: "architecture/selected-architecture.md" };
assert.deepEqual(
  requiredForStage({ stage: "architecture", reviewMode: "Product Spec + Interface + Tech Review", explorationCount: 3 }),
  [ARCH_PICK],
  "tech-review modes require the human architecture pick",
);
assert.deepEqual(
  requiredForStage({ stage: "architecture", reviewMode: "Auto", explorationCount: 3 }),
  [ARCH_AUTO],
  "Auto adopts the architecture pick by worker receipt",
);

/* ---- the card's configuration answers a question, the catalog says which ---- */
// Reported from card_r1u468bh: rigor and the design-direction count were both
// chosen when the card was created and then asked again. The catalog declares
// the configuration key that answers each row; the host reads that key, so no
// question id appears in the rule.
//
// Driven through the argument shape the two host call sites actually build
// (`card-seams.ts`, `question-contracts-gate.ts`): the gate set plus the mode
// label, which is what a real state.md yields. The legacy ladder string alone
// hid this: the set path used to drop every row declaring no `gate`, so the
// checklist came back `[]` on exactly the card this covers.
function setupChecklistFor(state) {
  const { explorationCount, reviewMode, reviewGates } = parseWorkflowConfig(state, { strict: true });
  return requiredForStage({
    stage: "setup",
    explorationCount: explorationCount ?? undefined,
    reviewMode: reviewGates ?? reviewMode ?? [],
    mode: reviewMode ?? undefined,
    config: declaredWorkflowConfig(state),
  });
}

const liveChecklist = setupChecklistFor("---\nquality: production\nexploration_count: 3\nreview_mode: Auto\n---\n");
for (const [id, key] of [
  ["quality-declaration", "quality"],
  ["exploration-declaration", "exploration_count"],
  ["review-mode-declaration", "review_mode"],
]) {
  const entry = liveChecklist.find((row) => row.id === id);
  assert.equal(entry?.kind, "skip", `${id} is not asked: the card configures ${key}`);
  assert.match(entry?.reason ?? "", new RegExp(`Answered by the card's configuration: ${key} = `), `${id} records the configuration that answered it`);
}
assert.deepEqual(
  [...new Set(liveChecklist.map((row) => typeof row.receipt))],
  ["string"],
  "every row carries a receipt string: advance-contracts abandons the check on a non-string one, which would leave the rest ungated",
);
assert.equal(
  checkAdvanceContracts({ stage: "setup", enteredAt: 1, contracts: liveChecklist, receipts: [], answered: false }),
  null,
  "a configured question never blocks the stage that would have asked it",
);
assert.match(
  validateAskContracts([{ contractId: "quality-declaration" }], liveChecklist).error ?? "",
  /Answered by the card's configuration: quality = production/,
  "and the ask door refuses it rather than interrupting a person",
);

// Only declared values count: an undeclared knob keeps its question.
assert.deepEqual(
  declaredWorkflowConfig("---\nintent: refactor\n---\n"),
  {},
  "a card that declared nothing answers nothing — a default is the host's guess",
);
const blankChecklist = setupChecklistFor("---\nquality: production\n---\n");
assert.deepEqual(
  blankChecklist.map((row) => [row.id, row.kind]),
  [
    ["quality-declaration", "skip"],
    ["exploration-declaration", "human-ask"],
    ["review-mode-declaration", "human-ask"],
  ],
  "a card that configured neither direction count nor review mode is still asked for both",
);
assert.match(
  checkAdvanceContracts({ stage: "setup", enteredAt: 1, contracts: blankChecklist, receipts: [], answered: false }) ?? "",
  /answer the required `exploration-declaration` question for `setup`/,
  "the stage refuses to advance while an unconfigured question is unanswered",
);
assert.equal(
  checkAdvanceContracts({ stage: "setup", enteredAt: 1, contracts: blankChecklist, receipts: [], answered: true }),
  null,
  "and an answer releases it",
);
assert.equal(
  validateAskContracts([{ contractId: "exploration-declaration" }], blankChecklist).ok,
  true,
  "the unconfigured question is still askable",
);

// The rule is the catalog field, not a list of ids: every row naming a
// configuration key is skipped once that key is declared, whatever its id —
// on the set path the host uses, not only on the legacy ladder.
const configurationRows = loadQuestionContracts().filter((row) => typeof row.answered_by_config === "string");
assert.ok(configurationRows.length > 0, "the catalog declares which configuration key answers a question");
for (const row of configurationRows) {
  const entry = requiredForStage({
    stage: row.stage,
    reviewMode: [],
    mode: row.modes[0],
    config: { [row.answered_by_config]: "declared" },
  }).find((candidate) => candidate.id === row.id);
  assert.equal(entry?.kind, "skip", `${row.id} is skipped once ${row.answered_by_config} is configured`);
  assert.match(entry?.reason ?? "", new RegExp(row.answered_by_config), `${row.id} names the key that answered it`);
}
// The legacy ladder keeps the same rows in its checklist.
assert.deepEqual(
  requiredForStage({ stage: "setup", reviewMode: "Auto", config: { quality: "production" } }).map((row) => row.kind),
  ["skip", "human-ask", "human-ask"],
  "the ladder path resolves the same rows",
);
assert.deepEqual(
  requiredForStage({ stage: "setup", reviewMode: "Auto" }).map((row) => row.kind),
  ["human-ask", "human-ask", "human-ask"],
  "a caller that passes no configuration keeps the whole checklist",
);

// The honest half: a question no configuration answers is still asked, and
// its stage still refuses to advance on silence.
const openChecklist = requiredForStage({
  stage: "shape",
  reviewMode: ["interface"],
  mode: "Product Spec + Interface Gates",
  config: { quality: "production" },
});
assert.deepEqual(openChecklist.map((row) => row.kind), ["human-ask"], "a question the card cannot answer is still asked");
assert.match(
  checkAdvanceContracts({ stage: "shape", enteredAt: 1, contracts: openChecklist, receipts: [], answered: false }) ?? "",
  /assumptions-confirmed/,
  "the stage still refuses to advance while that question is unanswered",
);
assert.equal(
  checkAdvanceContracts({ stage: "shape", enteredAt: 1, contracts: openChecklist, receipts: [], answered: true }),
  null,
  "an answer releases the same stage",
);

console.log("question contracts test ok: generated source, mode/breadth matrix, architecture picks, fail-open behavior, and configuration-answered questions");
