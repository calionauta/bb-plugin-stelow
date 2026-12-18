/**
 * Deliverable vs evidence roles for card artifacts (pure, no I/O).
 *
 * Research and explore cards produce deliverables; every recognized artifact
 * is one. The partition API stays because the inventory renders counts.
 */

/** Every recognized artifact is a deliverable. */
export function artifactRole(artifact) {
  if (!artifact || typeof artifact !== "object") return "deliverable";
  return "deliverable";
}

/** Partition an artifact list into { deliverables, evidence } (stable order). */
export function splitArtifactsByRole(artifacts) {
  return { deliverables: Array.isArray(artifacts) ? [...artifacts] : [], evidence: [] };
}

/** The counts a card section may claim, derived from the same partition. */
export function artifactRoleCounts(artifacts) {
  const { deliverables, evidence } = splitArtifactsByRole(artifacts);
  return { deliverables: deliverables.length, evidence: evidence.length };
}
