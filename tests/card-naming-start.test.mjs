import assert from "node:assert/strict";
import test from "node:test";
import { heuristicDisplayName } from "../lib/draft-burst.mjs";
import { cardTitle, fallbackTitle, needsNaming } from "../lib/card-naming.mjs";
import { createWorkers } from "../server/workers.ts";
import { workerTestDb } from "./helpers/worker-test-db.mjs";

test("heuristic-still title needs naming", () => {
  const prompt = "Fix the login redirect after SSO timeout handling";
  assert.equal(needsNaming({ displayName: heuristicDisplayName(prompt, "fix-the-login"), name: "fix-the-login", prompt }), true);
});

test("human-renamed title does not need naming", () => {
  assert.equal(needsNaming({ displayName: "SSO redirect fix", name: "fix-the-login", prompt: "Fix the login redirect after SSO timeout handling" }), false);
});

test("empty prompt falls back to slug and still counts as unsettled", () => {
  assert.equal(needsNaming({ displayName: "stelow", name: "stelow", prompt: "" }), true);
  assert.equal(needsNaming({ displayName: "stelow", name: "stelow", prompt: "   " }), true);
});

test("truncated heuristic title still matches", () => {
  const prompt = "word ".repeat(40).trim();
  const expected = heuristicDisplayName(prompt, "slug");
  assert.ok(expected.length <= 60);
  assert.equal(needsNaming({ displayName: expected, name: "slug", prompt }), true);
  assert.equal(needsNaming({ displayName: `${expected} extra`, name: "slug", prompt }), false);
});

test("empty or missing title never counts as unsettled", () => {
  assert.equal(needsNaming({ displayName: "", name: "slug", prompt: "Something" }), false);
  assert.equal(needsNaming({ displayName: null, name: "slug", prompt: "Something" }), false);
  assert.equal(needsNaming(), false);
  assert.equal(needsNaming(null), false);
});

test("a card without its prompt cannot claim a title", () => {
  // `needsNaming` decides by comparing the value against
  // `heuristicDisplayName(prompt, name)`. With no prompt the comparison has
  // nothing to match and answers "settled" — so the heuristic came back as a
  // real title, which is the defect this module exists to remove.
  const displayName = "# Bucket: select many cards, act on them,";
  const name = "bucket-select-many-cards-act-on-them-filter";
  assert.deepEqual(
    cardTitle({ displayName, name }),
    { text: fallbackTitle({ displayName }), absent: true },
    "with no prompt there is nothing to compare, so the value is reported absent — and printed as the cut of what "
      + "the card does carry, not as a title",
  );
  assert.equal(
    cardTitle({
      displayName,
      name,
      prompt: "# Bucket: select many cards, act on them, and filter them",
    }).absent,
    true,
    "and with the prompt, the heuristic is still the heuristic",
  );
  assert.equal(
    cardTitle({ displayName: "Bucket modal alignment", name, prompt: "Bucket: select many cards" }).text,
    "Bucket modal alignment",
    "a real title is provable once the prompt is there, and prints as itself",
  );
});

test("prompt edit moves a heuristic title with it", () => {
  const before = "Fix the login redirect";
  const after = "Fix the login redirect after SSO timeout handling";
  const stale = heuristicDisplayName(before, "fix-the-login");
  assert.equal(needsNaming({ displayName: stale, name: "fix-the-login", prompt: after }), false);
  assert.equal(needsNaming({ displayName: heuristicDisplayName(after, "fix-the-login"), name: "fix-the-login", prompt: after }), true);
});

const startPreset = {
  id: "preset-a",
  name: "Primary",
  provider_id: "pi",
  model_id: "bifrost/harness-coding",
  reasoning_level: "medium",
  permission_mode: "full",
  environment_kind: "project-default",
  base_branch: null,
  machine_id: null,
  instructions: "",
  providerId: "pi",
  modelId: "bifrost/harness-coding",
  reasoningLevel: "medium",
  permissionMode: "full",
  environmentKind: "project-default",
  baseBranch: null,
  machineId: null,
};

function startCardFixture({ displayName, prompt }) {
  return {
    id: "card-1",
    project_id: "project-1",
    name: "fix-the-login-redirect",
    display_name: displayName,
    prompt,
    intent: "feature",
    status: "draft",
    stage: "triage",
    activity: "idle",
    worker_thread_id: null,
    worker_preset_id: startPreset.id,
    preset_restart_pending: 0,
    dir_hash: "hash-1",
    auto_continue_count: 0,
    auto_continue_stage: null,
    spawn_retry_count: 0,
    spawn_retry_thread: null,
    attachments: "[]",
    workspace_kind: "project",
    workspace_path: null,
    workspace_host_id: null,
    kind: "research",
    research_strategy: null,
    research_strategies: null,
    explore_stage: null,
    last_error: null,
    last_assistant_text: null,
    last_idle_at: null,
    environment_label: "Project source",
    created_at: 1,
    updated_at: 1,
  };
}

function startBbStub() {
  return {
    sdk: {
      threads: {
        spawn: async () => ({ id: "thread-new", environmentId: "env-ready" }),
        archive: async () => {},
        stop: async () => {},
        get: async () => ({ environmentId: "env-ready" }),
        list: async () => [],
        events: { list: async () => [] },
      },
      environments: { get: async () => ({ id: "env-ready", status: "ready", path: "/repo" }) },
      files: { write: async () => ({}) },
    },
    realtime: { publish: () => {} },
  };
}

