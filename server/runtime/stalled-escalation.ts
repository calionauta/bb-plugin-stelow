/**
 * Age escalation for a live card's open attention rows: stalled pauses and the
 * severity tiers refresh from the same clock. Advisory only.
 */
import { type BbPluginApi } from "@get-bb/plugin-sdk";
import {
  refreshEventSeverity,
  refreshStalledPaused,
} from "../../lib/inbox-events.mjs";
import type { WorkerCard } from "../workers-types.js";

type Db = ReturnType<BbPluginApi["storage"]["database"]>;

export type StalledEscalationDeps = {
  bb: BbPluginApi;
  db: Db;
  getCard: (cardId: string) => WorkerCard | undefined;
  now: () => number;
};

function escalateIfStalled(
  deps: StalledEscalationDeps,
  cardId: string,
): void {
  const fresh = deps.getCard(cardId);
  if (!fresh || fresh.activity !== "idle") return;
  try {
    const touched =
      refreshStalledPaused(deps.db, { cardId, nowMs: deps.now() }) +
      refreshEventSeverity(deps.db, { cardId, nowMs: deps.now() });
    if (touched > 0) deps.bb.realtime.publish("inbox-changed", { cardId });
  } catch {
    /* advisory only */
  }
}

export function createStalledEscalation(deps: StalledEscalationDeps) {
  return { escalateIfStalled: escalateIfStalled.bind(null, deps) };
}
