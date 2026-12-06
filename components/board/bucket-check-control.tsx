import { useMemo, useState } from "react";
import { useBbContext, useRpc } from "@get-bb/plugin-sdk/app";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { TEXT_META } from "../../lib/design-tokens";
import {
  triageButtonLabel,
  triageRunLine,
  type TriageRunState,
} from "../../lib/bucket-triage-run.mjs";
import type { BucketTriageView } from "./bucket-triage-flags";
import type { rpcContract } from "../../server";

/**
 * The bucket check's button and its last-run line, plus the state behind them.
 *
 * A module of its own rather than three more members of the gallery: the gallery
 * renders a pile, and this decides what a check may claim — a different job with
 * a different failure mode. The gallery was already at its file budget when the
 * check was added, and the answer to that is a seam, never a compressed one.
 */

/**
 * The check, in the modal's header beside the order control.
 *
 * It is a button rather than a timer for a measured reason: the sweep forks
 * `git grep` and `git log` once per quoted string, which is cheap on demand and
 * a background load a reader never asked for on a clock. Pressing it is the only
 * thing that runs it, so the last-run line below always describes a check the
 * reader asked for — and a modal that has never been checked says exactly that
 * instead of looking clean.
 *
 * The verdicts are held by the hook, not in each tile: one sweep answers the
 * whole bucket, and a per-tile fetch would run it once per card.
 */
export function BucketCheckControl({ run, onRun }: { run: TriageRunState; onRun: () => void }) {
  const running = run.state === "running";
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <Button
        className="min-h-11 cursor-pointer"
        variant="outline"
        onClick={onRun}
        disabled={running}
        title="Compare the bucket's requests with each other and with master — read-only, no model call"
      >
        <Icon name="Search" className="h-4 w-4" aria-hidden />
        {triageButtonLabel(run)}
      </Button>
      <p className={`m-0 ${TEXT_META}`}>{triageRunLine(run)}</p>
    </div>
  );
}

/**
 * The check's state and its two seams: the RPC and the project it reads.
 *
 * The project comes from the panel's context rather than from a prop, the way
 * the Build panel itself reads it: this modal is opened from three call sites
 * (the Build header, the bucket group, the hill piles) and threading one value
 * through all of them would be three chances to pass the wrong one. `null` is
 * honest when no project is open — the duplicate half still runs, because it
 * reads the cards, and the string half reports that it could not search.
 */
export type BucketTriageState = ReturnType<typeof useBucketTriage>;

export function useBucketTriage() {
  const rpc = useRpc<typeof rpcContract>();
  const { projectId } = useBbContext();
  const [run, setRun] = useState<TriageRunState>({ state: "never" });
  const [verdicts, setVerdicts] = useState<Record<string, BucketTriageView>>({});
  const runCheck = useMemo(() => async () => {
    setRun({ state: "running" });
    try {
      const result = await rpc.call("bucketTriage", { projectId: projectId ?? null });
      if ("error" in result && typeof (result as { error?: unknown }).error === "string") {
        setRun({ state: "failed", message: String((result as { error: string }).error) });
        return;
      }
      setVerdicts(result.verdicts as Record<string, BucketTriageView>);
      setRun({
        state: "done",
        summary: result.summary,
        undecidable: result.undecidable,
        unavailable: result.unavailable,
      });
    } catch (error) {
      // A failed check must never look like a clean one: the tiles keep nothing
      // and the header line says the check failed, in the error's own words.
      setRun({ state: "failed", message: error instanceof Error ? error.message : String(error) });
    }
  }, [projectId, rpc]);
  return { run, verdicts, runCheck };
}
