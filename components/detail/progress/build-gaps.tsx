import { gapSummaryPresentation } from "../../../lib/build-progress-presentation.mjs";
import { metricBodyLines, metricHint } from "../../metrics/metrics-lines";
import { scopeGapItems } from "../../../lib/stage-summary.mjs";
import { TEXT_META } from "../../../lib/design-tokens";
import { Pill } from "../../dashboard/build-status-pills";
import { ProgressRegion } from "./progress-region";

export type GapSummary = {
  matched: boolean; total: number; fixed: number; documented: number; escalated: number;
  items: Array<{ description: string; resolution: string; scopeStatus: string | null }>;
  pendingScopes: number; unscoped: number; leadMs: number | null; cycleMs: number | null; done: boolean;
  /** One critique round's findings per registered critique artifact, oldest
   * first. The rework metric needs this boundary; the `items` list dedupes
   * across rounds and so cannot express it. */
  rounds: Array<Array<{ description: string; resolution: string }>>;
  /** The card's review records, already parsed by the same reader the CLI and
   * the strip use, so the coverage line on the card is the same sentence. */
  reviews: Array<{ excerpt: { selected: string; truncated: boolean; sentChars: number | null; originalChars: number | null } }>;
};

/**
 * How a gap reads once the critique is over. A disposition the registry
 * recorded is a fact about the finding, so it is the primary mark.
 *
 * `unknown` is a real state, not a defensive branch: the registry validator
 * flags a row with a missing or unrecognised `resolution:` as a failure, but a
 * failure is a REPORT and does not stop the card from rendering it. Indexing a
 * record that lacks the key used to throw and take the whole open card down over
 * a typo in one row of a YAML file.
 */
