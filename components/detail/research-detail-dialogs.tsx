import { useEffect, useState } from "react";
import { useRpc } from "@get-bb/plugin-sdk/app";
import { toast } from "sonner";
import { StrategyPicker } from "@/components/creation/strategy-picker";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ResearchStrategyOption } from "@/components/creation/creation-settings";
import type { rpcContract } from "../../server";

export type ResearchIndexState = {
  found: boolean;
  indexPath: string | null;
  content: string | null;
  truncated: boolean;
  opportunities: Array<{ id: string; title: string; checked: boolean; group: string | null }>;
  rounds: Array<{
    n: number;
    strategyId: string;
    label: string;
    emoji: string;
    at: string;
    status: "ready" | "pending" | "missing";
    missing: string[];
    substeps: Array<{ slug: string; status: "ready" | "missing" | "invalid" | "needs-depth" }>;
    files: Array<{ display: string; path: string; absolutePath: string; hostId: string; generatedAt: string }>;
  }>;
  error: string | null;
};

type ResearchRpc = ReturnType<typeof useRpc<typeof rpcContract>>;

type StrategyRunDialogProps = {
  open: boolean;
  onOpenChange: (next: boolean) => void;
  cardId: string;
  strategies: ResearchStrategyOption[];
  runIds: string[];
  onStarted: () => void;
};

function openedStrategy(current: string | null, strategies: ResearchStrategyOption[], runIds: string[]) {
  return current ?? strategies.find((entry) => !runIds.includes(entry.id))?.id ?? strategies[0]?.id ?? null;
}

async function confirmStrategyRun(rpc: ResearchRpc, props: StrategyRunDialogProps, active: ResearchStrategyOption) {
  const result = await rpc.call("runResearchStrategy", { cardId: props.cardId, strategy: active.id });
  if (!result.ok) {
    toast.error(result.error ?? "Could not start the strategy round.");
    return;
  }
  toast.success(`Started a ${active.label} research round. Results will be added to this card.`);
  props.onOpenChange(false);
  props.onStarted();
}

// Composite research runs one additional strategy round against the same
// request. Rounds append to the index rather than forming a parallel batch.
export function StrategyRunDialog(props: StrategyRunDialogProps) {
  const rpc = useRpc<typeof rpcContract>();
  const [picked, setPicked] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!props.open) return;
    setBusy(false);
    setPicked((current) => openedStrategy(current, props.strategies, props.runIds));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.open]);
  const active = props.strategies.find((entry) => entry.id === picked) ?? null;

  async function confirm() {
    if (!active) return;
    setBusy(true);
    try {
      await confirmStrategyRun(rpc, props, active);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-1rem)] max-w-[calc(100vw-1rem)] overflow-hidden sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Explore another strategy</DialogTitle>
          <DialogDescription>A fresh worker applies another approach to the same request. Its findings are added without overwriting existing results.</DialogDescription>
        </DialogHeader>
        <StrategyPicker strategies={props.strategies} value={picked} onChange={setPicked} runIds={props.runIds} groupName="research-strategy-round" disabled={busy} />
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost" disabled={busy}>Cancel</Button>
          </DialogClose>
          <Button onClick={() => void confirm()} disabled={busy || !active}>{busy ? "Starting…" : active ? `Run ${active.label}` : "Pick a strategy"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
