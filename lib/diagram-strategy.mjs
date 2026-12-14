/**
 * The pele pin, its links, and the playground helper the About panel, the
 * renderer card and the artifact viewer share.
 *
 * One place owns these constants so a pin bump cannot leave one surface
 * behind — the About panel and the viewer both read them rather than restating
 * them. The diagram itself is drawn from facts: a worker writes a
 * `stelow-diagram` data block, never pele syntax (see `diagram-block`), so
 * there is no per-technique type table here to drift from the renderer.
 */

export const PELE_PIN = "1.8.0";

export const PELE_REPO = "https://github.com/obsidianmd/pele";

export const PELE_HOMEPAGE = "https://pele.run";

export const PELE_PLAYGROUND = "https://pele.run/playground";

export const PELE_INSTALL = "npm install pele@1.8.0";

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
