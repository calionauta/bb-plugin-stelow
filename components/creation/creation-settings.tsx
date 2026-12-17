import { Button } from "@/components/ui/button";

export type ResearchStrategyOption = { id: string; label: string; skill: string; blurb: string; emoji: string; keywords: string[] };

// Persistent submit-failure alert for the create dialogs. A toast alone
// fades; this stays until the next submit or reopen, and the throw that
// preserves the composer draft (the SDK clears it only on resolve) keeps
// the dialog open so the cause can be fixed and retried in place.
export function CreateCardAlert({ message }: { message: string }) {
  return (
    <div role="alert" className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs leading-5">
      <span aria-hidden className="text-amber-600 dark:text-amber-400">⚠</span>
      <div>
        <p className="font-medium text-foreground">Couldn’t start this card</p>
        <p className="text-muted-foreground">{message} Nothing was lost — fix it above and submit again.</p>
      </div>
    </div>
  );
}

// Agent configuration as its own block (not inline muted text): which
// agent runs, with a Configure entry point. Shared by the track creation
// dialogs so it reads as one configuration.
export function AgentConfigBox({ lines, onConfigure }: { lines: string[]; onConfigure: () => void }) {
  return (
    <div className="min-w-0 rounded-md border bg-muted/30 px-3 py-2">
      <div className="flex min-w-0 items-center justify-between gap-2">
        <span className="min-w-0 truncate text-xs font-medium text-foreground">Agent configuration</span>
        <Button size="sm" variant="outline" className="shrink-0" onClick={onConfigure}>Configure presets</Button>
      </div>
      <ul className="mt-0.5 min-w-0 space-y-0.5">
        {lines.map((line) => (
          <li key={line} className="break-words text-xs text-muted-foreground">{line}</li>
        ))}
      </ul>
    </div>
  );
}