function startHarness({ displayName, prompt, withRefresh = true }) {
  const db = workerTestDb();
  const fired = [];
  const calls = [];
  const current = startCardFixture({ displayName, prompt });
  const bb = startBbStub();
  const workers = createWorkers({
    db,
    bb,
    now: () => 100,
    getCard: () => current,
    updateCard: (cardId, fields) => calls.push(["updateCard", cardId, fields]),
    comment: () => {},
    getPreset: () => startPreset,
    getReliablePreset: () => startPreset,
    presetParams: (value) => value,
    prepareRespawn: async () => ({ prompt: "Continue", projectPath: "/repo", workspace: { path: "/repo", hostId: "host-a" } }),
    resetAutoContinue: () => ({ count: 0, stage: null }),
    ...(withRefresh ? { titleRefresh: { request: (cardId) => void fired.push(cardId) } } : {}),
    errors: { cardNotFound: "Card not found.", cardArchived: "This card is archived.", presetNotFound: "Preset not found." },
  });
  return { db, workers, fired, current };
}

test("Start fires the title hook once for a heuristic title", async () => {
  const prompt = "Fix the login redirect after SSO timeout handling";
  const { db, workers, fired } = startHarness({
    displayName: heuristicDisplayName(prompt, "fix-the-login-redirect"),
    prompt,
  });
  const result = await workers.fresh("card-1", "start");
  assert.deepEqual(result, { ok: true, error: null });
  assert.deepEqual(fired, ["card-1"]);
  workers.dispose();
  db.close();
});

test("Start does not fire the title hook for a human-renamed card", async () => {
  const { db, workers, fired } = startHarness({ displayName: "SSO redirect fix", prompt: "Fix the login redirect after SSO timeout handling" });
  const result = await workers.fresh("card-1", "start");
  assert.deepEqual(result, { ok: true, error: null });
  assert.deepEqual(fired, []);
  workers.dispose();
  db.close();
});

test("Start without a bound hook behaves as before", async () => {
  const prompt = "Fix the login redirect after SSO timeout handling";
  const { db, workers } = startHarness({
    displayName: heuristicDisplayName(prompt, "fix-the-login-redirect"),
    prompt,
    withRefresh: false,
  });
  const result = await workers.fresh("card-1", "start");
  assert.deepEqual(result, { ok: true, error: null });
  workers.dispose();
  db.close();
});

test("a restart fires the title hook too, so a refused burst is attempted again", async () => {
  // The cards this ticket is about were created while no generation preset was
  // designated. Their burst was refused (`spawn_failed`, and not retryable),
  // and Start — the only site that ever re-asked — is a door a bucket card
  // never goes through. A restart is one: the human restarts the card, and by
  // then a generation preset may exist. Before this case the condition was
  // `reason === "start"`, so such a card kept its heuristic title for good.
  const prompt = "Fix the login redirect after SSO timeout handling";
  const { db, workers, fired } = startHarness({
    displayName: heuristicDisplayName(prompt, "fix-the-login-redirect"),
    prompt,
  });
  const result = await workers.fresh("card-1", "restart");
  assert.deepEqual(result, { ok: true, error: null });
  assert.deepEqual(fired, ["card-1"], "a restart is a naming opportunity like Start");
  workers.dispose();
  db.close();
});

test("an automatic retry does not carry the title hook", async () => {
  // A retry loop is not a person opening the card: naming must not ride it, or
  // a card whose worker keeps dying spends one burst per attempt.
  const prompt = "Fix the login redirect after SSO timeout handling";
  const { db, workers, fired } = startHarness({
    displayName: heuristicDisplayName(prompt, "fix-the-login-redirect"),
    prompt,
  });
  const result = await workers.fresh("card-1", "restart", { automatic: true });
  assert.deepEqual(result, { ok: true, error: null });
  assert.deepEqual(fired, []);
  workers.dispose();
  db.close();
});

test("a restart never renames a human-set title", async () => {
  const { db, workers, fired } = startHarness({ displayName: "SSO redirect fix", prompt: "Fix the login redirect after SSO timeout handling" });
  const result = await workers.fresh("card-1", "restart");
  assert.deepEqual(result, { ok: true, error: null });
  assert.deepEqual(fired, [], "the widened trigger asks the same predicate, so a rename still wins");
  workers.dispose();
  db.close();
});

test("concurrent bursts for one card spawn a single title thread", async () => {
  const { createTitleBurst } = await import("../server/title-burst.ts");
  let releaseWait = () => {};
  const waited = new Promise((resolve) => { releaseWait = resolve; });
  const spawns = [];
  const titles = [];
  const card = {
    id: "card-9",
    project_id: "project-1",
    prompt: "Fix the login redirect after SSO timeout handling",
    kind: "research",
    display_name: "Fix login",
    name: "fix-the-login",
  };
  const suggestCardName = createTitleBurst({
    getCard: () => card,
    isArchivedCard: () => false,
    resolveGenerationPreset: () => ({ preset: { id: "p", name: "P" }, source: null }),
    presetParams: () => ({}),
    spawnTitle: async () => { spawns.push(card.id); return { id: "thread-t" }; },
    stopThread: async () => {},
    comment: () => {},
    publish: () => {},
    readOutput: async () => "A good title here",
    waitForThread: async () => { await waited; return { status: "idle", timedOut: false }; },
    writeTitle: (cardId, name) => titles.push([cardId, name]),
    log: () => {},
  });
  const first = suggestCardName(card.id);
  const second = suggestCardName(card.id);
  releaseWait();
  await Promise.all([first, second]);
  assert.equal(spawns.length, 1, "the second trigger while a burst is in flight spawns nothing");
  assert.deepEqual(titles, [[card.id, "A good title here"]]);
});
