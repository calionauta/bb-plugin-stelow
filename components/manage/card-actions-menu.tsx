import { useCallback, useEffect, useState } from "react";
import type { RefObject } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { useDismissMenu } from "@/components/ui/use-dismiss-menu";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { workerActionPolicy } from "../../lib/worker-action-policy.mjs";
import { canReclassifyWorkflow } from "../../lib/workflow-intent-policy.mjs";

// Card manage surface: the actions menu (policy-gated entries that always
// confirm with their blast radius), the reclassify dialog, and outside /
// Escape dismissal with focus return. Destructive entries never run inline.

// Structural view of the card under management: identity, display, type,
// and the lifecycle state the action policy reads. Detail bodies pass
// their full card; assignability keeps the menu honest about what it uses.
export type ManageCardState = {
  id: string;
  intent: string;
  displayName: string | null;
  name: string;
  projectName: string;
  kind: string;
  stage: string;
  activity: string;
  status: string;
  needsAttention: boolean;
  /**
   * The card's live worker, in the UI's own spelling.
   *
   * `workerActionPolicy` gates Pause on it, and reading the row's snake_case
   * field here made that gate answer false for every card the menu ever saw.
   */
  workerThreadId: string | null;
};

// Dismiss-anywhere for popovers: an outside press or Escape closes and returns
// focus to the trigger. The hook now lives in `components/ui/use-dismiss-menu.ts`
// so the board's run-failure popover shares ONE owner of the listener contract —
// see that file for the outside-press focus defect it fixed while moving.

// One entry's classes, written where the census can read them. The raw-button
// debt guard measures the TEXT INSIDE each button tag, so a class string held
// in a shared constant reads to it as a button with no touch height and no
// cursor — the guard would report debt this file does not have. Only the tone
// stays a constant; the geometry is repeated in the tag, which is the price of
// the guard being able to see it.
const ENTRY_TONE = "hover:bg-state-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary";
const ENTRY_DESTRUCTIVE_TONE = "text-destructive hover:bg-destructive/10 focus-visible:outline "
  + "focus-visible:outline-2 focus-visible:outline-primary";

// Pause and Resume are one family and sit ABOVE the destructive divider: they
// stop and continue work, they never end or destroy it. Extracted so the
// popover stays inside its function budget now that it carries two more entries.
function PauseEntries({ showPause, showResume, onPause, onResume }: {
  showPause: boolean;
  showResume: boolean;
  onPause: () => void;
  onResume: () => void;
}) {
  return (
    <>
      {showPause ? (
        <button
          type="button"
          className={"flex min-h-11 w-full cursor-pointer items-center rounded-sm px-2 text-left " + ENTRY_TONE}
          onClick={onPause}
        >Pause card…</button>
      ) : null}
      {showResume ? (
        <button
          type="button"
          className={"flex min-h-11 w-full cursor-pointer items-center rounded-sm px-2 text-left " + ENTRY_TONE}
          onClick={onResume}
        >Resume card…</button>
      ) : null}
    </>
  );
}

// The menu's own recovery entries, above the pause family: they restart the
// workflow rather than stopping or ending it. Extracted for the same reason as
// the other two families — one budgeted function per family.
function RecoveryEntries({ canReclassify, showRestartFresh, onPick, onReclassify, onRestartFresh }: {
  canReclassify: boolean;
  showRestartFresh: boolean;
  onPick: (action: () => void) => void;
  onReclassify: () => void;
  onRestartFresh: () => void;
}) {
  return (
    <>
      {canReclassify ? (
        <button
          type="button"
          className={"flex min-h-11 w-full cursor-pointer items-center rounded-sm px-2 text-left " + ENTRY_TONE}
          onClick={() => onPick(onReclassify)}
        >Reclassify workflow…</button>
      ) : null}
      {showRestartFresh ? (
        <button
          type="button"
          className={"flex min-h-11 w-full cursor-pointer items-center rounded-sm px-2 text-left " + ENTRY_TONE}
          onClick={() => onPick(onRestartFresh)}
        >Restart fresh…</button>
      ) : null}
    </>
  );
}

