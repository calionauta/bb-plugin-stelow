import { Button } from "@/components/ui/button";
import { GraphNudge } from "../graph/agent-graph-action";
import { OpenThreadButton } from "../worker-history/worker-history";
import { HeroErrorNote, type HeroKind } from "./detail-hero";

type HeroActionCard = {
  activity: string;
  status: string;
  workerThreadId: string | null;
  lastError: string | null;
};

type ActionState = {
  starting: boolean;
  retrying: boolean;
  restarting: boolean;
  /** Absent on the lightweight tracks, which do not pause (see PauseActions). */
  pausing?: boolean;
  resuming?: boolean;
};

type Preset = {
  stale: boolean;
  providerId: string | null;
  modelId: string | null;
};

function StartAction({ card, starting, onStart }: { card: HeroActionCard; starting: boolean; onStart: () => Promise<void> }) {
  // A pause CLEARS the worker thread, so a paused card matches the never-started
  // branch — and would be told it is "parked in Bucket" while carrying a Start
  // button that spawns a worker the person stopped. Resume owns this state.
  if (card.status === "paused") return null;
  if (card.workerThreadId || card.status === "completed" || card.status === "archived") return null;
  return (
    <>
      <span className="w-full text-xs text-muted-foreground">Not started — parked in Bucket. Nothing runs until you start it.</span>
      <Button size="sm" disabled={starting} onClick={() => void onStart()} title="Start a worker for this card now.">{starting ? "Starting…" : "Start"}</Button>
    </>
  );
}

function DecisionActions({ card, heroKind, pending, preset, state, onRetry }: { card: HeroActionCard; heroKind: HeroKind; pending: boolean; preset: Preset; state: ActionState; onRetry: () => Promise<void> }) {
  if (heroKind !== "decision") return null;
  return (
    <>
      {pending ? <span className="w-full text-xs text-muted-foreground">Answer directly below — the first question is open.</span> : null}
      <HeroErrorNote card={card} />
      {card.activity === "error" && card.lastError && !preset.stale ? (
        <Button size="sm" variant="outline" disabled={state.retrying} onClick={() => void onRetry()} title="Retry the failed worker in place instead of answering — nothing is reset.">{state.retrying ? "Retrying…" : "Retry worker"}</Button>
      ) : null}
      {card.workerThreadId ? <OpenThreadButton threadId={card.workerThreadId} /> : null}
    </>
  );
}

function RecoveryButton({ card, label, retryTitle, state, preset, continuation, onRetry, onRestart }: { card: HeroActionCard; label: string; retryTitle: string; state: ActionState; preset: Preset; continuation: string; onRetry: () => Promise<void>; onRestart: () => void }) {
  return (
    <>
      {preset.stale ? <span className="w-full text-xs text-muted-foreground">Preset changed to {preset.providerId}/{preset.modelId} — needs a fresh worker.</span> : null}
      {preset.stale ? (
        <Button size="sm" disabled={state.restarting} onClick={onRestart} title={`Start a fresh worker on the new preset, ${continuation}.`}>{state.restarting ? "Restarting…" : "Restart worker…"}</Button>
      ) : (
        <Button size="sm" disabled={state.retrying} onClick={() => void onRetry()} title={retryTitle}>{state.retrying ? "Retrying…" : label}</Button>
      )}
      {card.workerThreadId ? <OpenThreadButton threadId={card.workerThreadId} /> : null}
    </>
  );
}

/**
 * The pause pair on the hero rail.
 *
 * Resume is the paused card's ONE primary action, and it is not Recovery: a
 * stall nudges a live worker in place, a pause starts a worker that a person
 * stopped. Pause is the quiet counterpart, offered beside the worker it would
 * stop rather than only in Manage — the card that needs it is the one visibly
 * running.
 */
type PauseActionsProps = {
  card: HeroActionCard;
  state: ActionState;
  onPause?: () => void;
  onResume?: () => void;
};

