import { useEffect, useState, type ReactNode } from "react";

import { BuildControlStrip } from "./build-control-strip";
import type { BuildPanelState } from "./build-panel-types";

/**
 * The expanded board, and the way out of it.
 *
 * The strip and the surface are one box here because expanding has to carry the strip: a
 * full-screen board whose filters and `Restore` stayed behind in the page header is a
 * board the reader cannot leave. That is also why the strip is the last row before the
 * columns and below every usage line — it narrows and rearranges the board it sits on, so
 * it belongs against that board rather than up with the header's actions.
 */
const BOARD_ZONE_CLASS = "space-y-4";

/** Near-full viewport, and only while the reader is in the mode. `fixed` because the
 * header and the usage lines above are what stop the four columns fitting at once;
 * `z-30` deliberately sits UNDER dialogs and drawers (`z-50`), so a confirmation opened
 * from the expanded board still lands on top of it. */
const BOARD_EXPANDED_CLASS =
  "fixed inset-0 z-30 flex flex-col gap-3 overflow-y-auto bg-background "
  + "p-3 sm:p-4 md:p-6";

/** Whether the board is expanded, and the one control that changes it.
 *
 * Component state, never `lib/panel-storage.mjs`: a remembered full-screen board greets
 * the next visit in a size nobody asked for, and the only way out of it is a control the
 * reader has to find.
 *
 * `Esc` restores, as it does for the select mode two controls away — except while that
 * mode is armed, because there Escape clears a selection the reader cannot get back and
 * this only changes a size. One key, one mode at a time. */
export function useExpandedBoard(escapeOwned: boolean) {
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    if (!expanded || escapeOwned) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // Whatever is on top owns the key first, the same rule the select mode applies. The
      // filters popover marks itself `role="dialog"` and binds its own Escape, and so does
      // a delete-all confirm opened from a column header — using the filters while the
      // board is expanded is the main reason to expand, so without this the Escape meant
      // for "close the popover" would also collapse the board under it.
      if (document.querySelector('[role="dialog"]') !== null) return;
      event.preventDefault();
      setExpanded(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [expanded, escapeOwned]);
  return { expanded, toggleExpanded: () => setExpanded((open) => !open) };
}

export function BuildBoardZone({ state, expanded, onToggleExpanded, children }: {
  state: BuildPanelState;
  expanded: boolean;
  onToggleExpanded: () => void;
  children: ReactNode;
}) {
  return (
    <div
      data-testid="build-board-zone"
      className={expanded ? BOARD_EXPANDED_CLASS : BOARD_ZONE_CLASS}
    >
      <BuildControlStrip
        state={state}
        onAttention={() => state.setAttention(true)}
        expanded={expanded}
        onToggleExpanded={onToggleExpanded}
      />
      {children}
    </div>
  );
}
