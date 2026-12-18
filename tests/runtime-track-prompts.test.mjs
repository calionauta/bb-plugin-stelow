import assert from "node:assert/strict";
import test from "node:test";
import { RESEARCH_STRATEGIES } from "../lib/research-strategies.mjs";
import { TECHNIQUE_CATALOG } from "../lib/technique-catalog.mjs";
import { createTrackPrompts } from "../server/runtime/track-prompts.ts";
import { createTrackCapabilities } from "../server/runtime/track-capabilities.ts";

const PROTOCOLS = {
  // S7: the field must be a DISTINCT value, or the renderer reading the import
  // instead of the parameter is invisible to every assertion in this file.
  userInputContract: "USER-CONTRACT-FIXTURE",
  cardOwnerRules: "OWNER-RULES",
  doneProtocolTrack: "DONE-PROTOCOL",
  reviewProtocol: "REVIEW-PROTOCOL",
  draftProtocol: "DRAFT-PROTOCOL",
};

const RESEARCH_BASE = {
  displayName: "Pricing landscape",
  prompt: "How do teams price AI agents?",
  strategyLabel: "Pricing",
  strategyId: "pricing",
  strategySkill: "stelow-product-pricing",
  stateDirText: "/repo/.stelow/2026-09-25/abc",
  workspaceRoot: "/repo",
  instructions: "Be terse.",
  flavor: "initial",
  previousThreadId: "thr_abc",
  roundNo: 1,
  roundStamp: "20260925-1015",
  roundFile: ".stelow/x/rounds/pricing-r1.md",
};

const EXPLORE_BASE = {
  displayName: "Shape up pricing",
  prompt: "Shape up a pricing change.",
  stage: { id: "shape-up", label: "Shape Up", skill: "stelow-workflow-shape-up" },
  stateDirText: "/repo/.stelow/2026-09-25/abc",
  workspaceRoot: "/repo",
  instructions: "",
  flavor: "initial",
  previousThreadId: null,
};

