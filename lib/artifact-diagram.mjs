/**
 * Which diagram, if any, the viewer derives for one artifact file.
 *
 * One function owns the whole decision so the viewer stays a switch: the file
 * extension decides the KIND (`artifact-render`), and the derivation produces
 * the Mermaid source and the prose it was drawn from.
 *
 * Three origins, each with its own honesty rule:
 *
 * - `file` (`.mmd`): the source IS the file. No derivation, no staleness.
 * - `block` (Markdown with a ```stelow-diagram JSON block): drawn by
 *   `planDiagram` from the facts in the block, never authored syntax. The
 *   prose comes back without the block; a refusal comes back as a reason
 *   beside the stripped prose instead of a broken picture.
 * - `fence` (Markdown with a ```mermaid block, legacy): the authored block,
 *   rendered only if the renderer accepts it. The prose stays beside it.
 *
 * A refused block is not an error state: the reader gets the document without
 * the block plus the one line naming what to fix.
 */
import { artifactRenderKind } from "./artifact-render.mjs";
import { extractFencedMermaid } from "./fenced-mermaid.mjs";
import { planDiagram } from "./diagram-flowchart.mjs";

export function derivedDiagram(path, content, options) {
  if (options && options.truncated) return null;
  if (typeof content !== "string" || !content) return null;
  const kind = artifactRenderKind(path);
  if (kind === "mermaid") {
    return {
      mermaid: content,
      caption: "Derived diagram source — the JSON or Markdown beside it is the source of truth.",
      prose: null,
      refusal: null,
    };
  }
  if (kind === "markdown") {
    const plan = planDiagram(content);
    if (plan && plan.ok) {
      return {
        mermaid: plan.mermaid,
        caption: "Drawn by the panel from the data block in this file — the block is the source of truth.",
        prose: plan.prose,
        refusal: null,
      };
    }
    if (plan) return { mermaid: null, caption: "", prose: plan.prose, refusal: plan.reason };
    const fenced = extractFencedMermaid(content);
    if (!fenced) return null;
    return {
      mermaid: fenced,
      caption: "Authored diagram — it renders only when the renderer accepts it.",
      prose: null,
      refusal: null,
    };
  }
  return null;
}
