/**
 * Which pele diagram type represents each stelow artifact.
 *
 * The rule behind the surviving row: an LLM never writes pele syntax directly.
 * For `.mmd` the source IS Mermaid, so there is nothing to derive — the file is
 * handed to pele as-is.
 *
 * This module is the single place the About panel and the artifact viewer
 * agree on: the pin, the links, and the per-artifact recommendation. Both
 * read these constants rather than restating them, so a pin bump cannot leave
 * one surface behind.
 */

export const PELE_PIN = "1.8.0";

export const PELE_REPO = "https://github.com/obsidianmd/pele";

export const PELE_HOMEPAGE = "https://pele.run";

export const PELE_PLAYGROUND = "https://pele.run/playground";

export const PELE_INSTALL = "npm install pele@1.8.0";

/**
 * The recommendation for one artifact path: which pele keywords to derive,
 * what the source of truth is, and whether the diagram is derived (never
 * hand-written).
 */
export function diagramForArtifact(path) {
  if (typeof path !== "string") return null;
  const clean = path.trim();
  if (!clean) return null;
  const base = clean.split("/").pop().toLowerCase();

  // A `.mmd` is the universal case: any card, on any track, may ship Mermaid
  // source as an artifact, and it needs no schema to be valid.
  if (base.endsWith(".mmd")) {
    return { kinds: ["flowchart"], source: "mermaid", derived: true };
  }
  return null;
}

/**
 * The diagram types the bundled renderer provably accepts.
 *
 * Measured against pele 1.8.0 — `tests/explore-diagram-types.test.mjs` renders
 * one sample of each, because a type the renderer rejects draws nothing while
 * the artifact still claims a picture. `usecase-beta` and `swimlane-beta` were
 * tried and refused, so they are not promised.
 */
export const DIAGRAM_TYPES = Object.freeze({
  flowchart: "flowchart",
  "block-beta": "block-beta",
  "architecture-beta": "architecture-beta",
});

/**
 * Which diagram each explore technique ends its artifact with.
 *
 * The technique picks the type because the type is a property of what the
 * technique decides — options side by side are blocks, a construction
 * direction is an architecture, a plan or a scope split is a flow. `draw` is
 * the one sentence the worker gets, so the picture has a subject and not just
 * a shape.
 */
const TECHNIQUE_DIAGRAM = Object.freeze({
  "shape-up": { type: "flowchart", draw: "problem → chosen shape → in and out of appetite" },
  "interface-alternatives": { type: "block-beta", draw: "each direction as a block with its trade-off" },
  "interface-contrast": {
    type: "block-beta",
    draw: "the options as blocks, reaction and pick",
  },
  "architecture-alternatives": { type: "architecture-beta", draw: "each direction: its pieces and their links" },
  "architecture-contrast": { type: "architecture-beta", draw: "each direction: pieces, the invariant it bends" },
  "plan-critique": { type: "flowchart", draw: "the plan's steps and the risks that hit them" },
  "tech-planning": { type: "flowchart", draw: "the path: which slice must land before which" },
  "scope-mapping": { type: "flowchart", draw: "the slices and the dependencies between them" },
  "codebase-critique": { type: "flowchart", draw: "the modules named and the couplings between them" },
  "ux-critique": { type: "flowchart", draw: "the screens in the order a person meets them" },
  "testing-ai-code": { type: "flowchart", draw: "the test layers and what only each one catches" },
  "execution-critique": { type: "flowchart", draw: "the path followed, the failures found on it" },
});

/** The diagram one technique's artifact ends with, or null when it has none. */
export function techniqueDiagram(stageId) {
  if (typeof stageId !== "string") return null;
  const plan = TECHNIQUE_DIAGRAM[stageId.trim()];
  return plan ? { ...plan } : null;
}

/**
 * The `<diagram>` value line for a technique, or the "none" line for one without
 * a plan.
 *
 * It is a VALUE, defined once in the card values block: the prompt steps name
 * `<diagram>` and stay identical across cards, so the cacheable prefix does not
 * end at a per-technique sentence.
 */
export function diagramValueLine(stageId) {
  const plan = techniqueDiagram(stageId);
  if (!plan) return "none";
  return `\`${plan.type}\` — ${plan.draw}`;
}

/** Whether the path has a diagram recommendation at all. */
export function isDiagrammable(path) {
  return diagramForArtifact(path) !== null;
}

const PLAYGROUND_SOURCE_LIMIT = 4000;

/**
 * A pele playground link for a diagram source. Large sources fall back to the
 * bare playground: a truncated `#source=` fragment would render a broken
 * diagram presented as evidence, which is worse than no preload at all.
 */
export function pelePlaygroundUrl(source) {
  if (typeof source !== "string" || !source.trim()) return PELE_PLAYGROUND;
  if (source.length > PLAYGROUND_SOURCE_LIMIT) return PELE_PLAYGROUND;
  return `${PELE_PLAYGROUND}#source=${encodeURIComponent(source)}`;
}
