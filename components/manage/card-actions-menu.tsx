import { useCallback, useState } from "react";
import type { RefObject } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { useDismissMenu } from "@/components/ui/use-dismiss-menu";
import { workerActionPolicy } from "../../lib/worker-action-policy.mjs";

// Card manage surface: the actions menu (policy-gated entries that always
// confirm with their blast radius) and outside / Escape dismissal with focus
// return. Destructive entries never run inline.

// Structural view of the card under management: identity, display, type,
// and the lifecycle state the action policy reads. Detail bodies pass
// their full card; assignability keeps the menu honest about what it uses.
export type ManageCardState = {
  id: string;
  displayName: string | null;
  name: string;
  projectName: string;
  kind: "research" | "explore";
  activity: string;
  status: string;
  needsAttention: boolean;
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

// The entries that END something, below the divider, so the popover itself
// stays inside its function budget.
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
  onArchive: () => void;
  onDiscard: () => void;
  onDelete: () => void;
  onRestore: () => void;
};

// The open menu: the recoverable restart plus the policy-gated destructive
// entries, separated when both families show.
function MenuPopover({ cardId, actions, onPick, ...handlers }: MenuHandlers & {
  cardId: string;
  actions: {
    showRestartFresh: boolean;
    showArchive: boolean;
    showDiscard: boolean;
    showDelete: boolean;
    showRestore: boolean;
  };
  onPick: (action: () => void) => void;
}) {
  const { showRestartFresh, showArchive, showDiscard, showDelete, showRestore } = actions;
  const showDivider = showRestartFresh && (showArchive || showDiscard || showDelete || showRestore);
  return (
    <div
      id={`card-actions-${cardId}`}
      role="group"
      aria-label="Card actions"
      className="absolute right-0 z-20 mt-1 w-56 overflow-hidden rounded-md border bg-popover p-1 text-sm shadow-md"
    >
      {showRestartFresh ? (
        <button
          type="button"
          className={`${ENTRY_TONE} flex w-full items-center gap-2 rounded px-2 py-1.5 text-left`}
          onClick={() => onPick(handlers.onRestartFresh)}
        >
          <Icon name="RotateCcw" className="size-3.5" aria-hidden />
          Restart fresh…
        </button>
      ) : null}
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

export function CardActionsMenu({ card, onRestartFresh, onArchive, onDiscard, onDelete, onRestore }: {
  card: ManageCardState;
  onRestartFresh: () => void;
  onArchive: () => void;
  onDiscard: () => void;
  onDelete: () => void;
  onRestore: () => void;
}) {
  const actions = workerActionPolicy(card, card.needsAttention);
  const [open, setOpen] = useState(false);
  const closeMenu = useCallback(() => setOpen(false), []);
  const { rootRef, triggerRef } = useDismissMenu(open, closeMenu);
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
            actions={actions}
            onPick={(action) => { setOpen(false); action(); }}
            onRestartFresh={onRestartFresh}
            onArchive={onArchive}
            onDiscard={onDiscard}
            onDelete={onDelete}
            onRestore={onRestore}
          />
        ) : null}
      </div>
    </>
  );
}
