import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createCardInternal } from "../server/cards-create.ts";

// A personal project uploads through the composer, but an exploratory card is
// spawned in Stelow's own project. Without sourceProjectId BB refuses the
// attachment as "not uploaded for this project".
const preset = {
  id: "preset_1",
  provider_id: "pi",
  model_id: "model",
  reasoning_level: "medium",
  permission_mode: "auto",
  environment_kind: "project-default",
  base_branch: null,
  machine_id: null,
  instructions: "",
};

function cardDb() {
  return {
    prepare(sql) {
      return {
        get: () => sql.includes("stage_presets") ? { preset_id: "preset_1" } : undefined,
        run: () => undefined,
      };
    },
  };
}

function personalBb(home, basePath) {
  return {
    sdk: {
      projects: {
        get: async ({ projectId }) => ({
          id: projectId,
          kind: "personal",
          sources: [{ path: join(home, "personal"), hostId: "host_1", isDefault: true }],
        }),
        list: async () => [{
          id: "proj_exploratory",
          name: "Stelow exploratory work",
          sources: [{ path: basePath, hostId: "host_1" }],
        }],
        create: async () => { throw new Error("the existing exploratory project should be reused"); },
      },
      hosts: { list: async () => [{ id: "host_1", name: "test-host" }] },
    },
    realtime: { publish: () => undefined },
    storage: { kv: { set: async () => undefined } },
  };
}

function stubDeps(spawns, home) {
  const basePath = join(home, ".bb", "stelow", "exploratory");
  return {
    db: cardDb(),
    bb: personalBb(home, basePath),
    now: () => 100,
    randomId: () => "card_created",
    roundTimestamp: () => "stamp",
    seedWorkflow: async () => ({ error: null, dirHash: "hash", stateDir: ".stelow/state" }),
    researchStrategy: (id) => id === "discovery" ? { id: "discovery", label: "Discovery", skill: "research" } : null,
    exploreStage: () => null,
    researchIds: () => ["discovery"],
    exploreIds: () => [],
    defaultPreset: () => preset,
    getPreset: () => preset,
    getBandPresetId: () => "preset_1",
    getReliablePresetId: () => null,
    createCardOverride: (_cardId, base) => base,
    pinCardPreset: () => true,
    removeCardPreset: () => {},
    presetParams: (value) => ({
      providerId: value.provider_id,
      modelId: value.model_id,
      reasoningLevel: value.reasoning_level,
      permissionMode: value.permission_mode,
      environmentKind: value.environment_kind,
      machineId: value.machine_id,
      instructions: value.instructions,
    }),
    spawnInitial: async (args) => { spawns.push(args); return { id: "thread_1" }; },
    recordThread: () => undefined,
    lineage: async () => undefined,
    roundPath: (stateDir) => stateDir,
    roundFile: () => "round.md",
    ensureParent: async () => undefined,
    researchPrompt: () => "research",
    explorePrompt: () => "explore",
    describeManagedWorktree: () => false,
    recordStageEvent: () => undefined,
    comment: () => undefined,
    suggestCardName: async () => undefined,
  };
}

function makeHome() {
  const home = mkdtempSync(join(tmpdir(), "stelow-exploratory-"));
  const dataDir = join(home, ".bb");
  mkdirSync(dataDir, { recursive: true });
  writeFileSync(join(dataDir, "host-id"), "host_1", "utf8");
  return { home, dataDir };
}

function withEnv(home, dataDir, run) {
  const savedHome = process.env.HOME;
  const savedDataDir = process.env.BB_DATA_DIR;
  process.env.HOME = home;
  process.env.BB_DATA_DIR = dataDir;
  return run().finally(() => {
    if (savedHome === undefined) delete process.env.HOME; else process.env.HOME = savedHome;
    if (savedDataDir === undefined) delete process.env.BB_DATA_DIR; else process.env.BB_DATA_DIR = savedDataDir;
    rmSync(home, { recursive: true, force: true });
  });
}

test("an exploratory card points its attachments at the project they were uploaded to", async () => {
  const { home, dataDir } = makeHome();
  const spawns = [];
  const deps = stubDeps(spawns, home);
  await withEnv(home, dataDir, async () => {
    const create = createCardInternal(deps);
    const result = await create({
      projectId: "proj_personal",
      prompt: "Investigate the thing",
      attachments: [{ type: "localImage", path: "uploaded.jpg" }],
      kind: "research",
      strategies: ["discovery"],
      start: true,
    });
    assert.equal(result.threadId, "thread_1");
    assert.equal(spawns[0].projectId, "proj_exploratory");
    assert.deepEqual(spawns[0].input.find((part) => part.type === "localImage"), {
      type: "localImage",
      path: "uploaded.jpg",
      sourceProjectId: "proj_personal",
    });
  });
});