// The entries that END something, below the divider. Extracted with PauseEntries
// so the popover itself stays inside its function budget.
function DestructiveEntries({ actions, onPick, onArchive, onDiscard, onDelete, onRestore }: {
  actions: { showArchive: boolean; showDiscard: boolean; showDelete: boolean; showRestore: boolean };
  onPick: (action: () => void) => void;
  onArchive: () => void;
  onDiscard: () => void;
  onDelete: () => void;
  onRestore: () => void;
}) {
  return (
    <>
      {actions.showArchive ? (
        <button
          type="button"
          className={"flex min-h-11 w-full cursor-pointer items-center rounded-sm px-2 text-left " + ENTRY_DESTRUCTIVE_TONE}
          onClick={() => onPick(onArchive)}
        >Archive card…</button>
      ) : null}
      {actions.showDiscard ? (
        <button
          type="button"
          className={"flex min-h-11 w-full cursor-pointer items-center rounded-sm px-2 text-left " + ENTRY_DESTRUCTIVE_TONE}
          onClick={() => onPick(onDiscard)}
        >Discard work…</button>
      ) : null}
      {actions.showRestore ? (
        <button
          type="button"
          className={"flex min-h-11 w-full cursor-pointer items-center rounded-sm px-2 text-left " + ENTRY_TONE}
          onClick={() => onPick(onRestore)}
        >Restore from archive…</button>
      ) : null}
      {actions.showDelete ? (
        <button
          type="button"
          className={"flex min-h-11 w-full cursor-pointer items-center rounded-sm px-2 text-left " + ENTRY_DESTRUCTIVE_TONE}
          onClick={() => onPick(onDelete)}
        >Delete permanently…</button>
      ) : null}
    </>
  );
}

/** The menu's entries as one handler group: every entry closes over a
 *  callback, and only the families change. */
type MenuHandlers = {
  onRestartFresh: () => void;
  onPause: () => void;
  onResume: () => void;
  onArchive: () => void;
  onDiscard: () => void;
  onDelete: () => void;
  onRestore: () => void;
};

// The open menu: reclassify plus the policy-gated destructive entries,
// separated when both families show.
function MenuPopover({ cardId, canReclassify, actions, onPick, onReclassify, ...handlers }: MenuHandlers & {
  cardId: string;
  canReclassify: boolean;
  actions: {
    showRestartFresh: boolean;
    showPause: boolean;
    showResume: boolean;
    showArchive: boolean;
    showDiscard: boolean;
    showDelete: boolean;
    showRestore: boolean;
  };
  onPick: (action: () => void) => void;
  onReclassify: () => void;
}) {
  const { showRestartFresh, showPause, showResume, showArchive, showDiscard, showDelete, showRestore } = actions;
  const showDivider = (canReclassify || showRestartFresh || showPause || showResume)
    && (showArchive || showDiscard || showDelete || showRestore);
  return (
    <div
      id={`card-actions-${cardId}`}
      role="group"
      aria-label="Card actions"
      className="absolute right-0 z-20 mt-1 w-56 overflow-hidden rounded-md border bg-popover p-1 text-sm shadow-md"
    >
      <RecoveryEntries
        canReclassify={canReclassify}
        showRestartFresh={showRestartFresh}
        onPick={onPick}
        onReclassify={onReclassify}
        onRestartFresh={handlers.onRestartFresh}
      />
      <PauseEntries
        showPause={showPause}
        showResume={showResume}
        onPause={() => onPick(handlers.onPause)}
        onResume={() => onPick(handlers.onResume)}
      />
      {showDivider ? <div className="my-1 border-t" /> : null}
      <DestructiveEntries
        actions={actions}
        onPick={onPick}
        onArchive={handlers.onArchive}
        onDiscard={handlers.onDiscard}
        onDelete={handlers.onDelete}
        onRestore={handlers.onRestore}
      />
    </div>
  );
}

