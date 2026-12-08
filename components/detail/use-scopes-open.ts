import { useState } from "react";
import type { ScopeListScope } from "./scope-types";
import type { ScopeWorkSource } from "./scope-work";

/** The scope owning a run the reader named, when that run's row lives in one. */
function scopeForRun(byScope: ScopeWorkSource["byScope"], runId: string | null): string | null {
  if (runId === null) return null;
  for (const [id, row] of byScope) {
    if (row.runs.some((run) => run.id === runId)) return id;
  }
  return null;
}

/**
 * Which scope rows are open.
 *
 * Two seeds, and both were bugs once:
 *
 * - the scopes being worked right now, so a live card shows where it is;
 * - the scope a run deep link names. A run's row now lives inside its scope, and
 *   `useRunFocus` scrolls once, synchronously, when the run list arrives — so an
 *   effect is too late (the row is still `display:none`) and a mount-time seed is
 *   too early (the runs are still empty). It lands during render, in the same
 *   commit as the rows, and into state rather than a derived `|| forced`, so the
 *   reader can close the scope afterwards instead of the toggle being undone on
 *   the next render.
 */
export function useScopesOpen(scopes: ScopeListScope[], work: ScopeWorkSource) {
  const [openIds, setOpenIds] = useState<Set<string>>(
    () => new Set(scopes.filter((scope) => scope.status === "in-progress").map((scope) => scope.id)),
  );
  const named = [
    scopeForRun(work.byScope, work.runFeed.focusRunId),
    scopeForRun(work.byScope, work.runFeed.blockingRunId),
  ].filter((id): id is string => id !== null);
  const namedKey = named.join(",");
  const [seeded, setSeeded] = useState("");
  if (namedKey !== seeded) {
    setSeeded(namedKey);
    if (named.length > 0) setOpenIds((prev) => new Set([...prev, ...named]));
  }
  const toggle = (id: string, next: boolean) => {
    setOpenIds((prev) => {
      const updated = new Set(prev);
      if (next) updated.add(id);
      else updated.delete(id);
      return updated;
    });
  };
  return [openIds, toggle] as const;
}
