/** Deterministic grouping for the artifact inventory, alphabetical by group. */
export function groupArtifactsByStage(artifacts) {
  const groups = new Map();
  for (const artifact of Array.isArray(artifacts) ? artifacts : []) {
    const stage = artifact && typeof artifact.stage === "string" && artifact.stage ? artifact.stage : "other";
    if (!groups.has(stage)) groups.set(stage, []);
    groups.get(stage).push(artifact);
  }
  return [...groups.entries()].sort(([a], [b]) => String(a).localeCompare(String(b)))
    .map(([stage, items]) => ({ stage, items }));
}

function normalizedPath(value) {
  return typeof value === "string" ? value.replace(/^\.\//, "").replace(/\/+$/, "").trim() : "";
}

export function groupResearchArtifacts(rounds, outputs) {
  const outputByPath = new Map();
  for (const output of Array.isArray(outputs) ? outputs : []) {
    const path = normalizedPath(output?.path);
    if (path && !outputByPath.has(path)) outputByPath.set(path, output);
  }
  return (Array.isArray(rounds) ? rounds : [])
    .filter((round) => Array.isArray(round?.files) && round.files.length > 0)
    .map((round) => ({
      id: `round-${round.n}-${round.strategyId}`,
      title: `Round ${round.n} — ${round.label}`,
      items: round.files.map((file) => {
        const output = outputByPath.get(normalizedPath(file.path));
        return {
          ...file,
          kind: "document",
          display: typeof output?.output === "string" && output.output.trim() ? output.output.trim() : file.display,
          note: typeof output?.notes === "string" && output.notes.trim() ? output.notes.trim() : null,
        };
      }),
    }));
}
