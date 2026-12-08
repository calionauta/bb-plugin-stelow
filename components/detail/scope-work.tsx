import { fileLinkTarget, type HostFileTarget, type WorkspaceFileTarget } from "../artifacts/artifact-inventory";
import { TEXT_META, TEXT_SECTION } from "../../lib/design-tokens";
import { ScopeGaps, type GapSummary } from "./progress/build-gaps";
import { ExecutionRunsSection, type ExecutionRunsSectionProps } from "./execution-runs-section";
import type { ScopeUnclaimedTask, ScopeListScope } from "./scope-types";
import { isDoneStatus } from "../../lib/trackables.mjs";
import { Button } from "../ui/button";
import type { BuildDetail } from "./build-detail-view";

/**
 * A scope's work, inside the scope.
 *
 * The runs that executed a scope and the files those runs produced used to be
 * two sections of their own, several screens below the scopes they described: a
 * reader asking "what happened in this scope" had to open the scope, scroll to
 * the run list, find the run, then scroll to the artifact list and find the file.
 * Both are read here instead, under the scope row that owns them, closed until
 * the scope is opened.
 *
 * The claim is "while this scope was open" and nothing stronger: the card records
 * no scope on a run, so "the run that executed it" would be an invention. Which
 * run and which file were placed in which scope is decided once, in
 * `lib/stage-summary.mjs`; this module renders what that rule returned and never
 * guesses a second time.
 */

/**
 * Why a scope has no tracked tasks, in the two registers its row needs: a short
 * label on the summary line, so a scope never reads as an empty scope, and the
 * sentence its opened body shows, which carries the remedy.
 *
 * The three cases read identically before and only one of them is actionable: a
 * rework scope carries no task list by design, a scope that closed on its record
 * was never task-tracked, and one with neither is work the map declares and the
 * tracker never seeded. Unclaimed rows are named on the row itself ("N
 * unclaimed"), so they get no second label.
 */
export function noTasksCopy(
  scope: ScopeListScope,
  unclaimedCount: number,
): { label: string | null; detail: string } {
  if (unclaimedCount > 0) {
    return {
      label: null,
      detail: `${unclaimedCount} row(s) the technical spec declares for this scope, none claimed by a worker — `
        + "a plan is a projection, so nothing here is work yet. Seed them "
        + "(`bb stelow scope seed-tasks`) and mark each done or skipped, or drop them from the plan.",
    };
  }
  if (scope.source === "audit-gap") {
    return {
      label: "rework only — no tasks of its own",
      detail: "Rework scope: it was opened for an escalated gap and carries no task list of its own.",
    };
  }
  if (isDoneStatus(scope.status)) {
    return {
      label: "closed on its record",
      detail: "The tracker recorded no task status for this scope — it closed on its record, not on a task list.",
    };
  }
  return { label: "no tasks seeded", detail: "No tasks tracked for this scope." };
}

export type ScopeWorkRow = {
  /** Null when the scope's own records cannot bound a window — see
   * lib/stage-summary.mjs; the row says so rather than showing an empty list. */
  window: { id: string; start: number; end: number } | null;
  runs: ExecutionRunsSectionProps["runs"];
  artifacts: BuildDetail["artifacts"];
};

export type ScopeWorkSource = {
  /** Scope id to the runs and files that scope owns, from `scopeSpine`. */
  byScope: Map<string, ScopeWorkRow>;
  /** Every gap row on the card; a scope selects the one it amends. */
  gapItems: GapSummary["items"] | null;
  /** The run list's own props, minus the runs: a scope supplies its subset. */
  runFeed: Omit<ExecutionRunsSectionProps, "runs">;
  /** Whether the card has any run or file at all: with none, a scope with no
   * window has nothing to explain and stays quiet. */
  cardWork: boolean;
  workspaceKind: string;
  fileEnvironmentId: string | null;
  onView: (file: { display: string; path: string; target: WorkspaceFileTarget | HostFileTarget | null }) => void;
};

type ScopeIdentity = { id: string; gap?: string | null };

/** The spec rows a scope declares and nobody claimed, named so a refusal can point at them. */
export function UnclaimedTasks({ tasks }: { tasks: ScopeUnclaimedTask[] }) {
  return (
    <div className="space-y-1.5">
      <h5 className={TEXT_SECTION}>Unclaimed ({tasks.length})</h5>
      <ul className="space-y-1.5">
        {tasks.map((task) => (
          <li key={task.id} className="text-sm">
            <span className="font-mono">{task.id}</span> {task.name}
            {task.note ? <div className={TEXT_META}>{task.note}</div> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A row of this list is the card's file control: the shared button, `min-h-11`,
 * left-aligned, so it matches the artifact inventory's own rows.
 * `fileLinkTarget` is that inventory's rule, so a path resolves the same way
 * whichever list the reader opened it from. */
const SCOPE_FILE_ROW = "min-h-11 w-full justify-start px-1 text-left text-xs font-normal";

function ScopeArtifacts({ files, work }: { files: BuildDetail["artifacts"]; work: ScopeWorkSource }) {
  if (files.length === 0) return null;
  return (
    <div className="space-y-1.5">
      <h5 className={TEXT_SECTION}>Written while it was open ({files.length})</h5>
      <ul className="space-y-1">
        {files.map((file) => (
          <li key={file.path}>
            <Button
              type="button"
              variant="ghost"
              onClick={() => work.onView({
                display: file.display,
                path: file.absolutePath,
                target: fileLinkTarget(
                  work.workspaceKind === "exploratory",
                  work.fileEnvironmentId,
                  file.path,
                  file.hostId,
                  file.absolutePath,
                ),
              })}
              className={SCOPE_FILE_ROW}
              title={`Open ${file.display} (${file.path})`}
            >
              <span aria-hidden>📄</span>
              <span className="min-w-0 flex-1 truncate text-foreground">{file.display}</span>
              <span className="shrink-0 text-muted-foreground" aria-hidden>↗</span>
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Runs, produced files and the rework a scope carries — the body of one scope row.
 *
 * The claim is "while this scope was open", never "the run that executed it": the
 * card records no scope on a run, so a scope with no provable window says that
 * nothing can be placed in it instead of showing an empty list the reader would
 * read as "nothing happened here".
 */
export function ScopeWork({ scope, work }: { scope: ScopeIdentity; work: ScopeWorkSource }) {
  const row = work.byScope.get(scope.id) ?? { window: null, runs: [], artifacts: [] };
  const placed = row.runs.length + row.artifacts.length;
  return (
    <div className="mt-3 space-y-3">
      {row.window === null && placed === 0 && work.cardWork ? (
        <p className={TEXT_META}>
          This scope records no start or finish time, so the card&apos;s runs and files cannot be placed inside it.
        </p>
      ) : null}
      {row.runs.length > 0 ? <ExecutionRunsSection {...work.runFeed} runs={row.runs} /> : null}
      <ScopeArtifacts files={row.artifacts} work={work} />
      <ScopeGaps items={work.gapItems ?? []} scope={scope} />
    </div>
  );
}
