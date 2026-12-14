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
  "architecture-beta": "architecture-beta",
});

/**
 * Which diagram each explore technique ends its artifact with.
 *
 * The type is a property of what the technique decides: a construction
 * direction is an architecture (pieces and links); everything else is a flow,
 * because a decision, a plan, a scope split and a critique are all relations
 * between things. `draw` names that relation, so the picture earns its place:
 * a diagram that only re-lists the artifact's own headings is worse than the
 * table it copied, and `block-beta` was dropped for exactly that — options as
 * boxes carry no relation a bullet list does not already carry.
 */
const TECHNIQUE_DIAGRAM = Object.freeze({
  "shape-up": { type: "flowchart", draw: "appetite → the shape → what falls out of scope" },
  // The interface techniques draw nothing: their visual IS the ASCII wireframe
  // each option already carries (the stage contract requires one per option).
  // A flowchart over the same option names restates the headings and would sit
  // above the sketch a reviewer is supposed to look at.
  "architecture-alternatives": { type: "architecture-beta", draw: "each direction: its pieces and their links" },
  "architecture-contrast": { type: "architecture-beta", draw: "each direction: the boundary and what crosses" },
  "plan-critique": { type: "flowchart", draw: "step → the risk that hits it → the fallout" },
  "tech-planning": { type: "flowchart", draw: "slice order: what must land before what" },
  "scope-mapping": { type: "flowchart", draw: "slice → what depends on it" },
  "codebase-critique": { type: "flowchart", draw: "module → the module it couples to" },
  "ux-critique": { type: "flowchart", draw: "screen → the screen a person reaches next" },
  "testing-ai-code": { type: "flowchart", draw: "layer → the failure only that layer catches" },
  "execution-critique": { type: "flowchart", draw: "the path run → where it failed" },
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
