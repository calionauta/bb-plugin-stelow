// The one read a build poll takes of its card's worker thread, and the one
// repair it applies before anyone reads the result as a live worker.
//
// It lives beside the sync rather than inside it because `build-thread-sync.ts`
// is at its file budget, and this is a seam the card states share: the
// research/explore sweep reads the same thread through the same projection
// (`server/runtime/research-track-sync.ts`), and both must agree about what a
// closed thread means. What differs between the callers is only what they do
// with the verdict, so each keeps its own branch and this module owns the read.
//
// Why a closed thread needs repairing at all: `bb.sdk.threads.get()` answers
// 200 for an archived (or deleted) thread and reports its ordinary `idle`
// status, so a poll that trusts `status` alone projects a parked worker and
// offers Resume for a thread every send is refused on. `card_g89gtmwt` sat
// that way for seven days while its worker was archived.

import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { healPresetStaleness } from "../../lib/worker-ledger.mjs";
import type { WorkerCard } from "../workers-types.js";
import { projectGoneThread } from "./thread-state-projection.js";

type Db = ReturnType<BbPluginApi["storage"]["database"]>;

export type WorkerThreadRead = {
  status: string;
  lastOutput: string | null;
};

type WorkerThreadDeps = {
  bb: BbPluginApi;
  db: Db;
  updateCard: (cardId: string, fields: Record<string, unknown>) => void;
};

/**
 * The card's worker thread, or `null` when the host has closed it.
 *
 * `null` is the repair, not a missing answer: an archived or deleted thread has
 * already been written onto the card by the time this returns, so a caller must
 * stop rather than project a worker the host will refuse. Silence about a LIVE
 * thread is not possible here — a read that throws is the caller's transport
 * fault, and it propagates.
 */
export async function readWorkerThread(
  deps: WorkerThreadDeps,
  card: WorkerCard,
): Promise<WorkerThreadRead | null> {
  const thread = await deps.bb.sdk.threads.get({ threadId: card.worker_thread_id! });
  const gone = projectGoneThread(thread as { archivedAt?: number | null; deletedAt?: number | null });
  if (gone) {
    deps.updateCard(card.id, gone);
    return null;
  }
  healPreset(deps, card, thread);
  const lastOutput = await deps.bb.sdk.threads
    .output({ threadId: card.worker_thread_id! })
    .then((result) => result.output ?? null)
    .catch(() => null);
  return { status: String(thread.status), lastOutput };
}

function healPreset(deps: WorkerThreadDeps, card: WorkerCard, thread: unknown): void {
  try {
    healPresetStaleness(
      deps.db,
      card.id,
      (thread as { createdAt?: number }).createdAt,
      card.preset_restart_pending,
    );
  } catch {
    /* staleness remains best-effort */
  }
}
