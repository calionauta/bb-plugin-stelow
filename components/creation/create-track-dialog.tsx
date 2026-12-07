import { useState } from "react";
import {
  useBbNavigate,
  useRpc,
  type NewThreadRequest,
} from "@get-bb/plugin-sdk/app";
import type { rpcContract } from "../../server";
import { toast } from "sonner";
import { AgentConfigBox, type ResearchStrategyOption } from "./creation-settings";
import { useProjectSeed } from "./use-project-seed";
import { StrategiesSection } from "./strategies-section";
import { useOrderedPicks, useStrategySuggestion, useComposerDraftText, type StrategySuggestion } from "./use-track-picks";
import { composerExecutionOf } from "./composer-execution";
import { RESEARCH_PLAN_CAP } from "../../lib/research-plan.mjs";
import { useSeededComposerEnvironment } from "./composer-environment-seed";
import { CreateCardComposer, CreateCardDialogShell, submissionOf } from "./create-card-shared";
import { StartImmediatelyCheck } from "../start-immediately-check";

export type TrackDialogConfig = {
  kind: "explore" | "research";
  rpcName: "createExploreCard" | "createResearchCard";
  payloadKey: "stageId" | "strategy";
  selectionNoun: "stage" | "strategy";
  pickerTitle: string;
  pickerGroup: string;
  pickerNoun?: string;
  pickerLegend?: string;
  draftKey: string;
  placeholder: string;
  dialogTitle: string;
  dialogDescription: string;
  toastStarted: string;
  toastParked: string;
  errorFallback: string;
  bandVerb: string;
  /** Research picks up to RESEARCH_PLAN_CAP ordered strategies; Explore does not. */
  multipleStrategies?: boolean;
};

export const EXPLORE_DIALOG_CONFIG: TrackDialogConfig = {
  kind: "explore",
  rpcName: "createExploreCard",
  payloadKey: "stageId",
  selectionNoun: "stage",
  pickerTitle: "Choose a technique",
  pickerGroup: "stage-pick",
  pickerNoun: "techniques",
  pickerLegend: "Technique",
  draftKey: "stelow-explore-create",
  placeholder: "What should Stelow explore?",
  dialogTitle: "Start new exploration",
  dialogDescription: "Pick one technique below, then describe the input — an idea, an existing proposal, "
    + "a codebase, or a URL. The agent runs that approach and returns a focused result.",
  toastStarted: "Exploration started. The result will appear on this card when ready.",
  toastParked: "Exploration parked in Bucket. Start it from the card when ready.",
  errorFallback: "Unable to start exploration.",
  bandVerb: "Explore runs on",
};

export const RESEARCH_DIALOG_CONFIG: TrackDialogConfig = {
  kind: "research",
  rpcName: "createResearchCard",
  payloadKey: "strategy",
  selectionNoun: "strategy",
  pickerTitle: `Choose up to ${RESEARCH_PLAN_CAP} strategies`,
  pickerGroup: "strategy-pick",
  draftKey: "stelow-research-create",
  placeholder: "What should Stelow investigate?",
  dialogTitle: "Start new research",
  dialogDescription: `Pick up to ${RESEARCH_PLAN_CAP} strategies — they run in the order you pick them, `
    + "and the last round writes the cross-strategy summary. Or let Stelow choose.",
  multipleStrategies: true,
  toastStarted: "Research started. Results will appear on this card when ready.",
  toastParked: "Research parked in Bucket. Start it from the card when ready.",
  errorFallback: "Unable to start research.",
  bandVerb: "Research runs on",
};

export type TrackPreset = {
  providerId: string;
  modelId: string;
  reasoningLevel: string;
  permissionMode: string;
  environmentKind: string;
  name: string;
} | null;

async function callTrackCreate(rpc: ReturnType<typeof useRpc<typeof rpcContract>>, config: TrackDialogConfig, base: {
  projectId: string;
  environment: unknown;
  prompt: string;
  attachments: Array<{ type: "localFile" | "localImage"; path: string }>;
  start: boolean;
  execution: ReturnType<typeof composerExecutionOf>;
}, picks: string[]) {
  return config.rpcName === "createExploreCard"
    ? rpc.call("createExploreCard", { ...base, stageId: picks[0] ?? "" })
    : rpc.call("createResearchCard", { ...base, strategies: picks });
}

function finishTrackCreate({ setPrompt, onClose, navigate, toastStarted, toastParked, startImmediately, cardId }: {
  setPrompt: (value: string) => void;
  onClose: () => void;
  navigate: ReturnType<typeof useBbNavigate>;
  toastStarted: string;
  toastParked: string;
  startImmediately: boolean;
  cardId: string;
}) {
  setPrompt("");
  onClose();
  navigate.openThreadPanel({ actionId: "stelow-card-detail", title: cardId, params: { cardId } });
  toast.success(startImmediately ? toastStarted : toastParked);
}

