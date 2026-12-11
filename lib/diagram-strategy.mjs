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
