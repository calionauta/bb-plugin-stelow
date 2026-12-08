import { DisclosureSection, startsOpen } from "../disclosure";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../ui/dialog";
import { Button } from "../ui/button";
import { TEXT_META, TEXT_SECTION } from "../../lib/design-tokens";
import { STAGE_SEQUENCE, STAGE_TO_BAND, WORKFLOW_PHASES, stageLabel } from "../../lib/workflow-vocabulary.mjs";
import { stageSummary } from "../../lib/stage-vocabulary-surfaces.mjs";
import { scopeSpine } from "../../lib/stage-summary.mjs";
import { ExecutionRunsSection } from "./execution-runs-section";
import { StageTimeline } from "./stage-timeline";
import type { BuildCard, BuildDetail } from "./build-progress";
import type { useExecutionRuns } from "./use-execution-runs";

/**
 * One section for the card's stage: where it is, what that stage produces, and
 * what ran while it was there.
 *
 * These were three sibling sections. A reader asking "where is this card and
 * what is it doing" had to hold three scroll positions and reconcile three
 * headings to answer one question — which is why the card read as three
 * separate things explaining stages. The stage is one thing; the three were
 * three renderings of it. The stage-vocabulary projection already made them
 * share one answer (lib/stage-vocabulary-surfaces.mjs); what was left was the
 * structure, so this is structure: the timeline, the runs no scope owns, and
 * one door onto the reference.
 *
 * The stage reference is a dialog, opened from this section's own header. It is
 * seventeen entries answering "what does stage 9 do", which is a different
 * question from "where am I" — and a reader asking the second one should not
 * scroll past seventeen cards to find their answer. `stageSummary` stays its
 * only source, so a chip and a dialog cannot drift.
 *
 * The runs that executed a scope are read inside that scope
 * (components/detail/scope-work.tsx). What is left here is the runs no scope
 * owns: card-level work, and a dispatch that failed before one opened.
 */

type Runs = ReturnType<typeof useExecutionRuns>;

type StageSectionProps = {
  card: BuildCard;
  detail: BuildDetail;
  runs: Runs;
  focusRunId: string | null;
  intentLabels: Record<string, string>;
  mapOpen: boolean;
  onMapToggle: (open: boolean) => void;
};

export function StageSection({
  card,
  detail,
  runs,
  focusRunId,
  intentLabels,
  mapOpen,
  onMapToggle,
}: StageSectionProps) {
  const terminal = card.status === "completed" ? "completed" : card.status === "archived" ? "archived" : undefined;
  const offRoute = card.intent && card.intent !== "unknown"
    ? `Not in this ${intentLabels[card.intent] ?? card.intent} route`
    : null;
  return (
    <section className="space-y-3" aria-label="Stage">
      <DisclosureSection
        title="Where this card is"
        hint={card.stage ? stageLabel(card.stage) : "not yet started"}
        action={<StageReferenceAction onOpen={() => onMapToggle(true)} />}
        defaultOpen={startsOpen({ live: terminal === undefined })}
      >
        <StageTimeline
          currentStage={card.stage}
          terminal={terminal}
          nextStages={detail.nextStages}
          artifacts={detail.artifacts}
          skips={detail.stageSkips ?? { offRoute: [], skipped: [] }}
          offRouteReason={offRoute}
        />
        {card.status === "archived" ? null : (
          <p className={TEXT_META}>
            {card.status === "completed"
              ? "Workflow complete — choose an earlier stage to reopen it"
              : "The agent advances on its own — ask it in the conversation to change stage"}
          </p>
        )}
      </DisclosureSection>
      <UnscopedRuns card={card} detail={detail} runs={runs} focusRunId={focusRunId} />
      <StageReference open={mapOpen} onToggle={onMapToggle} />
    </section>
  );
}

/**
 * The runs no scope owns: card-level work, a dispatch that failed before a scope
 * opened, and — on the cards whose scopes record no start time — every run, since
 * nothing can be placed in a scope that has no window. They are named rather than
 * dropped, and the note says only what the data supports: a clause about "the
 * rest" is printed when there IS a rest, never when the count is the whole list.
 */
