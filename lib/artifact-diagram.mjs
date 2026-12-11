/**
 * Which diagram, if any, the viewer derives for one artifact file.
 *
 * One function owns the whole decision so the viewer stays a switch: the file
 * extension decides the KIND (`artifact-render`), the mapping decides whether
 * the kind carries a diagram (`diagram-strategy`), and the derivation below
 * produces the Mermaid source — deterministically from JSON, or from an
 * authored fence in Markdown gated by the renderer at view time.
 *
 * Two origins, each with its own honesty rule:
 *
 * - `file` (`.mmd`): the source IS the file. No derivation, no staleness.
 * - `fence` (Markdown with a ```mermaid block): the authored block, rendered
 *   only if the renderer accepts it. The prose stays beside it either way.
 *
 * Both are universal: any card on any track may ship either, and neither needs
 * an artifact table to be legible. JSON artifacts derive nothing — a build-only
 * serializer used to sit here, and it went with the track.
 */
import { artifactRenderKind } from "./artifact-render.mjs";
import { extractFencedMermaid } from "./fenced-mermaid.mjs";

export function derivedDiagram(path, content, options) {
  if (options && options.truncated) return null;
  if (typeof content !== "string" || !content) return null;
  const kind = artifactRenderKind(path);
  if (kind === "mermaid") {
    return {
      mermaid: content,
      caption: "Derived diagram source — the JSON or Markdown beside it is the source of truth.",
    };
  }
  // A Markdown artifact carrying an authored ```mermaid fence is diagrammable
  // on ANY track: the fence is its own evidence and needs no artifact table.
  if (kind === "markdown") {
    const fenced = extractFencedMermaid(content);
    if (!fenced) return null;
    return {
      mermaid: fenced,
      caption: "Authored diagram — it renders only when the renderer accepts it.",
    };
  }
  return null;
}
