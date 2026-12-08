import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { FiltersBar } from "../board/board-filters";
import { SelectModeToggle } from "../board/select-mode-toggle";
import { ViewToggle } from "../board/board-view-toggle";
import { INTENT_LABEL } from "../detail/card-detail-route";
import {
  BUILD_BOARD_COLUMN_LABELS,
  BUILD_BOARD_VISIBLE_COLUMNS,
} from "../../lib/workflow-vocabulary.mjs";
import type { BuildPanelState } from "./build-panel-types";

/**
 * The board's control strip: filters, the door to selection, the view toggle.
 *
 * One row by design — a reader who came to look at the board finds everything
 * that narrows or rearranges it in the same place. `SelectModeToggle` sits
 * between the two because it narrows nothing: it arms an action, and the bar it
 * arms appears at the bottom of the viewport.
 *
 * Extracted from `build-panel-view.tsx` when the select mode added its own
 * control there: the panel file was at its line budget before, and this strip is
 * a self-contained row with its own option lists.
 *
 * It sits directly above the columns, below the usage lines. Those lines describe
 * the track; this row changes what the board shows, so a reader reaching for a
 * filter finds it where they reach for the board rather than up among the header's
 * actions.
 */
const INTENT_OPTIONS = [
  { value: "all", label: "All types" },
  ...Object.entries(INTENT_LABEL).map(([value, label]) => ({ value, label })),
];
const STATUS_OPTIONS = [
  { value: "all", label: "Any status" },
  ...BUILD_BOARD_VISIBLE_COLUMNS.map((column) => ({
    value: column,
    label: BUILD_BOARD_COLUMN_LABELS[column] ?? column,
  })),
];
const ACTIVITY_OPTIONS = [
  { value: "all", label: "Any activity" },
  { value: "idle", label: "idle" },
  { value: "running", label: "running" },
  { value: "awaiting-answer", label: "awaiting-answer" },
  { value: "error", label: "error" },
];

/**
 * The board's size control: one button, two labels.
 *
 * Expanded is a mode the reader asks for and leaves the same way — `Restore` is the
 * same control saying what it does next, which is how the view toggle and the select
 * mode beside it already behave. A second `Close`/`Collapse` control would be a second
 * thing to find in a row that deliberately holds only what narrows or rearranges.
 */
function BoardExpandToggle({ expanded, onToggle }: {
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      onClick={onToggle}
      aria-pressed={expanded}
      title={expanded ? "Restore the board's normal size" : "Expand the board to fill the viewport"}
      className={[
        "min-h-11 shrink-0 cursor-pointer gap-1.5 px-2 text-xs font-medium",
        expanded ? "text-primary" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
      ].join(" ")}
    >
      <Icon name={expanded ? "Minimize2" : "Maximize2"} className="h-4 w-4" aria-hidden />
      {expanded ? "Restore" : "Expand"}
    </Button>
  );
}

export function BuildControlStrip({ state, onAttention, expanded, onToggleExpanded }: {
  state: BuildPanelState;
  onAttention: () => void;
  expanded: boolean;
  onToggleExpanded: () => void;
}) {
  return (
    // Expanded, this row is the only way back, so it sticks to the top of the zone — which
    // is then the scroll container — while the columns move under it.
    <div
      className={`flex flex-wrap items-start gap-2 border-b pb-3${expanded ? " sticky top-0 z-10 bg-background" : ""}`}
    >
      <div className="min-w-0 flex-1">
        <FiltersBar
          projects={state.projects}
          stageOptions={[...state.stageOptions]}
          filterProjectIds={state.projectIds}
          filterStages={state.stages}
          filterIntents={state.intents}
          filterStatuses={state.statuses}
          filterActivities={state.activities}
          intentOptions={INTENT_OPTIONS}
          statusOptions={STATUS_OPTIONS}
          activityOptions={ACTIVITY_OPTIONS}
          filterAttention={state.attention}
          onProjectToggle={state.toggleProject}
          onStageToggle={state.toggleStage}
          onIntentToggle={state.toggleIntent}
          onStatusToggle={state.toggleStatus}
          onActivityToggle={state.toggleActivity}
          onAttention={onAttention}
          onReset={state.reset}
        />
      </div>
      <SelectModeToggle
        active={state.selectMode}
        count={state.selectedIds.size}
        onEnter={state.enterSelectMode}
        onExit={state.exitSelectMode}
      />
      <ViewToggle
        view={state.viewMode}
        track="build"
        onChange={state.setViewMode}
        label="Build cards view"
      />
      <BoardExpandToggle expanded={expanded} onToggle={onToggleExpanded} />
    </div>
  );
}
