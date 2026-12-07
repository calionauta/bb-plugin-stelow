import type { ResearchStrategyOption } from "./creation-settings";
import { PlanStrip } from "./plan-strip";
import { StrategyPicker } from "./strategy-picker";
import { RESEARCH_PLAN_CAP } from "../../lib/research-plan.mjs";

/**
 * The strategy block of the creation dialog, in one component so the single
 * (Explore) and ordered-multi (Research) models share every pixel around them.
 * The plan strip is Research's; the picker is both tracks'.
 */
export type StrategiesSectionProps = {
  catalog: ResearchStrategyOption[];
  selection: string | null;
  onSelection: (id: string) => void;
  picks: string[];
  onTogglePick: (id: string) => void;
  onSuggest: () => void;
  suggestBusy: boolean;
  suggestNote: string | null;
  suggestDraftReady: boolean;
  selectionAttention: number;
  group: string;
  noun?: string;
  legend?: string;
  title: string;
  multiple: boolean;
};

export function StrategiesSection({
  catalog, selection, onSelection, picks, onTogglePick, onSuggest, suggestBusy,
  suggestNote, suggestDraftReady, selectionAttention, group, noun, legend, title, multiple,
}: StrategiesSectionProps) {
  return (
    <div className="grid gap-1.5">
      <span className="text-xs font-medium text-foreground">{title}</span>
      {multiple ? (
        <PlanStrip
          picks={picks}
          catalog={catalog}
          cap={RESEARCH_PLAN_CAP}
          onRemove={onTogglePick}
          onSuggest={onSuggest}
          suggestBusy={suggestBusy}
          suggestNote={suggestNote}
          suggestDisabledReason={suggestDraftReady ? null : "Write what you want to research first"}
        />
      ) : null}
      <StrategyPicker
        strategies={catalog}
        value={selection}
        onChange={onSelection}
        values={picks}
        multiple={multiple}
        onToggle={onTogglePick}
        cap={RESEARCH_PLAN_CAP}
        groupName={group}
        attentionSignal={selectionAttention}
        noun={noun}
        legend={legend}
      />
    </div>
  );
}
