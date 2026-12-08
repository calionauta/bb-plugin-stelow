import { useState } from "react";
import { useRpc } from "@get-bb/plugin-sdk/app";
import type { rpcContract } from "../../server";
import { Button } from "@/components/ui/button";
import { DisclosureSection } from "../disclosure";
import { catchUpFactLine } from "../../lib/card-catch-up.mjs";

/**
 * Catch up: what changed on this card since the reader last looked.
 *
 * A DETERMINISTIC delta with optional phrasing — the facts come from rows that
 * already exist (`lib/card-catch-up.mjs`), and a generation-tier model may only
 * rephrase them (`lib/card-briefing.mjs`). So the facts are always rendered, and
 * the prose appears above them when a model produced some.
 *
 * It loads on demand rather than on open, because a briefing costs a spawn and
 * most card opens are not a return after a gap. Closed by default for the same
 * reason every non-live section here is.
 *
 * The section is labelled a summary of what the card recorded, never a channel.
 * The card renamed "Conversation" to "Notes for the agent" for exactly this
 * reason: a briefing that read as a conversation would invite answers nobody is
 * reading, and this surface has no reply path at all.
 */
export function CatchUpSection({ cardId }: { cardId: string }) {
  const rpc = useRpc<typeof rpcContract>();
  const [state, setState] = useState<CatchUpState>({ phase: "idle" });

  async function load() {
    setState({ phase: "loading" });
    try {
      const result = await rpc.call("catchUp", { cardId });
      setState(result.ok
        ? { phase: "ready", result }
        : { phase: "error", message: result.error ?? DEFAULT_ERROR });
    } catch (error) {
      setState({ phase: "error", message: error instanceof Error ? error.message : DEFAULT_ERROR });
    }
  }

  return (
    <DisclosureSection
      title="Catch up"
      hint={state.phase === "ready" ? `${state.result.facts.length}` : undefined}
      action={
        <Button
          size="sm"
          variant="outline"
          className="cursor-pointer"
          disabled={state.phase === "loading"}
          onClick={() => void load()}
        >
          {state.phase === "loading" ? "Reading…" : "Show changes"}
        </Button>
      }
    >
      <CatchUpError state={state} />
      {state.phase === "ready" ? <CatchUpBody result={state.result} /> : null}
    </DisclosureSection>
  );
}

const DEFAULT_ERROR = "Could not read this card's changes.";

type CatchUpState =
  | { phase: "idle" }
  | { phase: "loading" }
  | { phase: "error"; message: string }
  | { phase: "ready"; result: CatchUpPayload };

/**
 * The reason the read failed, and nothing else.
 *
 * Before the button is pressed the section has no result, so it shows no body at
 * all: an explanation of what a section WOULD do, under a button that says the
 * same thing, made the section look like it had already answered. The affordance
 * is the whole section until something has been read, and the result is the only
 * thing after.
 */
function CatchUpError({ state }: { state: CatchUpState }) {
  if (state.phase !== "error") return null;
  return <p className="text-xs leading-5 text-destructive">{state.message}</p>;
}

type CatchUpPayload = {
  summary: string | null;
  prose: string | null;
  source: string | null;
  facts: Array<{
    kind: string;
    at: number;
    text: string | null;
    stage: string | null;
    open: boolean | null;
  }>;
};

function CatchUpBody({ result }: { result: CatchUpPayload }) {
  // Nothing changed is ONE sentence. The server's summary already says it, and
  // the model's narration and an "empty list" line each said it again — three
  // statements of one fact, on the card where there was nothing else to read.
  if (result.facts.length === 0) {
    return <p className="text-xs font-medium text-foreground">{result.summary}</p>;
  }
  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-foreground">{result.summary}</p>
      {/* The prose is the model's phrasing of the facts below it. When there is
          none, the facts are the whole answer — which is why the source is only
          shown when it explains an absence rather than reporting a failure. */}
      {result.prose ? (
        <p className="text-xs leading-5 text-muted-foreground">{result.prose}</p>
      ) : null}
      <ul className="space-y-0.5">
        {result.facts.map((fact, index) => (
          <li
            key={`${fact.kind}-${fact.at}-${index}`}
            className="flex items-baseline gap-2 text-xs text-muted-foreground"
          >
            <span className="shrink-0 tabular-nums">{formatWhen(fact.at)}</span>
            <span className="min-w-0 text-foreground">{catchUpFactLine(fact)}</span>
            {fact.open ? (
              <span className="shrink-0 font-medium text-amber-700 dark:text-amber-300">
                waiting on you
              </span>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

function formatWhen(at: number): string {
  return new Date(at).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
