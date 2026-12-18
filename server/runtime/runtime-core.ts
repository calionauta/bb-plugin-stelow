/**
 * The runtime core: every seam a surface may reach for, built once.
 *
 * The composition root used to spell this out inline, hand-copying twenty-odd
 * arguments into every factory. Here the shared seams are constructed in
 * dependency order and handed to each surface as one object, so a new
 * surface takes what it needs instead of an argument list that can silently
 * drift from the factory's contract.
 *
 * Order is the reason this is a function and not a bag of consts: the
 * services must exist before the workers that respawn into them, the workers
 * before the checkout seam, and the checkout seam before the ask seam that
 * reads the stage through it.
 */
import { type BbPluginApi } from "@get-bb/plugin-sdk";
import { createTrackCapabilities } from "./track-capabilities.js";
import { createTrackPrompts } from "./track-prompts.js";
import { createDecisionSurface } from "./decision-surface.js";
import { createRuntimeServices } from "./runtime-services.js";
import { startRuntimeServices } from "./lifecycle-startup.js";
import { createCardLedger, randomId } from "./card-ledger.js";
import { createReadRuntime } from "./read-runtime.js";
import {
  createBriefingSurface,
  createDraftRuntime,
  createWorkerRuntime,
  type WorkerRuntimeDeps,
} from "./runtime-workers.js";
import { roundRelPath } from "./card-seams.js";
import { strategyList, strategyRounds } from "./track-projection.js";
import { stripMessageDirectives } from "./message-text.js";
import {
  resolveWorkflowStateDir,
  workflowStateDir,
} from "./workflow-state.js";
import { projectRoot } from "./root-paths.js";
import { BUILD_INFO } from "../plugin-paths.js";
import { TRACK_PROTOCOL_CLAUSES } from "./track-protocol-clauses.js";
import { createAskTimeoutSetting } from "./ask-timeout-setting.js";
import { createActionRecorder } from "./action-log-runtime.js";
import type { ActionRecorder } from "./action-log-runtime.js";

export type RuntimeCore = ReturnType<typeof createRuntimeCore>;

function startPluginUpdates(
  bb: BbPluginApi,
  db: ReturnType<BbPluginApi["storage"]["database"]>,
  now: () => number,
) {
  return startRuntimeServices({
    bb,
    db,
    now,
    installedVersion: BUILD_INFO.version,
  }).updates;
}

export function createRuntimeCore(bb: BbPluginApi) {
  const db = bb.storage.database();
  const now = () => Date.now();
  const { askTimeoutMs } = createAskTimeoutSetting(bb);
  // Runner order matters: `startPluginUpdates` opens the migration pass, and
  // the recorder must exist after it so its table is already there. The
  // recorder is built before services because every surface below receives it.
  const pluginUpdates = startPluginUpdates(bb, db, now);
  const actions: ActionRecorder = createActionRecorder({
    db,
    now,
    onFailure: (message) => bb.log.warn(message),
  });
  const ledger = createCardLedger({ db, now, actions });
  const services = createRuntimeServices({ bb, db, now, randomId, actions });
  // Track prompts carry the narrower protocol bag: ownership, completion,
  // review, draft and user-input rules only. Named once here so callers cannot
  // assemble a second, drifting copy.
  const prompts = createTrackPrompts(TRACK_PROTOCOL_CLAUSES);
  const workers = createWorkerRuntime({ bb, db, now, services, ledger, prompts, actions });
  const deps = { bb, db, now, services, ledger, prompts, actions };
  return {
    bb,
    db,
    now,
    randomId,
    askTimeoutMs,
    actions,
    ledger,
    prompts,
    pluginUpdates,
    ...services,
    ...workers,
    ...createSpawnSurfaces(deps, workers),
    ...createReadRuntime({
      ...deps,
      workerEnvironmentOf: workers.workers.workerEnvironmentOf,
    }),
    ...createDecisionAndTrackCore(bb, db, now, services),
    ...staticSeams(db),

  };
}

/** The seams with no state of their own: pure reads and paths a surface needs
 * without a factory. Collected here so the core's construction stays a list of
 * *things that are built*, in the order they must be built. */
function staticSeams(db: ReturnType<BbPluginApi["storage"]["database"]>) {
  return {
    listCards: async (input: { projectId?: string | null } = {}) => {
      const sql = "SELECT id, name, display_name, status, kind, project_id FROM cards"
        + (input.projectId ? " WHERE project_id = ? ORDER BY updated_at DESC" : " ORDER BY updated_at DESC");
      const rows = (input.projectId ? db.prepare(sql).all(input.projectId) : db.prepare(sql).all()) as Array<{
        id: string; name: string; display_name: string | null; status: string; kind: string; project_id: string;
      }>;
      return {
        cards: rows.map((row) => ({
          id: row.id, name: row.name, displayName: row.display_name ?? row.name,
          status: row.status, kind: row.kind, projectId: row.project_id,
        })),
      };
    },
    roundRelPath,
    strategyList,
    strategyRounds,
    stripMessageDirectives,
    // Unbound, so a call site that already holds the host keeps passing it.
    workflowStateDir,
    resolveWorkflowStateDir,
    projectRoot,
  };
}

/**
 * The three surfaces that spawn their own threads: drafts, briefings and gate
 * pre-reviews. They share an environment builder and a disposable spawner, so
 * they are constructed together rather than three times inline — the inline
 * version is what pushed the composition root past its function budget.
 */
function createSpawnSurfaces(
  deps: WorkerRuntimeDeps,
  workers: ReturnType<typeof createWorkerRuntime>,
) {
  const shared = { ...deps, ...workers };
  const drafting = createDraftRuntime(shared);
  // Late-bind the worker-entry title hook: workers were constructed before
  // drafting existed, so the holder waited empty until now. Same
  // fire-and-forget shape as creation (cards-create-persist.ts).
  workers.titleRefresh.request = (cardId) => {
    void drafting.suggestCardName(cardId).catch(() => undefined);
  };
  return {
    drafting,
    briefings: createBriefingSurface(shared),
  };
}

/** The decision client and the track catalog the surfaces reach for. */
function createDecisionAndTrackCore(
  bb: BbPluginApi,
  db: ReturnType<BbPluginApi["storage"]["database"]>,
  now: () => number,
  services: ReturnType<typeof createRuntimeServices>,
) {
  return {
    decision: createDecisionSurface({
      db,
      bb,
      now,
      judgeViaPreset: services.judgeViaPreset,
      presetExists: (id: string) => services.presetServer.getPresetById(id) !== null,
    }),
    trackCapabilities: createTrackCapabilities(),
  };
}