const GAP_RESOLUTION: Record<string, { label: string; dot: string; pill: string }> = {
  fixed: { label: "Fixed", dot: "bg-emerald-500", pill: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" },
  documented: { label: "Documented", dot: "bg-muted-foreground/60", pill: "bg-muted text-muted-foreground" },
  escalate: { label: "Escalated", dot: "bg-amber-500", pill: "bg-amber-500/15 text-amber-700 dark:text-amber-300" },
  unknown: { label: "Unclassified", dot: "bg-amber-500/60", pill: "bg-muted text-muted-foreground" },
};

/**
 * The gaps a scope amends, inside that scope.
 *
 * They used to be one card-level section listing every finding, next to a scope
 * list that showed two rework scopes and named neither: the reader had to match
 * a scope to a gap by eye, and the gap's rework scope was a status pill rather
 * than the finding it was opened for. A gap is now read where its scope is, and
 * the scope says which finding it was opened for.
 *
 * That sentence is the registry row's own description when there is one, and a
 * `Rework for:` line only when there is not — printing both stated the same
 * fact twice, one line apart, on the surface this section exists to fix.
 *
 * A region, not a section: it sits inside the scope row that is already a
 * disclosure, so it gets a name and no border of its own.
 */
export function ScopeGaps({ items, scope }: {
  items: GapSummary["items"];
  scope: { id: string; gap?: string | null };
}) {
  const rows = scopeGapItems(items, scope);
  const reworkFor = typeof scope.gap === "string" && scope.gap.length > 0 ? scope.gap : null;
  if (rows.length === 0 && reworkFor === null) return null;
  return (
    <ProgressRegion title="Gaps and rework">
      {reworkFor && rows.length === 0 ? <p className={TEXT_META}>Rework for: {reworkFor}</p> : null}
      {rows.length > 0 ? (
        <ul className="space-y-1">
          {rows.map((item) => {
            const resolution = GAP_RESOLUTION[item.resolution] ?? GAP_RESOLUTION.unknown;
            return (
              <li key={item.description} className="flex items-start gap-2 text-xs">
                <span aria-hidden className={`mt-1.5 size-2 shrink-0 rounded-full ${resolution.dot}`} />
                <span className="flex-1">{item.description}</span>
                <Pill tone={resolution.pill}>{resolution.label}</Pill>
              </li>
            );
          })}
        </ul>
      ) : null}
    </ProgressRegion>
  );
}

/**
 * The card-level gap summary: one line, and it is the whole of what the card
 * says about gaps outside their scopes.
 *
 * This was a section of its own, closed on the card and listing findings the
 * scopes below it did not name. What survives at card level is what no scope can
 * carry: whether Done is still waiting on something, the escalated findings that
 * have no rework scope to be read in yet — the one gap state a reader must act
 * on, which a count alone would leave as a number with no sentence — and the two
 * readings of the critique, which belong to no single scope.
 */
export function CardGaps({ summary }: { summary: GapSummary | null }) {
  const view = gapSummaryPresentation(summary);
  if (!summary?.matched || !view) return null;
  const lead = formatGapMs(summary.leadMs);
  const cycle = formatGapMs(summary.cycleMs);
  // The tally is the row's numbers, and `metricHint` is the rework count in that
  // register; the sentences beside it are the same `lib/` owners' long form, as
  // they were when the count rode a section hint. One line, one owner each.
  const { unownedCopy, wait } = unownedGapCopy(summary, view.waitCopy);
  const rework = metricHint({ rounds: summary.rounds });
  const bodyLines = metricBodyLines({ rounds: summary.rounds, reviews: summary.reviews });
  const tally = [
    `${summary.total} gap${summary.total === 1 ? "" : "s"}`,
    `${summary.fixed} fixed`,
    `${summary.escalated} escalated`,
    lead ? `lead ${lead}` : null,
    cycle ? `cycle ${cycle}` : null,
    rework,
  ].filter(Boolean).join(" · ");
  return (
    <p className={TEXT_META}>
      {unownedCopy ? (
        <span className="text-amber-700 dark:text-amber-300">
          {unownedCopy}{" "}
        </span>
      ) : null}
      {wait
        ? <span className="text-amber-700 dark:text-amber-300">{wait} </span>
        : null}
      {view.resolvedCopy ? <span>{view.resolvedCopy} </span> : null}
      <span>{tally}{bodyLines.length > 0 ? ` · ${bodyLines.join(" · ")}` : ""}</span>
    </p>
  );
}

const UNOWNED_ORDER: Record<string, number> = { escalate: 0, unknown: 1, documented: 2 };

/**
 * The findings no scope row can carry, in words, plus the wait copy that survives
 * them.
 *
 * An escalated gap with no rework scope yet and a `documented` one share the only
 * property that matters here: `scopeStatus` is null (`fixed`/`documented` never get
 * a rework scope — server/runtime/gap-summary.ts), so no `ScopeGaps` region prints
 * their sentence. Naming them keeps one owner each; without it their finding
 * survives as a count, which is what the removed section was for.
 *
 * `fixed` is excluded on purpose, not because it has a scope row: no resolution
 * gets one. A closed gap needs no action item, so it is read in the tally alone.
 *
 * Severity orders the list before it is cut, so the escalated finding — the one
 * a reader has to act on — is never the item reduced to `+N more`.
 *
 * `view.waitCopy` opens with "Done waits on N escalated gaps without a rework
 * scope — <cause>", which says the count the named clause already says better, so
 * only the cause is printed; splitting on the dash the copy is built with keeps
 * one owner for the sentence instead of re-spelling it in this file.
 */
function unownedGapCopy(summary: GapSummary, waitCopy: string | null) {
  const unowned = (summary.items ?? [])
    .filter((item) => item.scopeStatus === null && item.resolution !== "fixed")
    .sort((a, b) => (UNOWNED_ORDER[a.resolution] ?? 1) - (UNOWNED_ORDER[b.resolution] ?? 1));
  const named = unowned
    .slice(0, 2)
    .map((item) => `${item.resolution === "escalate" ? "No rework scope yet" : "Documented, not fixed"}: “${item.description}”`);
  const stranded = unowned.some((item) => item.resolution === "escalate");
  const [, ...cause] = (waitCopy ?? "").split(" — ");
  return {
    unownedCopy: named.length === 0
      ? ""
      : `${named.join(" · ")}${unowned.length > 2 ? ` · +${unowned.length - 2} more` : ""}`,
    wait: stranded && cause.length > 0 ? cause.join(" — ") : waitCopy,
  };
}

function formatGapMs(ms: number | null): string | null {
  if (ms === null || !Number.isFinite(ms) || ms < 0) return null;
  const minutes = Math.floor(ms / 60000);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return hours % 24 === 0 ? `${hours / 24}d` : `${Math.floor(hours / 24)}d ${hours % 24}h`;
  return `${Math.floor(hours / 24)}d`;
}