test("the research prompt writes the canonical index shape and the round file", () => {
  const { researchWorkerPrompt } = createTrackPrompts(PROTOCOLS);
  const prompt = researchWorkerPrompt(RESEARCH_BASE);
  assert.match(prompt, /# Research index\n/);
  assert.match(prompt, /## Outputs\n\s*\| Strategy \| Round \| Output \| Artifact \| Notes \|/);
  assert.match(prompt, /## Opportunities\n\s*### <strategy> — <today's YYYY-MM-DD date>/);
  // Every per-card value lives in ONE values block after the shared steps, and
  // the steps refer to it by placeholder. Asserting the placeholder alone would
  // pass on a prompt that never defines it, so both halves are asserted, plus the
  // order that makes the cache work (values after the last step).
  assert.ok(
    prompt.indexOf("- <card>: Pricing landscape") > prompt.indexOf("Step 4 — register the index"),
    "the card name travels in the per-card values block, after the shared steps",
  );
  for (const expected of [
    "- <strategy> / <strategy-skill> / <strategy-id>: Pricing / stelow-product-pricing / pricing",
    "- <round-no> / <round-stamp> / <round-file>: 1 / 20260925-1015 / .stelow/x/rounds/pricing-r1.md",
    "- <workspaceRoot>: /repo",
    "- <state-dir>: /repo/.stelow/2026-09-25/abc",
  ]) {
    assert.ok(prompt.includes(expected), `the values block defines ${expected}`);
  }
  assert.match(
    prompt,
    /<workspaceRoot>\/<round-file>/,
    "the round target is stated as the placeholder pair the values block resolves",
  );
  assert.match(
    prompt,
    /<strategy-id>-<substep-slug>-r<round-no>-<round-stamp>\.md/,
    "the substep filename is built from the placeholders, so two strategies cannot collapse to one name",
  );
  assert.doesNotMatch(prompt, /undefined-<substep-slug>/, "an undefined input never reaches a worker path");
  assert.ok(prompt.includes("OWNER-RULES"), "the card-owner clause comes from the host const");
  assert.ok(prompt.includes("DONE-PROTOCOL"));
  assert.ok(prompt.includes("REVIEW-PROTOCOL"), "paid review stays opt-in prose, not an action");
  assert.ok(prompt.includes("DRAFT-PROTOCOL"));
  assert.ok(!prompt.includes("Run `bb stelow done`"), "the done prose lives in the const only");
});

test("each research flavor states what changed about this run", () => {
  const { researchWorkerPrompt } = createTrackPrompts(PROTOCOLS);
  assert.match(researchWorkerPrompt({ ...RESEARCH_BASE, flavor: "initial" }), /fresh research task/);
  assert.match(researchWorkerPrompt({ ...RESEARCH_BASE, flavor: "append" }), /APPEND a new ### section/);
  assert.match(researchWorkerPrompt({ ...RESEARCH_BASE, flavor: "restart" }), /CONTINUE the research/);
});

test("a previous worker thread is offered as context only when there is one", () => {
  const { researchWorkerPrompt, exploreWorkerPrompt } = createTrackPrompts(PROTOCOLS);
  const withThread = researchWorkerPrompt(RESEARCH_BASE);
  assert.match(withThread, /Previous worker thread: thr_abc \(archived\)/);
  assert.match(withThread, /bb thread output thr_abc/);
  const without = researchWorkerPrompt({ ...RESEARCH_BASE, previousThreadId: null });
  assert.ok(!without.includes("Previous worker thread"), "a first run invents no archive to read");
  assert.ok(!exploreWorkerPrompt(EXPLORE_BASE).includes("Previous worker thread"));
});

test("the explore prompt pins one artifact file and forbids the retired stage machine", () => {
  const { exploreWorkerPrompt } = createTrackPrompts(PROTOCOLS);
  const prompt = exploreWorkerPrompt(EXPLORE_BASE);
  assert.match(prompt, /<state-dir>\/<artifact>/);
  assert.match(prompt, /stage: explore/);
  assert.match(prompt, /one technique, one artifact, no pipeline or stage machine/);
  assert.match(prompt, /a would-be gate resolves via ask/, "the no-gates rule survives its trim");
  assert.match(
    prompt,
    /ignore any Build-era stage names, prior recipe files, receipts, or gate routing/,
    "upstream workflow wording cannot reintroduce a stage machine in Explore",
  );
  assert.match(prompt, /no pipeline or stage machine/);
  assert.match(prompt, /label: <stage>/);
  assert.match(
    prompt,
    /- <stage> \/ <stage-skill>: Shape Up \/ stelow-workflow-shape-up/,
    "the stage the step refers to is defined in the values block",
  );
  assert.match(
    prompt,
    /- <artifact>: explore-shape-up\.md/,
    "the deliverable filename is resolved by the catalog and defined in the values block",
  );
  assert.ok(!prompt.includes("Run `bb stelow done`"), "the done prose lives in the const only");
});

test("Explore contrast asks for genuinely different angles and a human reaction", () => {
  const { exploreWorkerPrompt } = createTrackPrompts(PROTOCOLS);
  const contrast = exploreWorkerPrompt({
    ...EXPLORE_BASE,
    stage: { id: "interface-contrast", label: "Interaction contrast", skill: "stelow-workflow-interface-contrast" },
  });
  assert.match(contrast, /Method guide: <method-guide>/);
  assert.match(contrast, /generate 2 to 4 contrasting directions yourself/);
  assert.match(contrast, /strongest argument against it/);
  assert.match(contrast, /ask for the decision-maker's reaction before recommending or recording a pick/);
  assert.match(contrast, /never auto-pick/);
  const alternatives = exploreWorkerPrompt({
    ...EXPLORE_BASE,
    stage: { id: "interface-alternatives", label: "Interaction alternatives", skill: "stelow-workflow-interface-alternatives" },
  });
  assert.match(alternatives, /This is divergence, not a decision/);
  assert.match(alternatives, /no ranking, recommendation between proposals, or pick/);
  assert.ok(!alternatives.includes("generate 2 to 4 contrasting directions yourself"), "divergence keeps no convergence rule");
  const shape = exploreWorkerPrompt(EXPLORE_BASE);
  assert.ok(!shape.includes("generate 2 to 4 contrasting directions yourself"), "guidance stays with the technique it serves");
  assert.match(shape, /Apply the stage skill's method directly/);
});

test("the explore prompt asks for a data block, never diagram syntax", () => {
  const { exploreWorkerPrompt } = createTrackPrompts(PROTOCOLS);
  const prompt = exploreWorkerPrompt(EXPLORE_BASE);
  assert.ok(prompt.includes("```stelow-diagram fence of JSON"), "the step names the data block it wants");
  assert.ok(!prompt.includes("```mermaid"), "the worker is no longer asked to author Mermaid");
  assert.ok(!prompt.includes("- <diagram>:"), "no per-technique diagram value survives in the values block");
  assert.match(prompt, /every linked node needs a link/, "the refusal a worker hits first is stated in the prompt");
});

test("the explore prompt preserves its standalone restart and artifact contract", () => {
  const { exploreWorkerPrompt } = createTrackPrompts(PROTOCOLS);
  const restarted = exploreWorkerPrompt({ ...EXPLORE_BASE, flavor: "restart" });
  assert.match(restarted, /CONTINUE — do not start over unless it is empty/);
  const withThread = exploreWorkerPrompt({ ...EXPLORE_BASE, previousThreadId: "thr_explore" });
  assert.match(withThread, /If the artifact is thin/);
  assert.match(withThread, /bb thread output thr_explore/);
  for (const clause of ["OWNER-RULES", "DONE-PROTOCOL", "REVIEW-PROTOCOL", "DRAFT-PROTOCOL"]) {
    assert.ok(withThread.includes(clause), `explore receives ${clause} from the host protocol`);
  }
});

test("preset instructions are prefixed only when the preset supplies them", () => {
  const { exploreWorkerPrompt } = createTrackPrompts(PROTOCOLS);
  const withInstructions = exploreWorkerPrompt({ ...EXPLORE_BASE, instructions: "Be terse." });
  assert.match(withInstructions, /Preset instructions:\nBe terse\./);
  assert.ok(
    !exploreWorkerPrompt(EXPLORE_BASE).includes("Preset instructions"),
    "an empty instruction block is not rendered as a header",
  );
});

test("the capability index exposes the synced strategy and technique catalogs", () => {
  const caps = createTrackCapabilities();
  assert.deepEqual(caps.researchIds(), RESEARCH_STRATEGIES.map((entry) => entry.id));
  assert.deepEqual(caps.exploreIds(), TECHNIQUE_CATALOG.map((entry) => entry.id));
  assert.equal(caps.researchStrategy("pricing").id, "pricing");
  assert.equal(caps.exploreStage("shape-up").id, "shape-up");
  assert.equal(caps.researchStrategySkill("pricing"), "stelow-product-pricing");
  assert.deepEqual(caps.exploreTechnique("shape-up"), {
    skill: "stelow-workflow-shape-up",
    artifactFile: "explore-shape-up.md",
  });
});

test("an unknown track id is refused, never invented", () => {
  const caps = createTrackCapabilities();
  assert.equal(caps.researchStrategy("no-such-strategy"), null);
  assert.equal(caps.exploreStage("no-such-technique"), null);
  assert.equal(caps.researchStrategySkill("no-such-strategy"), null);
  assert.equal(caps.exploreTechnique("no-such-technique"), null);
});

test("capability lookups read the live catalog, not a startup snapshot", () => {
  const caps = createTrackCapabilities();
  const injected = { id: "injected-strategy", label: "Injected", skill: "skill-x" };
  RESEARCH_STRATEGIES.push(injected);
  try {
    assert.ok(caps.researchIds().includes("injected-strategy"), "a merged strategy is visible immediately");
    assert.equal(caps.researchStrategySkill("injected-strategy"), "skill-x");
  } finally {
    RESEARCH_STRATEGIES.pop();
  }
  assert.equal(caps.researchStrategy("injected-strategy"), null, "the injected entry is gone again");

  const injectedTechnique = { id: "injected-stage", label: "Injected Stage", skill: "skill-y" };
  TECHNIQUE_CATALOG.push(injectedTechnique);
  try {
    assert.ok(caps.exploreIds().includes("injected-stage"));
    assert.equal(caps.exploreStage("injected-stage").label, "Injected Stage");
    assert.deepEqual(caps.exploreTechnique("injected-stage"), {
      skill: "skill-y",
      artifactFile: "explore-injected-stage.md",
    });
  } finally {
    TECHNIQUE_CATALOG.pop();
  }
  assert.equal(caps.exploreStage("injected-stage"), null, "the injected technique is gone again");
});

test("track prompts render userInputContract from the protocols, not from the import", () => {
  // The field was declared on TrackPromptProtocols, filled by runtime-core, and
  // read by nobody: research/explore interpolated the imported const directly.
  // The fixture used to pass that same const, so the two were byte-identical and
  // no test could tell a parameter from an import.
  const sentinel = "USER-CONTRACT-FIXTURE";
  const { researchWorkerPrompt, exploreWorkerPrompt } = createTrackPrompts(PROTOCOLS);
  assert.ok(
    researchWorkerPrompt(RESEARCH_BASE).includes(sentinel),
    "research renders the field it was given",
  );
  assert.ok(
    exploreWorkerPrompt(EXPLORE_BASE).includes(sentinel),
    "explore renders the field it was given",
  );
});

// The last planned round owns the cross-strategy Summary. The clause lives in
// the card-values block (after the shared prefix) and appears only for the final
// round — a single-strategy card's prompt must not carry it.
test("the last planned round is told to rewrite the cross-strategy Summary", () => {
  const { researchWorkerPrompt } = createTrackPrompts(PROTOCOLS);
  const finalPrompt = researchWorkerPrompt({ ...RESEARCH_BASE, flavor: "append", finalRound: true });
  assert.match(finalPrompt, /final round/, "the worker is told this is the last planned round");
  assert.match(finalPrompt, /REWRITE ## Summary/, "it owns the Summary, not only its ### section");
  assert.match(finalPrompt, /every ### section/i, "the synthesis covers every strategy section");
  assert.match(finalPrompt, /Touch NO other section/, "append-only sections stay append-only");
});

test("an earlier round is never told to rewrite the Summary", () => {
  const { researchWorkerPrompt } = createTrackPrompts(PROTOCOLS);
  const earlier = researchWorkerPrompt({ ...RESEARCH_BASE, flavor: "append", finalRound: false });
  assert.doesNotMatch(earlier, /final round/, "round 1 must not rewrite the Summary");
  assert.doesNotMatch(earlier, /REWRITE ## Summary/);
});

test("the final-round clause sits after the shared, cacheable prefix", () => {
  const { researchWorkerPrompt } = createTrackPrompts(PROTOCOLS);
  const prompt = researchWorkerPrompt({ ...RESEARCH_BASE, flavor: "append", finalRound: true });
  assert.ok(
    prompt.indexOf("final round") > prompt.indexOf("- this run:"),
    "the per-card clause lands in the card-values block, so the memoised prefix is unchanged",
  );
});