function PauseActions({ card, state, onPause, onResume }: PauseActionsProps) {
  // No handler means this track does not pause (Research and Explore have no
  // stage to return to, and archive + restore is already their stop/resume).
  // The absence is passed in rather than decided here, so the rule stays in
  // `pauseRefusal` with the server that enforces it.
  if (card.status === "paused") {
    if (!onResume) return null;
    return (
      <Button
        size="sm"
        disabled={state.resuming}
        onClick={onResume}
        title="Start a worker at the stage this card paused in; its stage and checkout are kept, and the new worker re-asks what it needs."
      >
        {state.resuming ? "Resuming…" : "Resume"}
      </Button>
    );
  }
  if (!onPause) return null;
  if (!card.workerThreadId || card.status === "completed" || card.status === "archived") return null;
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={state.pausing}
      onClick={onPause}
      title="Stop the worker and keep the card where it is; Resume continues from the same stage."
    >
      {state.pausing ? "Pausing…" : "Pause"}
    </Button>
  );
}

function RecoveryActions({ card, heroKind, preset, state, continuation, retryTail, onRetry, onRestart }: { card: HeroActionCard; heroKind: HeroKind; preset: Preset; state: ActionState; continuation: string; retryTail: string; onRetry: () => Promise<void>; onRestart: () => void }) {
  // A person's pause wears the same hero kind ("paused" is the word a reader
  // sees) but is NOT a stall: the worker is gone on purpose, so nudging it is
  // refused by `retryWorker` and Resume is the only door. Recovery stands down.
  if (card.status === "paused") return null;
  const calmIdle = heroKind === "calm" && card.activity === "idle" && card.workerThreadId != null && card.status !== "completed" && card.status !== "archived";
  if ((heroKind !== "error" && heroKind !== "paused" && !calmIdle) || !card.workerThreadId) return null;
  const label = heroKind === "error" ? "Retry" : heroKind === "paused" && card.lastError ? "Retry" : "Resume";
  const action = heroKind === "paused" && card.lastError
    ? "Retry the failed worker"
    : heroKind === "paused"
      ? "Resume the idle worker"
      : "Continue the same worker";
  const retryTitle = `${action} in place${retryTail} — nothing is reset.`;
  return <RecoveryButton card={card} label={label} retryTitle={retryTitle} state={state} preset={preset} continuation={continuation} onRetry={onRetry} onRestart={onRestart} />;
}

type DetailHeroActionsProps = {
  card: HeroActionCard;
  heroKind: HeroKind;
  pending: boolean;
  preset: Preset;
  state: ActionState;
  continuation: string;
  retryTail?: string;
  extra?: React.ReactNode;
  onStart: () => Promise<void>;
  /** Absent on the lightweight tracks, which have no stage to return to. */
  onPause?: () => void;
  onResume?: () => void;
  onRetry: () => Promise<void>;
  onRestart: () => void;
};

export function DetailHeroActions({
  card,
  heroKind,
  pending,
  preset,
  state,
  continuation,
  retryTail = "",
  extra,
  onStart,
  onPause,
  onResume,
  onRetry,
  onRestart,
}: DetailHeroActionsProps) {
  const passiveThread = (heroKind === "working" || heroKind === "calm") && card.workerThreadId && !(heroKind === "calm" && card.activity === "idle" && card.status !== "completed" && card.status !== "archived");
  return (
    <div className="flex flex-wrap items-center gap-2 pt-3">
      <StartAction card={card} starting={state.starting} onStart={onStart} />
      <PauseActions card={card} state={state} onPause={onPause} onResume={onResume} />
      <DecisionActions card={card} heroKind={heroKind} pending={pending} preset={preset} state={state} onRetry={onRetry} />
      <RecoveryActions card={card} heroKind={heroKind} preset={preset} state={state} continuation={continuation} retryTail={retryTail} onRetry={onRetry} onRestart={onRestart} />
      {extra}
      {passiveThread ? <OpenThreadButton threadId={card.workerThreadId!} /> : null}
      {card.workerThreadId ? <GraphNudge threadId={card.workerThreadId} /> : null}
    </div>
  );
}