// Reclassify dialog: pick a new workflow type and restart from triage.
// Comments and history stay as the record; route, stages, and plan reset.
// The select resets to the card's intent on every open.
function ReclassifyDialog({ open, onOpenChange, intent, onReclassify }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  intent: string;
  onReclassify: (intent: string) => Promise<boolean>;
}) {
  const [nextIntent, setNextIntent] = useState(intent);
  const [reclassifying, setReclassifying] = useState(false);
  // Reset on every open (the menu resets it on the opening click): a
  // cancelled pick never leaks into the next open, and a changed card
  // intent never rewrites a selection mid-dialog.
  useEffect(() => { if (open) setNextIntent(intent); }, [open]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reclassify and restart from triage?</DialogTitle>
          <DialogDescription>
            This starts a fresh worker from triage on the selected workflow type. Existing comments and history stay as the record of the previous attempt; its route, pending stages, and plan are recalculated.
          </DialogDescription>
        </DialogHeader>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">Workflow type</span>
          <select value={nextIntent} onChange={(event) => setNextIntent(event.target.value)} className="h-10 rounded-md border bg-background px-2 text-sm">
            <option value="new-product">New product</option>
            <option value="feature">Feature</option>
            <option value="bugfix">Bug fix</option>
            <option value="refactor">Refactor</option>
            <option value="investigate">Investigate</option>
            <option value="unknown">Unknown intent</option>
          </select>
        </label>
        <DialogFooter>
          <DialogClose asChild><Button variant="outline" disabled={reclassifying}>Cancel</Button></DialogClose>
          <Button disabled={reclassifying || nextIntent === intent} onClick={() => {
            setReclassifying(true);
            void onReclassify(nextIntent).then((restarted) => { if (restarted) onOpenChange(false); }).finally(() => setReclassifying(false));
          }}>{reclassifying ? "Restarting…" : "Reclassify & restart"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// The menu trigger, alone: it is the one control on a card that is always
// rendered, and keeping it out of CardActionsMenu keeps that function to the
// state machine it actually owns.
function MenuTrigger({ cardId, open, onToggle, triggerRef }: {
  cardId: string;
  open: boolean;
  onToggle: () => void;
  triggerRef: RefObject<HTMLButtonElement | null>;
}) {
  return (
    <Button
      ref={triggerRef}
      size="icon"
      variant="ghost"
      aria-label="Card actions"
      aria-expanded={open}
      aria-controls={`card-actions-${cardId}`}
      title="Card actions"
      onClick={onToggle}
      className="min-h-11 min-w-11"
    >
      <Icon name="MoreHorizontal" className="h-4 w-4" aria-hidden />
    </Button>
  );
}

export function CardActionsMenu({ card, onRestartFresh, onPause, onResume, onArchive, onDiscard, onDelete, onRestore, onReclassify }: {
  card: ManageCardState;
  onRestartFresh: () => void;
  onPause: () => void;
  onResume: () => void;
  onArchive: () => void;
  onDiscard: () => void;
  onDelete: () => void;
  onRestore: () => void;
  onReclassify: (intent: string) => Promise<boolean>;
}) {
  const actions = workerActionPolicy(card, card.needsAttention);
  const [open, setOpen] = useState(false);
  const [reclassifyOpen, setReclassifyOpen] = useState(false);
  const closeMenu = useCallback(() => setOpen(false), []);
  const { rootRef, triggerRef } = useDismissMenu(open, closeMenu);
  const canReclassify = canReclassifyWorkflow(card);
  return (
    <>
      <div ref={rootRef} className="relative shrink-0">
        <MenuTrigger
          cardId={card.id}
          open={open}
          onToggle={() => setOpen((value) => !value)}
          triggerRef={triggerRef}
        />
        {open ? (
          <MenuPopover
            cardId={card.id}
            canReclassify={canReclassify}
            actions={actions}
            onPick={(action) => { setOpen(false); action(); }}
            onRestartFresh={onRestartFresh}
            onPause={onPause}
            onResume={onResume}
            onArchive={onArchive}
            onDiscard={onDiscard}
            onDelete={onDelete}
            onRestore={onRestore}
            onReclassify={() => { setOpen(false); setReclassifyOpen(true); }}
          />
        ) : null}
      </div>
      <ReclassifyDialog open={reclassifyOpen} onOpenChange={setReclassifyOpen} intent={card.intent} onReclassify={onReclassify} />
    </>
  );
}
