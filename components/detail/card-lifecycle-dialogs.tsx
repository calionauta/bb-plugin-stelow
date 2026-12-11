import { ConfirmActionDialog } from "../manage/confirm-action-dialog";
import type { useCardDetailLifecycle } from "./use-card-lifecycle";

type CardLifecycleState = ReturnType<typeof useCardDetailLifecycle>;

const DELETE_DESCRIPTION = [
  "Removes the card, its comments and its history — cannot be recovered.",
  "Code changes in Git checkouts are kept: committed and uncommitted work survives the delete.",
].join(" ");

const RESTORE_DESCRIPTION = [
  "Returns this archived card with a fresh worker.",
  "Pending questions and errors return; nothing else moves.",
].join(" ");

/**
 * The confirm dialogs for the lifecycle actions every card shares: Archive,
 * Delete, Discard and Restore. The worker-restart, repair, recovery-audit and
 * promote dialogs belonged to the Build track and left with it — the remaining
 * tracks have no stage to reseed and no checkout to promote.
 */
function RemovalConfirmDialogs({ state, cardStage }: { state: CardLifecycleState; cardStage: string | null }) {
  return (
    <>
      <ConfirmActionDialog
        open={state.archiveOpen}
        onOpenChange={state.setArchiveOpen}
        title="Archive this card?"
        description="Moves this card to Archived. If its worker is active, Stelow stops it. Comments and history are preserved."
        confirmLabel="Archive card"
        confirmTone="destructive"
        onConfirm={state.doArchive}
      />
      <ConfirmActionDialog
        open={state.deleteOpen}
        onOpenChange={state.setDeleteOpen}
        title="Delete this card permanently?"
        description={DELETE_DESCRIPTION}
        confirmLabel="Delete"
        confirmTone="destructive"
        onConfirm={state.doDelete}
      />
      <ConfirmActionDialog
        open={state.discardOpen}
        onOpenChange={state.setDiscardOpen}
        title={state.discardConfirm?.title ?? "Discard this card’s work?"}
        description={state.discardConfirm?.body ?? ""}
        confirmLabel="Discard work"
        confirmTone="destructive"
        onConfirm={state.doDiscard}
      />
      <ConfirmActionDialog
        open={state.restoreOpen}
        onOpenChange={state.setRestoreOpen}
        title="Restore this archived card?"
        description={cardStage ? `Returns this card to ${cardStage} with a fresh worker. ${RESTORE_DESCRIPTION}` : RESTORE_DESCRIPTION}
        confirmLabel="Restore card"
        confirmTone="default"
        onConfirm={state.doRestore}
      />
    </>
  );
}

export function CardLifecycleDialogs(
  { state, cardStage }: {
    state: CardLifecycleState;
    /** The card's stage, named in the Restore dialog's description. */
    cardStage: string | null;
  },
) {
  return <RemovalConfirmDialogs state={state} cardStage={cardStage} />;
}
