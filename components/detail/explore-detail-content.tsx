import { Button } from "@/components/ui/button";
import { statusTone } from "../../lib/detail-presentation.mjs";
import { exploreResultArtifact } from "../../lib/explore-handoff.mjs";
import { researchColumnForStatus } from "../../lib/question-store.mjs";
import { isWorkerPresetStale } from "../../lib/preset-staleness.mjs";
import { LIGHTWEIGHT_COLUMN_LABELS } from "../../lib/tracks.mjs";
import { ArtifactGroups, artifactFilename, openAskArtifact } from "../artifacts/artifact-inventory";
import { AcceptanceRow } from "./acceptance-row";
import { CardConversation } from "../conversation/card-conversation";
import { LightweightStatusPills } from "../dashboard/card-status-pills";
import { DisclosureSection, SECTION_SURFACE } from "../disclosure";
import { checkoutNoteFor, WorkerSection } from "../worker-history/worker-history";
import { DetailQuestionSections } from "./detail-question-sections";
import { DetailHeroActions } from "./detail-hero-actions";
import { PromptEdit } from "./prompt-edit-control";
import { HERO_STYLE, heroFor } from "./detail-hero";
import { ExploreQualitySection } from "./explore-quality-section";
import type { ExploreCard, ExploreDetail } from "./explore-detail-types";
import { InboxEventBanner, shouldShowInboxEventBanner } from "./inbox-event-banner";
import { InputFiles } from "./input-files";
import { PreviewSection } from "./preview-section";
import type { useExploreDetailState } from "./use-explore-detail-state";

type ExploreDetailState = ReturnType<typeof useExploreDetailState>;
type ExploreContentProps = {
  inboxEventId: string | null;
  inboxEvent: InboxDetailEvent | null;
  card: ExploreCard;
  detail: ExploreDetail | null;
  stageLabel: string | null;
  state: ExploreDetailState;
  onChanged: () => void;
  onOpenResult: (() => void) | null;
};
type InboxDetailEvent = Parameters<typeof InboxEventBanner>[0]["event"];

type ExploreStatusProps = Pick<ExploreContentProps, "card" | "detail" | "stageLabel" | "state" | "onChanged" | "onOpenResult">;

// The result the hero acts on stays beside those actions: the reader can see
// which file a new-thread handoff carries before the button that copies it.
// On a finished card reading the result is the primary job; the handoffs wait.
function ExploreResultActions({ card, detail, primary, onOpenResult, setViewerFile }: {
  card: ExploreCard;
  detail: ExploreDetail | null;
  primary: boolean;
  onOpenResult: (() => void) | null;
  setViewerFile: ExploreDetailState["setViewerFile"];
}) {
  const artifact = exploreResultArtifact(detail?.artifacts, card.exploreStage);
  if (!artifact) return null;
  const label = artifact.display || artifactFilename(artifact.path);
  const viewResult = () => openAskArtifact(
    card,
    detail?.fileEnvironmentId ?? null,
    setViewerFile,
    { ...artifact, display: label, absolutePath: artifact.absolutePath ?? null },
    undefined,
  );
  return (
    <>
      <Button
        size="sm"
        variant={primary ? "default" : "outline"}
        onClick={viewResult}
        className="min-h-11 cursor-pointer"
        title={`View the complete result (${artifact.path}) — the result the thread handoff carries.`}
      >
        View result: {label}
      </Button>
      {onOpenResult ? (
        <Button
          size="sm"
          variant="outline"
          onClick={onOpenResult}
          className="min-h-11 cursor-pointer"
          title="Open this result in a new thread — nothing is sent until you do."
        >
          Open result in new thread…
        </Button>
      ) : null}
    </>
  );
}

function ExploreStatus({ card, detail, stageLabel, state, onChanged, onOpenResult }: ExploreStatusProps) {
  const hero = heroFor(card, detail);
  const heroStyle = HERO_STYLE[hero.kind];
  const presetStale = isWorkerPresetStale(card, detail);
  return (
    <section aria-label="Exploration status" {...(heroStyle.alert ? { role: "alert" } : {})} className={`${SECTION_SURFACE} p-4 ${heroStyle.wrap}`}>
      <div className="flex items-start gap-2.5">
        <span aria-hidden className={`mt-1.5 size-2 shrink-0 rounded-full ${heroStyle.dot}`} />
        <div className="min-w-0 flex-1 space-y-1">
          <h2 className="text-[16px] font-semibold leading-snug tracking-tight text-foreground">{hero.title}</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">{hero.sub}</p>
          <PromptEdit cardId={card.id} prompt={card.prompt} workerThreadId={card.workerThreadId} status={card.status} onSaved={onChanged} />
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <LightweightStatusPills card={card} statusTone={statusTone} columnLabel={LIGHTWEIGHT_COLUMN_LABELS[researchColumnForStatus(card.status)] ?? null} tagLabel={stageLabel} tagTitle="Technique — the focused approach this exploration runs." kind="explore" />
            {card.workspaceKind === "exploratory" ? <p className="text-xs text-muted-foreground" title={card.workspacePath ?? undefined}>Exploratory work · stored locally</p> : null}
          </div>
          <DetailHeroActions
            card={card}
            heroKind={hero.kind}
            pending={Boolean(detail?.pendingQuestions?.[0])}
            preset={{ stale: presetStale, providerId: detail?.card.presetProviderId ?? null, modelId: detail?.card.presetModelId ?? null }}
            state={{ starting: state.actions.starting, retrying: state.actions.retrying, restarting: state.actions.restarting }}
            continuation="continuing the exploration"
            onStart={state.actions.start}
            onRetry={state.actions.doRetry}
            onRestart={() => state.setRestartWorkerOpen(true)}
            extra={(
              <ExploreResultActions
                card={card}
                detail={detail}
                primary={hero.kind === "calm"}
                onOpenResult={onOpenResult}
                setViewerFile={state.setViewerFile}
              />
            )}
          />
        </div>
      </div>
      <AcceptanceRow
        cardId={card.id}
        status={card.status}
        acceptanceLine={detail?.card.acceptanceLine}
        onChanged={onChanged}
      />
    </section>
  );
}

