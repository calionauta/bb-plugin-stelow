import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { WORK_SETTLED_CARD_STATUSES } from "../../lib/card-terminal.mjs";
import { sweepEventSeverity } from "../../lib/inbox-events.mjs";
import type { ActionRecorder } from "./action-log-runtime.js";

type Db = ReturnType<BbPluginApi["storage"]["database"]>;
const RECONCILE_MS = 45_000;
export type Scheduler = {
  setInterval: typeof setInterval;
  clearInterval: typeof clearInterval;
};

type ReconcilerDeps = {
  db: Db;
  bb: BbPluginApi;
  syncThreadState: (cardId: string) => Promise<void>;
  maybeBumpSeverity: () => Promise<void>;
  now: () => number;
  onError: (phase: string, error: unknown) => void;
  scheduler?: Scheduler;
  /** The flight recorder; absent means "no log", never "no tick". */
  actions?: ActionRecorder;
};

const LIVE_CARD_WHERE = `worker_thread_id IS NOT NULL AND status NOT IN (${WORK_SETTLED_CARD_STATUSES.map(() => "?").join(",")})`;

function reconcileLiveCards(deps: ReconcilerDeps): void {
  const rows = deps.db.prepare(
    `SELECT id FROM cards WHERE ${LIVE_CARD_WHERE}`,
  ).all(...WORK_SETTLED_CARD_STATUSES) as Array<{ id: string }>;
  for (const row of rows) {
    void deps.syncThreadState(row.id);
  }
}

/** Age escalation for rows no live sync will revisit, completed included. */
function sweepInboxAging(deps: ReconcilerDeps): void {
  try {
    if (sweepEventSeverity(deps.db, { nowMs: deps.now() }) > 0) {
      deps.bb.realtime.publish("inbox-changed", { aged: true });
    }
  } catch (error) {
    deps.onError("sweep inbox aging", error);
  }
}

export function startReconciler(deps: ReconcilerDeps) {
  const scheduler = deps.scheduler ?? { setInterval, clearInterval };
  const tick = () => runTick(deps);
  const timer = scheduler.setInterval(tick, RECONCILE_MS);
  return { tick, dispose: () => scheduler.clearInterval(timer) };
}

function runTick(deps: ReconcilerDeps) {
  if (!(deps.db as { open?: boolean }).open) return;
  const started = deps.now();
  const failed: string[] = [];
  const phases: Record<string, number> = {};
  const phase = (name: string, run: () => void) => {
    const phaseStarted = deps.now();
    try {
      run();
    } catch (error) {
      failed.push(name);
      deps.onError(name, error);
    } finally {
      phases[name] = Math.max(0, deps.now() - phaseStarted);
    }
  };
  phase("reconcile live cards", () => reconcileLiveCards(deps));
  void deps.maybeBumpSeverity();
  phase("sweep inbox aging", () => sweepInboxAging(deps));
  deps.actions?.record({
    kind: "card.tick",
    outcome: failed.length === 0 ? "ok" : "partial",
    cause: "card.tick",
    durationMs: deps.now() - started,
    detail: { ...(failed.length > 0 ? { failed } : {}), phases },
  });
}
