/** Presentation for the live artifact quality seal; the host verdict is the only source. */
export function qualitySealPresentation(seal, path) {
  if (!seal) return { text: "quality…", icon: "?", tone: "border-zinc-500/40 bg-zinc-500/10 hover:bg-zinc-500/20" };
  const states = {
    verified: { text: "verified", icon: "✓", tone: "border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20" },
    "hypothesis-only": { text: "hypothesis", icon: "◐", tone: "border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20" },
    "needs-revision": { text: "needs work", icon: "!", tone: "border-orange-500/40 bg-orange-500/10 hover:bg-orange-500/20" },
    "load-failed": { text: "unavailable", icon: "!", tone: "border-red-500/40 bg-red-500/10 hover:bg-red-500/20" },
  };
  const state = states[seal.status] ?? { text: "unverified", icon: "?", tone: "border-zinc-500/40 bg-zinc-500/10 hover:bg-zinc-500/20" };
  return {
    ...state,
    title: seal.failures?.length ? `${seal.label ?? path}: ${seal.failures.join("; ")}` : (seal.label ?? path),
  };
}