/**
 * The answerable question, as a SIBLING of the status hero rather than a child.
 * The shared card detail placement: a box inside the hero's own box never
 * read as a boundary, so the question gets its own amber decision section below
 * it and the gap between them separates two things instead of decorating one.
 */
function ExploreQuestions({ card, detail, state, onChanged }: Pick<ExploreContentProps, "card" | "detail" | "state" | "onChanged">) {
  if (!detail) return null;
  return (
    <section className="space-y-3">
      <DetailQuestionSections
        card={card}
        detail={detail}
        setViewerFile={state.setViewerFile}
        onAnswered={onChanged}
        openLiveArtifact={false}
      />
    </section>
  );
}

function ExploreArtifacts({ card, detail, stageLabel, setViewerFile, onChanged }: Pick<ExploreContentProps, "card" | "detail" | "stageLabel" | "onChanged"> & {
  setViewerFile: ExploreDetailState["setViewerFile"];
}) {
  const count = detail?.artifacts.length ?? 0;
  const hint = detail
    ? `${count} file${count === 1 ? "" : "s"}`
      + (detail.reviewLine ? ` · ${detail.reviewLine}` : "")
    : "being prepared";
  return (
    <DisclosureSection title="Artifacts" hint={hint} defaultOpen>
      {detail
        ? (
          <ArtifactGroups
            artifacts={detail.artifacts}
            workspaceKind={card.workspaceKind}
            fileEnvironmentId={detail.fileEnvironmentId}
            onView={setViewerFile}
            groupTitleForStage={() => stageLabel ?? "Exploration"}
            cardId={card.id}
            reviewable={card.status !== "archived"}
            onReviewedChanged={onChanged}
          />
        )
        : <p className="text-xs text-muted-foreground">Loading…</p>}
    </DisclosureSection>
  );
}

export function ExploreDetailContent({ inboxEventId, inboxEvent, card, detail, stageLabel, state, onChanged, onOpenResult }: ExploreContentProps) {
  const hero = heroFor(card, detail);
  const qualityPath = exploreResultArtifact(detail?.artifacts, card.exploreStage)?.path ?? null;
  return (
    <>
      <InboxEventBanner visible={Boolean(inboxEventId) && shouldShowInboxEventBanner(inboxEvent, hero)} event={inboxEvent} sectionRef={state.inboxEventRef} />
      <ExploreStatus card={card} detail={detail} stageLabel={stageLabel} state={state} onChanged={onChanged} onOpenResult={onOpenResult} />
      <ExploreQuestions card={card} detail={detail} state={state} onChanged={onChanged} />
      <WorkerSection
        card={card}
        detail={detail}
        presetStale={isWorkerPresetStale(card, detail)}
        restarting={state.actions.restarting}
        onRestartWorker={() => state.setRestartWorkerOpen(true)}
        onPreset={() => state.setPresetDialogOpen(true)}
        presetPill={<>Explore · {detail?.card.presetName ?? "default"}</>}
        presetNote={<>Applies to the next worker — Resume keeps the current one.</>}
        pillTitle="Preset for the next worker"
        checkoutNote={checkoutNoteFor(detail?.card.environmentLabel)}
      />
      <InputFiles card={card} detail={detail} onView={state.setViewerFile} />
      <PreviewSection cardId={card.id} />
      <ExploreQualitySection cardId={card.id} filePath={qualityPath} repairing={state.actions.repairing} onRepair={(lines) => void state.actions.doQualityRepair(lines)} />
      <ExploreArtifacts card={card} detail={detail} stageLabel={stageLabel} setViewerFile={state.setViewerFile} onChanged={onChanged} />
      <CardConversation comments={detail?.comments ?? []} draft={state.comment} onDraftChange={state.setComment} onSend={() => void state.submitComment()} defaultOpen={hero.kind === "decision"} threadId={card.workerThreadId ?? null} />
    </>
  );
}