function UnscopedRuns({ card, detail, runs, focusRunId }: {
  card: BuildCard;
  detail: BuildDetail;
  runs: Runs;
  focusRunId: string | null;
}) {
  const { cardRuns, windows } = scopeSpine({ scopes: detail.scopes, runs: runs.runs, artifacts: detail.artifacts });
  if (cardRuns.length === 0) return null;
  const placed = runs.runs.length - cardRuns.length;
  const total = cardRuns.length;
  return (
    <div className="space-y-1.5">
      {/* No window anywhere means nothing could be placed, so "outside every
          scope" would blame the run for a missing timestamp: say nothing. */}
      {windows.length > 0 ? (
        <p className={TEXT_META}>
          {total} run{total === 1 ? "" : "s"} started outside every scope
          {placed > 0
            ? ` — the other ${placed} ${placed === 1 ? "is" : "are"} read inside the scope that was open when ${placed === 1 ? "it" : "they"} started.`
            : "."}
        </p>
      ) : null}
      <ExecutionRunsSection
        card={card}
        runs={cardRuns}
        focusRunId={focusRunId}
        stoppingRunId={runs.stoppingRunId}
        retryingRunId={runs.retryingRunId}
        blockingRunId={detail.card.blockingRun?.id ?? null}
        onCancel={runs.cancel}
        onRetry={runs.retry}
      />
    </div>
  );
}

/**
 * The stage area's compact door onto the reference: one row in the section
 * header, the same shape as the artifacts count in the progress header.
 */
function StageReferenceAction({ onOpen }: { onOpen: () => void }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      // preventDefault, not only stopPropagation: a click inside <summary> also
      // toggles the section, so opening the dialog would open the timeline behind it.
      onClick={(event) => { event.preventDefault(); event.stopPropagation(); onOpen(); }}
      title="Open the stage reference — every stage, what it produces, and how it works"
      className="min-h-11"
    >
      {STAGE_SEQUENCE.length} stages ↗
    </Button>
  );
}

/**
 * Every stage, grouped by phase, with what it produces and what defines it.
 *
 * `stageSummary` is the same projection the timeline chip reads, so the
 * sentence a reader sees here and the sentence they get on a chip cannot
 * drift — which is the defect that produced this merge.
 */
function StageReference({ open, onToggle }: { open: boolean; onToggle: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onToggle}>
      <DialogContent className="max-h-[80vh] overflow-auto">
        <DialogHeader>
          <DialogTitle>Stage reference</DialogTitle>
          <DialogDescription>
            Every stage, grouped by phase: what it produces and the skill that defines it.
            The card's own timeline reads the same summaries.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          {WORKFLOW_PHASES.map((phase) => {
            const stages = STAGE_SEQUENCE.filter((stage) => STAGE_TO_BAND[stage] === phase.id);
            return (
              <div key={phase.id} className="space-y-1.5">
                <h4 className={TEXT_SECTION}>{phase.label}</h4>
                <ul className="grid gap-2 lg:grid-cols-2">
                  {stages.map((stage) => <StageRow key={stage} stage={stage} />)}
                </ul>
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * The stage index badge.
 *
 * A stage marker, not body copy: it is a numeral in a circle, so it carries the
 * smallest named step on the scale. It was `text-[11px]` — a size no longer on
 * the scale and only available as a recorded exception — which made a stage
 * number smaller than the sentence describing the stage beside it.
 */
const STAGE_INDEX_BADGE =
  "flex size-6 shrink-0 items-center justify-center rounded-full bg-background "
  + "text-xs font-semibold text-muted-foreground ring-1 ring-border";

function StageRow({ stage }: { stage: string }) {
  const summary = stageSummary(stage);
  return (
    <li className="flex min-w-0 gap-2.5 rounded-md border bg-muted/30 px-3 py-2.5">
      <span aria-hidden className={STAGE_INDEX_BADGE}>
        {STAGE_SEQUENCE.indexOf(stage) + 1}
      </span>
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-medium leading-5 text-foreground">{stageLabel(stage)}</span>
          {summary?.attribution?.url && summary.attribution.skill ? (
            <a
              href={summary.attribution.url}
              title={`How ${stageLabel(stage)} works — ${summary.attribution.skill} on GitHub`}
              className="text-xs leading-5 text-primary underline decoration-dotted underline-offset-2 hover:text-foreground"
            >
              {summary.attribution.skill}
            </a>
          ) : null}
        </div>
        <p className="text-xs leading-5 text-muted-foreground">{summary?.produces}</p>
      </div>
    </li>
  );
}
