import type { ResearchStrategyOption } from "./creation-settings";
import { Button } from "../ui/button";

// The plan strip: the one line that answers "in what order", "how many are
// left", and "what did Stelow do" — and the home of the suggestion button.
// It is a RENDERING of the ordered selection the dialog owns, never a second
// store, so the list and the strip cannot disagree.
export type PlanStripProps = {
  picks: string[];
  catalog: ResearchStrategyOption[];
  cap: number;
  onRemove: (id: string) => void;
  onSuggest: () => void;
  suggestBusy: boolean;
  suggestNote: string | null;
  suggestDisabledReason: string | null;
  disabled?: boolean;
};

function labelOf(catalog: ResearchStrategyOption[], id: string): { label: string; emoji: string } {
  const entry = catalog.find((row) => row.id === id);
  return { label: entry?.label ?? id, emoji: entry?.emoji ?? "•" };
}

/** One ordered entry: its rank, its name, and the one-click way out. */
function PlanEntry({ id, index, catalog, onRemove, disabled }: {
  id: string; index: number; catalog: ResearchStrategyOption[];
  onRemove: (id: string) => void; disabled: boolean;
}) {
  const { label, emoji } = labelOf(catalog, id);
  return (
    <li className="flex min-w-0 items-center gap-1 rounded-full border bg-background px-2">
      <span aria-hidden className="text-xs">{emoji}</span>
      <span className="max-w-40 truncate text-xs font-medium text-foreground">
        <span className="text-muted-foreground">{index + 1}. </span>
        {label}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => onRemove(id)}
        disabled={disabled}
        aria-label={`Remove ${label} from the plan`}
        className="min-h-11 min-w-11 shrink-0 rounded-full text-muted-foreground"
      >
        ×
      </Button>
    </li>
  );
}

/** The suggestion button plus whatever the last attempt has to say. */
function SuggestRow({ onSuggest, suggestBusy, suggestNote, suggestDisabledReason, remaining, disabled }: {
  onSuggest: () => void; suggestBusy: boolean; suggestNote: string | null;
  suggestDisabledReason: string | null; remaining: number; disabled: boolean;
}) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onSuggest}
        disabled={disabled || suggestBusy || suggestDisabledReason !== null}
        title={suggestDisabledReason ?? undefined}
        className="min-h-11 gap-1.5 text-xs"
      >
        <span aria-hidden>✦</span>
        {suggestBusy ? "Reading your request…" : "Let Stelow choose"}
      </Button>
      {suggestNote ? (
        <span className="min-w-0 text-xs text-muted-foreground" aria-live="polite">{suggestNote}</span>
      ) : suggestDisabledReason ? (
        <span className="min-w-0 text-xs text-muted-foreground">{suggestDisabledReason}</span>
      ) : remaining > 0 ? (
        <span className="text-xs text-muted-foreground">
          {remaining} more {remaining === 1 ? "slot" : "slots"} left
        </span>
      ) : null}
    </div>
  );
}

export function PlanStrip({
  picks, catalog, cap, onRemove, onSuggest, suggestBusy, suggestNote,
  suggestDisabledReason, disabled = false,
}: PlanStripProps) {
  const remaining = Math.max(0, cap - picks.length);
  return (
    <div className="grid min-w-0 gap-1.5 rounded-md border bg-muted/30 px-3 py-2">
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <span className="text-xs font-medium text-foreground">Plan {picks.length} of {cap}</span>
        {picks.length === 0 ? (
          <span className="text-xs text-muted-foreground">
            Pick up to {cap} strategies — they run in the order you pick them.
          </span>
        ) : (
          <ul className="flex min-w-0 flex-wrap items-center gap-1.5">
            {picks.map((id, index) => (
              <PlanEntry
                key={id}
                id={id}
                index={index}
                catalog={catalog}
                onRemove={onRemove}
                disabled={disabled}
              />
            ))}
          </ul>
        )}
      </div>
      <SuggestRow
        onSuggest={onSuggest}
        suggestBusy={suggestBusy}
        suggestNote={suggestNote}
        suggestDisabledReason={suggestDisabledReason}
        remaining={remaining}
        disabled={disabled}
      />
    </div>
  );
}