type SubmitContext = {
  rpc: ReturnType<typeof useRpc<typeof rpcContract>>;
  config: TrackDialogConfig;
  navigate: ReturnType<typeof useBbNavigate>;
  onClose: () => void;
  setPrompt: (value: string) => void;
  setError: (value: string | null) => void;
};

/** One submit path: the text, the picks, and every way it can fail. */
async function submitTrackCard(
  ctx: SubmitContext,
  { request, projectId, chosen, startImmediately }: {
    request: NewThreadRequest; projectId: string; chosen: string[]; startImmediately: boolean;
  },
): Promise<void> {
  const { submission: text, attachments } = submissionOf(request);
  if (!text.trim()) return;
  ctx.setError(null);
  try {
    const result = await callTrackCreate(ctx.rpc, ctx.config, {
      projectId,
      environment: request.environment,
      prompt: text,
      attachments,
      start: startImmediately,
      execution: composerExecutionOf(request),
    }, chosen);
    finishTrackCreate({
      setPrompt: ctx.setPrompt,
      onClose: ctx.onClose,
      navigate: ctx.navigate,
      toastStarted: ctx.config.toastStarted,
      toastParked: ctx.config.toastParked,
      startImmediately,
      cardId: result.cardId,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : ctx.config.errorFallback;
    ctx.setError(message);
    toast.error(message);
    throw error;
  }
}

/**
 * A manual pick clears the note it invalidated, and is refused while a
 * suggestion is in flight — the answer would silently replace a pick the
 * person made meanwhile.
 */
function manualPickToggle(
  ordered: ReturnType<typeof useOrderedPicks>,
  suggestion: StrategySuggestion,
) {
  return (id: string) => {
    if (suggestion.busy) return;
    suggestion.reset();
    ordered.toggle(id);
  };
}

export function useCreateTrackSubmit({ activeProjectId, onClose, config, composeDraft }: {
  activeProjectId: string | null;
  onClose: () => void;
  config: TrackDialogConfig;
  composeDraft: () => string;
}) {
  const rpc = useRpc<typeof rpcContract>();
  const navigate = useBbNavigate();
  const [prompt, setPrompt] = useState("");
  const [selection, setSelection] = useState<string | null>(null);
  // Research keeps an ORDERED list; Explore keeps its single pick. Both live
  // here so the submit path has exactly one source for what was chosen.
  const ordered = useOrderedPicks();
  const suggestion = useStrategySuggestion(ordered.replace, composeDraft);
  const togglePick = manualPickToggle(ordered, suggestion);
  const [selectionAttention, setSelectionAttention] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [startImmediately, setStartImmediately] = useState(true);
  async function start(request: NewThreadRequest) {
    const targetProjectId = request.projectId || activeProjectId;
    if (!targetProjectId) return;
    const chosen = config.multipleStrategies ? ordered.picks : selection ? [selection] : [];
    if (chosen.length === 0) {
      toast.error(`Pick a ${config.selectionNoun} first.`);
      setSelectionAttention((count) => count + 1);
      throw new Error(`Pick a ${config.selectionNoun} first.`);
    }
    await submitTrackCard(
      { rpc, config, navigate, onClose, setPrompt, setError },
      { request, projectId: targetProjectId, chosen, startImmediately },
    );
  }
  function resetOnOpen() {
    setSelection(null);
    ordered.reset();
    suggestion.reset();
    setStartImmediately(true);
    setError(null);
  }
  return {
    prompt, selection, setSelection, selectionAttention, error, startImmediately,
    setStartImmediately, start, resetOnOpen, picks: ordered.picks, togglePick,
    suggestStrategies: suggestion.suggest, suggestBusy: suggestion.busy,
    suggestNote: suggestion.note,
  };
}

/** The settings bag, built in one place so the dialog body stays a shell. */
function trackSettings({ submit, catalog, preset, hasBandPreset, bucketGallery, onOpenPresets, config, draftReady }: {
  submit: ReturnType<typeof useCreateTrackSubmit>;
  catalog: ResearchStrategyOption[];
  preset: { name: string } | null | undefined;
  hasBandPreset: boolean;
  bucketGallery: { openBucketGallery: () => void; bucketGallery: React.ReactNode };
  onOpenPresets: () => void;
  config: TrackDialogConfig;
  draftReady: boolean;
}): CreateTrackSettingsProps {
  const settings: CreateTrackSettingsProps = {
    catalog,
    selection: submit.selection,
    onSelection: submit.setSelection,
    picks: submit.picks,
    onTogglePick: submit.togglePick,
    onSuggest: submit.suggestStrategies,
    suggestBusy: submit.suggestBusy,
    suggestNote: submit.suggestNote,
    suggestDraftReady: draftReady,
    selectionAttention: submit.selectionAttention,
    presetName: preset?.name ?? "Default",
    hasBandPreset,
    startImmediately: submit.startImmediately,
    onStartImmediately: submit.setStartImmediately,
    bucketGallery,
    onOpenPresets,
    config,
  };
  return settings;
}

type CreateTrackSettingsProps = {
  catalog: ResearchStrategyOption[];
  selection: string | null;
  onSelection: (id: string) => void;
  picks: string[];
  onTogglePick: (id: string) => void;
  onSuggest: () => void;
  suggestBusy: boolean;
  suggestNote: string | null;
  suggestDraftReady: boolean;
  selectionAttention: number;
  presetName: string;
  hasBandPreset: boolean;
  startImmediately: boolean;
  onStartImmediately: (value: boolean) => void;
  bucketGallery: { openBucketGallery: () => void; bucketGallery: React.ReactNode };
  onOpenPresets: () => void;
  config: TrackDialogConfig;
};

function CreateTrackSettings({
  catalog,
  selection,
  onSelection,
  picks,
  onTogglePick,
  onSuggest,
  suggestBusy,
  suggestNote,
  suggestDraftReady,
  selectionAttention,
  presetName,
  hasBandPreset,
  startImmediately,
  onStartImmediately,
  bucketGallery,
  onOpenPresets,
  config,
}: CreateTrackSettingsProps) {
  return (
    <div className="grid min-w-0 gap-4">
      <StrategiesSection
        catalog={catalog}
        selection={selection}
        onSelection={onSelection}
        picks={picks}
        onTogglePick={onTogglePick}
        onSuggest={onSuggest}
        suggestBusy={suggestBusy}
        suggestNote={suggestNote}
        suggestDraftReady={suggestDraftReady}
        selectionAttention={selectionAttention}
        group={config.pickerGroup}
        noun={config.pickerNoun}
        legend={config.pickerLegend}
        title={config.pickerTitle}
        multiple={config.multipleStrategies === true}
      />
      <AgentConfigBox
        lines={[`${config.bandVerb} ${presetName}${hasBandPreset ? "" : " (board default)"}`]}
        onConfigure={onOpenPresets}
      />
      <StartImmediatelyCheck checked={startImmediately} onChange={onStartImmediately} onViewBucket={bucketGallery.openBucketGallery} />
      {bucketGallery.bucketGallery}
    </div>
  );
}

export type CreateTrackDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeProjectId: string | null;
  validProjectIds?: string[];
  catalog: ResearchStrategyOption[];
  preset: TrackPreset;
  hasBandPreset: boolean;
  bucketGallery: { openBucketGallery: () => void; bucketGallery: React.ReactNode };
  onOpenPresets: () => void;
  config: TrackDialogConfig;
};

export function CreateTrackDialog({
  open,
  onOpenChange,
  activeProjectId,
  validProjectIds,
  catalog,
  preset,
  hasBandPreset,
  bucketGallery,
  onOpenPresets,
  config,
}: CreateTrackDialogProps) {
  const { seedProjectId, openChange, submitWithMemory } = useProjectSeed({ activeProjectId, validProjectIds });
  // The composer is host-rendered and unbound, so the dialog reads its own
  // editor; the suggestion button is only as live as this text.
  const draft = useComposerDraftText();
  const submit = useCreateTrackSubmit({ activeProjectId: seedProjectId, onClose: () => onOpenChange(false), config, composeDraft: draft.getDraft });
  const seededEnvironment = useSeededComposerEnvironment(preset?.environmentKind, open);
  const settings = trackSettings({ submit, catalog, preset, hasBandPreset, bucketGallery, onOpenPresets, config, draftReady: draft.draftReady });

  return (
    <CreateCardDialogShell
      open={open}
      onOpenChange={(next) => openChange(next, onOpenChange, submit.resetOnOpen)}
      title={config.dialogTitle}
      description={config.dialogDescription}
      error={submit.error}
    >
        <CreateTrackSettings {...settings} />
        <div ref={draft.containerRef} onInput={draft.onInput} onFocus={draft.onFocus}>
          <CreateCardComposer
            seedProjectId={seedProjectId}
            preset={preset}
            seededEnvironment={seededEnvironment}
            prompt={submit.prompt}
            placeholder={config.placeholder}
            draftKey={config.draftKey}
            onSubmit={(request) => submitWithMemory(request, submit.start)}
          />
        </div>
    </CreateCardDialogShell>
  );
}
