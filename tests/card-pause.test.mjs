/**
 * Pause, asserted as behaviour rather than as prose.
 *
 * The pause half of the ticket: AC1 is what this file has to be able to fail on.
 * A pause stops the work and keeps the card — the stage survives, the worker is
 * stopped, an open question row stays open but stops being served, and the trail
 * names the stage it stopped at. The resume half (AC2, AC3) is
 * `card-pause-resume.test.mjs`; the doors that could take a card out of `paused`
 * are `card-pause-doors.test.mjs`.
 *
 * Removing the guarded line must break a test here, which is the only reason a
 * test is worth its boot: the runner below drives the real handlers with
 * injected collaborators, the pattern `runtime-card-restore.test.mjs` set.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { createCardPauseHandlers } from "../server/runtime/card-pause.ts";
import { createCardOperationsHandlers } from "../server/runtime/card-operations.ts";
import { canBulkStart } from "../lib/bulk-eligibility.mjs";
import { loadComponent, renderTree, treeText, walk } from "./helpers/render-component.mjs";
import { pauseRefusal, pauseUpdates, PAUSED_ANSWER_REFUSAL } from "../lib/card-pause.mjs";
import { CARD_STATUSES } from "../lib/card-status.mjs";
import { buildCard, harness } from "./helpers/card-pause-harness.mjs";

// --- the rules themselves ------------------------------------------------

test("paused is a real status, and it is the one pause writes", () => {
  assert.ok(CARD_STATUSES.includes("paused"), "vocabulary admits the value pause writes");
  assert.deepEqual(
    pauseUpdates(),
    { status: "paused", activity: "idle", worker_thread_id: null },
    "the pause write is status + idle + no worker, and nothing else",
  );
  assert.equal(
    Object.hasOwn(pauseUpdates(), "stage"),
    false,
    "stage is never written by a pause — that is the whole point of the feature",
  );
});

test("pause is refused where there is nothing to stop, and every refusal names an exit", () => {
  assert.match(pauseRefusal(buildCard({ status: "paused" })), /Resume it, or archive it/, "already paused offers both exits");
  assert.match(
    pauseRefusal(buildCard({ status: "paused", stage: "verification" })),
    /already paused \(at Verification\)/,
    "and quotes the label the card itself shows, not the stored slug",
  );
  assert.match(pauseRefusal(buildCard({ status: "archived" })), /Restore it first/, "a finished card names Restore");
  assert.match(pauseRefusal(buildCard({ status: "completed" })), /Restore it first/, "so does a completed one");
  assert.match(
    pauseRefusal(buildCard(), { lightweight: true }),
    /archiving it, and Restore brings back its place/,
    "a Research/Explore card names archive+restore as its stop/resume",
  );
  assert.match(
    pauseRefusal(buildCard({ worker_thread_id: null })),
    /Start it first, or archive it/,
    "a parked card names Start",
  );
  assert.equal(pauseRefusal(buildCard()), null, "a running build card can pause");
});

test("the shared answer refusal names Resume as the door", () => {
  assert.match(PAUSED_ANSWER_REFUSAL, /Resume it to continue from its stage/, "the answer door names the exit");
  assert.match(PAUSED_ANSWER_REFUSAL, /re-asks/, "and says what the new worker does with the old question");
});

// --- the handler ---------------------------------------------------------

test("AC1: a pause stops the worker, keeps the stage, and leaves no phantom question row", async () => {
  const card = buildCard();
  const { deps, calls, db } = harness({ cardValue: card });
  db.prepare(
    "INSERT INTO inbox_events (id, card_id, kind, summary, dedupe_key, occurred_at) VALUES (?, ?, ?, ?, ?, ?)",
  ).run("evt_q", "card-1", "question", "Choose one.", "question:card-1:ask_1", 100);

  const handlers = createCardPauseHandlers(deps);
  assert.deepEqual(await handlers.pauseCard({ cardId: "card-1" }), { paused: true, error: null });

  const kinds = calls.map(([kind]) => kind);
  assert.ok(kinds.includes("stop"), "the worker is stopped");
  assert.ok(kinds.indexOf("stopOwnedRuns") < kinds.indexOf("update"), "native runs stop before any card write");

  const update = calls.find(([kind]) => kind === "update");
  assert.deepEqual(update[2], { status: "paused", activity: "idle", worker_thread_id: null });
  assert.equal(Object.hasOwn(update[2], "stage"), false, "AC1: the stage is untouched by a pause");
  assert.ok(update[2].worker_thread_id === null, "and no dead thread id is left pointing at an archived thread");

  assert.match(kinds.includes("releaseClaims") ? "released" : "", /released/, "claims are released so another card can take the files");

  // The row that would otherwise send a reader to a card with no answer form.
  const row = db.prepare("SELECT resolved_at, resolved_reason FROM inbox_events WHERE id = 'evt_q'").get();
  assert.equal(row.resolved_at, 500, "the open question closes with the worker that asked it");
  assert.equal(row.resolved_reason, "paused", "and says why — not 'answered', which it was not");

  const trail = calls.find(([kind]) => kind === "comment")[5];
  assert.match(trail, /Paused at Verification/, "the trail names the stage it stopped at");
  assert.match(trail, /went quiet with it and the card offers no answer form/, "and is honest that the question is not answerable meanwhile");
  assert.doesNotMatch(trail, /No questions were open/, "a sentence that was false over exactly this card");
  assert.match(trail, /Resume in the card actions menu continues from Verification/, "the exit is named");
});

test("AC1: a pause with nothing running changes nothing", async () => {
  const { deps, calls } = harness({ cardValue: buildCard({ worker_thread_id: null }) });
  const handlers = createCardPauseHandlers(deps);
  const result = await handlers.pauseCard({ cardId: "card-1" });
  assert.equal(result.paused, false);
  assert.match(result.error, /no worker to stop/, "the refusal explains itself");
  assert.deepEqual(calls, [], "and no collaborator ran — a refusal is not a partial pause");
});

// --- the other doors into the same state ---------------------------------

test("starting or restarting a paused card is refused at the handler, not just in the UI", async () => {
  const { deps, calls } = harness({
    cardValue: buildCard({ status: "paused", worker_thread_id: null, activity: "idle" }),
  });
  const operations = createCardOperationsHandlers({
    ...deps,
    db: deps.db,
    fetchPendingAsks: async () => [],
    fetchPendingQuestions: async () => [],
    cardStageSlug: async () => "verification",
    splitRequestNudge: "nudge",
    errors: { cardNotFound: "not found", cardArchived: "archived" },
  });
  // Only the two spawn doors matter here; the rest of the façade is unused.
  for (const door of ["startWorker", "restartWorker"]) {
    const result = await operations[door]({ cardId: "card-1" });
    assert.equal(result.ok, false, `${door} must refuse a paused card`);
    assert.match(result.error, /paused — Resume it/, `${door} names the exit`);
  }
  assert.equal(
    calls.some(([kind]) => kind === "fresh"),
    false,
    "no spawn happened through any door — the RPC and the CLI reach the same handler",
  );
});

test("bulk Start skips a paused card with a reason that names Resume", () => {
  assert.deepEqual(
    canBulkStart({ status: "paused", activity: "idle", worker_thread_id: null }),
    { ok: false, reason: "paused — resume it" },
    "the bulk bar cannot start a card a person stopped",
  );
});

// --- the hero, rendered --------------------------------------------------
//
// The reviewer's own evidence for the hero defect was the rendered tree, not the
// source: `StartAction` hid for `workerThreadId` and a pause CLEARS it, so a
// paused card matched the never-started branch and was told it was "parked in
// Bucket" while carrying a Start button that spawns the worker it had stopped.
// A regex pin would not have caught that and does not keep it caught.
test("a paused card's hero offers Resume and nothing else", () => {
  const DetailHeroActions = loadComponent(
    "components/detail/detail-hero-actions.tsx",
    "DetailHeroActions",
    {
      "@/components/ui/button": { Button: (props) => ({ type: "button", props, children: props.children }) },
      "../graph/agent-graph-action": { GraphNudge: () => null },
      "../worker-history/worker-history": { OpenThreadButton: () => null },
      "./detail-hero": { HeroErrorNote: () => null },
    },
  );
  const card = {
    activity: "idle",
    status: "paused",
    workerThreadId: null,
    lastError: null,
  };
  const tree = renderTree(DetailHeroActions({
    card,
    heroKind: "paused",
    pending: false,
    preset: { stale: false, providerId: "p", modelId: "m" },
    state: { starting: false, retrying: false, restarting: false, pausing: false, resuming: false },
    continuation: "continuing from Verification",
    onStart: async () => {},
    onPause: () => {},
    onResume: () => {},
    onRetry: async () => {},
    onRestart: () => {},
  }));

  const text = treeText(tree);
  assert.doesNotMatch(text, /parked in Bucket/, "a paused card is not parked — it stopped on purpose");
  assert.doesNotMatch(text, /Not started/, "and it is certainly not never-started");
  assert.doesNotMatch(text, />Start</, "Start is not offered next to Resume");

  const labels = [];
  walk(tree, (node) => {
    if (node?.type === "button") labels.push(node.children.map((child) => String(child)).join(""));
  });
  assert.deepEqual(labels, ["Resume"], "one primary action per card state");
});

// --- the fourth spawn door -----------------------------------------------
//
// Restart fresh rewrites the stage to `triage` and replaces the worker, so on a
// paused card it is worse than the other three doors: it opens a worker nobody
// resumed AND destroys the stage AC1/AC2 promise to keep. It was reachable —
// the card actions menu renders "Reclassify workflow…" on a paused card.
test("Restart fresh refuses a paused card and never seeds", async () => {
  const { createCardReseed } = await import("../server/runtime/card-reseed.ts");
  const { schema } = await import("./helpers/card-pause-harness.mjs");
  const calls = [];
  const reseed = createCardReseed({
    db: schema(),
    bb: { realtime: { publish: () => {} } },
    now: () => 500,
    getCard: () => buildCard({ status: "paused", stage: "verification", worker_thread_id: null, activity: "idle" }),
    cardWorkspace: async () => ({ path: "/tmp/card-1", hostId: "host-1" }),
    workflowStateDir: async () => null,
    readStateConfig: async () => null,
    seedWorkflow: async () => {
      calls.push("seed");
      return { error: null };
    },
    getPresetById: () => null,
    pinCardPreset: () => true,
    recordThread: () => calls.push("record"),
    replacePrepared: async () => {
      calls.push("spawn");
      return { id: "thr_new" };
    },
    lineage: async () => {},
    taskTracking: async () => {},
    refreshUnsettledTitle: async () => {},
    protocols: {
      cardOwnerRules: "", neverSeed: "", cliEquivalents: "", reconProtocol: "",
      draftProtocol: "", turnDiscipline: "", commitStyle: "", commandFailureRule: "",
      interfacePick: "", doneProtocol: "", splitProtocol: "", userInputContract: "",
      workflowIntro: "", workflowSkills: "",
    },
    errors: { cardNotFound: "not found", cardArchived: "archived", workspaceUnavailable: "unavailable" },
  });

  const result = await reseed({ cardId: "card-1" });
  assert.equal(result.reseeded, false, "no reseed happened");
  assert.match(result.error, /paused — Resume it to continue from its stage/, "the refusal names the exit");
  assert.deepEqual(calls, [], "nothing was seeded and nothing spawned");
});

// --- a pause must refuse while a publish is in flight ---------------------
//
// The ticket names this as a must-refuse: "a worker that is mid-publish". The
// worker is not the only thing using the checkout — a `Stelow push` terminal can
// be mid-`git push` against the directory the trail says was kept — so stopping
// the worker and writing a clean-stop trail over it is a half-pause. The
// publication panel already treats a running push as "Check result instead of
// starting another"; pause has to refuse for the same reason.
test("a pause is refused while the card's checkout has a push running, and nothing stops", async () => {
  const { deps, calls } = harness({
    cardValue: buildCard(),
    environmentId: "env_card_1",
    livePush: { id: "term_push" },
  });
  const handlers = createCardPauseHandlers(deps);
  const result = await handlers.pauseCard({ cardId: "card-1" });

  assert.equal(result.paused, false, "the half-pause the ticket forbids");
  assert.match(result.error, /A push is running/, "and says what is happening");
  assert.match(result.error, /Wait for it to finish/, "naming the exit that keeps the card");
  assert.match(result.error, /Archive the card/, "and the one that ends it anyway");
  assert.deepEqual(
    calls.map(([kind]) => kind),
    ["livePushShell"],
    "no run stopped, no worker stopped, no card written — a refusal is not a partial pause",
  );
});

test("a pause reads the push state of the card's own checkout, and a failed read falls through to the pause", async () => {
  // The environment read is what makes the check about THIS card rather than the
  // host: no environment means no checkout to be pushing from, so there is
  // nothing to refuse.
  const noEnv = harness({ cardValue: buildCard(), environmentId: null, livePush: { id: "t" } });
  assert.equal((await createCardPauseHandlers(noEnv.deps).pauseCard({ cardId: "card-1" })).paused, true);
  assert.equal(
    noEnv.calls.some(([kind]) => kind === "livePushShell"),
    false,
    "no environment, no push to ask about",
  );

  // An unreadable push state is UNKNOWN, and UNKNOWN does not refuse: a failed
  // read says the host could not answer, not that something is pushing, so it
  // falls through to the pause on purpose. Only a shell actually seen running
  // refuses it — treating "cannot read" as "busy" would let a broken host SDK
  // make Pause unusable forever. The catch is what keeps the read failure from
  // blowing the pause up as well.
  const broken = harness({ cardValue: buildCard(), environmentId: "env_card_1", livePush: null });
  broken.deps.livePushShell = async () => {
    throw new Error("terminals unavailable");
  };
  assert.equal((await createCardPauseHandlers(broken.deps).pauseCard({ cardId: "card-1" })).paused, true);
});
