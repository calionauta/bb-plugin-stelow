/**
 * The explore artifact's diagram is automatic: the technique picks the type,
 * the prompt hands the worker a `<diagram>` value, and the card renders the
 * fence through the bundled pele.
 *
 * A type the renderer refuses is the failure mode this file exists for — the
 * artifact then claims a picture that draws nothing, and nothing else in the
 * suite would notice, because the prompt is still well-formed.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { DIAGRAM_TYPES, diagramValueLine, techniqueDiagram } from "../lib/diagram-strategy.mjs";
import { TECHNIQUE_CATALOG } from "../lib/technique-catalog.mjs";
import { createTrackPrompts } from "../server/runtime/track-prompts.ts";

const SAMPLE = {
  flowchart: "flowchart LR\n  plano[Plano] --> risco[Risco]\n  risco --> plano",
  "block-beta": "block-beta\n  columns 3\n  a[\"Opcao A\"] b[\"Opcao B\"] c[\"Escolhida\"]",
  "architecture-beta": "architecture-beta\n  service api[API]\n  service db[Banco]\n  api:R -- L:db",
};

const PROTOCOLS = {
  userInputContract: "USER-CONTRACT-FIXTURE",
  cardOwnerRules: "OWNER-RULES",
  doneProtocolTrack: "DONE-PROTOCOL",
  reviewProtocol: "REVIEW-PROTOCOL",
  draftProtocol: "DRAFT-PROTOCOL",
};

test("every declared diagram type renders in the bundled pele", async () => {
  const { render } = await import("pele");
  // Iterated over the DECLARED types, not the samples: a type added to the
  // table without proof renders nothing here, which is the whole point.
  for (const type of Object.keys(DIAGRAM_TYPES)) {
    assert.ok(SAMPLE[type], `${type} has a sample in this file`);
    const result = render(SAMPLE[type]);
    assert.ok(result?.svg, `${type} draws an SVG`);
  }
});

test("every explore technique names a declared diagram type, or none at all", () => {
  for (const entry of TECHNIQUE_CATALOG) {
    const plan = techniqueDiagram(entry.id);
    if (!plan) continue;
    assert.ok(DIAGRAM_TYPES[plan.type], `${entry.id} asks for ${plan.type}, which is declared`);
    assert.ok(plan.draw.length > 20, `${entry.id} names a subject, not just a shape`);
    assert.ok(SAMPLE[plan.type], `${entry.id} asks for a type with a sample in this file`);
  }
});

test("an unknown technique gets no diagram instead of a guess", () => {
  assert.equal(techniqueDiagram("not-a-technique"), null);
  assert.equal(diagramValueLine("not-a-technique"), "none");
});

test("the explore prompt hands the worker its technique's type as a value", () => {
  const { exploreWorkerPrompt } = createTrackPrompts(PROTOCOLS);
  const base = {
    displayName: "Contraste",
    prompt: "Comparar duas opcoes de interface",
    stateDirText: "/cards/card_1/state",
    workspaceRoot: "/work",
    flavor: "initial",
    previousThreadId: null,
  };
  const contrast = exploreWorkerPrompt({
    ...base,
    stage: { id: "interface-contrast", label: "Interaction contrast", skill: "stelow-workflow-interface-contrast" },
  });
  assert.match(contrast, /- <diagram>: `block-beta` — the options as blocks, reaction and pick/);
  assert.ok(contrast.includes("one ```mermaid fence of that type"), "the step names the fence it wants");

  const unplanned = exploreWorkerPrompt({
    ...base,
    stage: { id: "shape-up-unknown", label: "Outra", skill: "stelow-workflow-shape-up" },
  });
  assert.match(unplanned, /- <diagram>: none\n/);
});
