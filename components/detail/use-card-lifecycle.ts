import { useCallback, useState } from "react";
import { useRpc } from "@get-bb/plugin-sdk/app";
import { toast } from "sonner";
import type { rpcContract } from "../../server";
import { cardDiscardConfirmation, cardLifecycleOutcome, type CardLifecycleAction } from "../../lib/card-detail-lifecycle.mjs";

type LifecycleCard = { displayName: string; workspaceKind: string | null } | null;
type LifecycleOptions = {
  cardId: string;
  card: LifecycleCard;
  onChanged: () => void | Promise<void>;
  onClose: () => void;
};
type LifecycleResult = Parameters<typeof cardLifecycleOutcome>[1];

function reportOutcome(action: CardLifecycleAction, result: LifecycleResult) {
  const outcome = cardLifecycleOutcome(action, result);
  if (!outcome.ok) toast.error(outcome.error ?? "The action failed.");
  else toast.success(outcome.success ?? "Done.");
  return outcome;
}

async function refreshAfterReport(
  action: "retry" | "restart" | "start",
  result: LifecycleResult,
  onChanged: () => void | Promise<void>,
) {
  const outcome = reportOutcome(action, result);
  if (outcome.refresh) await onChanged();
}

function useRemovalState(cardId: string) {
  const rpc = useRpc<typeof rpcContract>();
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [discardConfirm, setDiscardConfirm] = useState<{ title: string; body: string } | null>(null);

  async function openDiscard() {
    try {
      const preview = cardDiscardConfirmation(await rpc.call("discardPreview", { cardId }));
      if (!preview.eligible) return toast.error(preview.error);
      setDiscardConfirm(preview.confirmation);
      setDiscardOpen(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not inspect the checkout.");
    }
  }
  return { archiveOpen, setArchiveOpen, deleteOpen, setDeleteOpen, restoreOpen, setRestoreOpen, discardOpen, setDiscardOpen, discardConfirm, openDiscard };
}

function useRemovalActions(cardId: string, onClose: () => void, onChanged: () => void | Promise<void>, state: ReturnType<typeof useRemovalState>) {
  const rpc = useRpc<typeof rpcContract>();
  async function doArchive() {
    state.setArchiveOpen(false);
    try {
      const outcome = reportOutcome("archive", await rpc.call("cancelCard", { cardId }));
      if (outcome.close) onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Archive failed.");
    }
  }
  async function doRestore() {
    state.setRestoreOpen(false);
    try {
      const outcome = reportOutcome("restore", await rpc.call("restoreCard", { cardId }));
      if (outcome.refresh) await onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Restore failed.");
    }
  }
  async function doDelete() {
    state.setDeleteOpen(false);
    const outcome = reportOutcome("delete", await rpc.call("deleteCard", { cardId }));
    if (outcome.close) onClose();
  }
  async function doDiscard() {
    state.setDiscardOpen(false);
    try {
      const outcome = reportOutcome("discard", await rpc.call("discardCardChanges", { cardId }));
      if (outcome.close) onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Discard failed.");
    }
  }
  return { ...state, doArchive, doDelete, doDiscard, doRestore };
}

function useWorkerResumeActions(cardId: string, onChanged: () => void | Promise<void>) {
  const rpc = useRpc<typeof rpcContract>();
  const [restarting, setRestarting] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [starting, setStarting] = useState(false);
  const [restartWorkerOpen, setRestartWorkerOpen] = useState(false);

  async function doRetry() {
    setRetrying(true);
    try {
      await refreshAfterReport("retry", await rpc.call("retryWorker", { cardId }), onChanged);
    } finally { setRetrying(false); }
  }
  async function doRestartWorker() {
    setRestartWorkerOpen(false);
    setRestarting(true);
    try {
      await refreshAfterReport("restart", await rpc.call("restartWorker", { cardId }), onChanged);
    } finally { setRestarting(false); }
  }
  async function doStart() {
    setStarting(true);
    try {
      await refreshAfterReport("start", await rpc.call("startWorker", { cardId }), onChanged);
    } finally { setStarting(false); }
  }
  return { restarting, retrying, starting, restartWorkerOpen, setRestartWorkerOpen, doRetry, doRestartWorker, doStart };
}

function useWorkspaceRecovery(cardId: string, card: LifecycleCard) {
  const rpc = useRpc<typeof rpcContract>();
  type WorkspaceRecovery = Awaited<ReturnType<typeof rpc.call<"workspaceRecovery">>>;
  const [workspaceRecovery, setWorkspaceRecovery] = useState<WorkspaceRecovery | null>(null);
  const [workspaceRecoveryLoading, setWorkspaceRecoveryLoading] = useState(false);
  const loadWorkspaceRecovery = useCallback(async () => {
    if (card?.workspaceKind !== "exploratory") return setWorkspaceRecovery(null);
    setWorkspaceRecoveryLoading(true);
    try { setWorkspaceRecovery(await rpc.call("workspaceRecovery", { cardId })); }
    catch { setWorkspaceRecovery(null); }
    finally { setWorkspaceRecoveryLoading(false); }
  }, [card?.workspaceKind, cardId, rpc]);
  return { workspaceRecovery, workspaceRecoveryLoading, loadWorkspaceRecovery };
}

export function useCardDetailLifecycle({ cardId, card, onChanged, onClose }: LifecycleOptions) {
  const recovery = useWorkspaceRecovery(cardId, card);
  const removalState = useRemovalState(cardId);
  const removal = useRemovalActions(cardId, onClose, onChanged, removalState);
  const worker = useWorkerResumeActions(cardId, onChanged);
  return { ...removal, ...worker, ...recovery };
}
