import assert from "node:assert/strict";
import test from "node:test";
import { retryExecutionRun } from "../server/execution-lifecycle-retry.ts";
import { createExecutionRun } from "../lib/execution-run-ledger.mjs";
import { stageLabel } from "../lib/workflow-vocabulary.mjs";
import { executionRunDb } from "./helpers/execution-run-harness.mjs";
import { findElementByType, loadComponent, renderTree, treeText, walk } from "./helpers/render-component.mjs";
import { runFailureSentence } from "../lib/run-failure.mjs";

/**
 * The door in the failed-run hold.
 *
 * The advance preflight refuses to leave a stage whose newest run failed, and
 * the refusal it returns says "Retry run to try it again". This module is what
 * makes that sentence true: without it, the gate is a trap, and a trap with a
 * button on it somewhere else is still a trap.
 *
 * The refusals here are the interesting part. A retry that quietly did the
 * wrong thing — retried a stage the card has left, retried a run that is still
 * working, retried a card that is archived — would either rewrite history or
 * leave the reader pressing a button that changes nothing.
 */

const card = (overrides = {}) => ({
  id: "card_1",
  project_id: "project_1",
  name: "Useful",
  display_name: null,
  prompt: "Build it",
  intent: "feature",
  status: "in-progress",
  stage: "scope",
  activity: "running",
  worker_thread_id: "thread_1",
  worker_preset_id: null,
  preset_restart_pending: 0,
  dir_hash: null,
  auto_continue_count: null,
  auto_continue_stage: null,
  spawn_retry_count: null,
  spawn_retry_thread: null,
  attachments: "[]",
  workspace_kind: "project",
  workspace_path: null,
  workspace_host_id: null,
  kind: "build",
  research_strategy: null,
  research_strategies: null,
  explore_stage: null,
  last_error: null,
  last_assistant_text: null,
  last_idle_at: null,
  environment_label: null,
  created_at: 1,
  updated_at: 2,
  ...overrides,
});

function seed(db, { id = "exec_1", stage = "scope", status = "failed", recipe = "scope-map" } = {}) {
  createExecutionRun(db, {
    id,
    cardId: "card_1",
    projectId: "project_1",
    recipeId: recipe,
    stage,
    sourceHash: "hash",
    sourceText: "source",
    argsText: "{}",
    adapter: "bb-workflows",
    workspaceId: "/project",
    artifactRoot: `/project/.stelow/runs/${id}`,
    originThreadId: "thread_1",
  });
  if (status !== "queued") {
    db.prepare("UPDATE execution_runs SET normalized_status = ? WHERE id = ?").run(status, id);
  }
}

function deps(db, current, options = {}) {
  const comments = [];
  const started = [];
  const published = [];
  return {
    calls: comments,
    started,
    published,
    db,
    getCard: () => current,
    logComment: (cardId, targetId, body) => comments.push([cardId, targetId, body]),
    publishCard: (cardId) => published.push(cardId),
    native: {
      startNativeStageForCard: async (c, recipeId, context, expectedStage) => {
        started.push({ recipeId, stage: expectedStage, prompt: context.prompt });
        return options.launchError
          ? { ok: false, run: null, error: options.launchError }
          : { ok: true, run: { id: "exec_new", runId: "wfr_new" }, error: null };
      },
    },
  };
}

test("a failed run retries at the card's current stage", async () => {
  const db = executionRunDb("card_1");
  seed(db);
  const d = deps(db, card());
  const result = await retryExecutionRun(d, "exec_1");
  assert.equal(result.ok, true);
  assert.equal(result.runId, "exec_new");
  assert.deepEqual(d.started, [{ recipeId: "scope-map", stage: "scope", prompt: "Build it" }]);
});

test("the retry is recorded on the card, naming the run it replaces", async () => {
  // Every destructive or background operation leaves an openable record: a bare
  // toast tells a reader nothing they can find again an hour later.
  const db = executionRunDb("card_1");
  seed(db);
  const d = deps(db, card(), []);
  await retryExecutionRun(d, "exec_1");
  const comment = d.calls.find(([, targetId]) => targetId === "exec_new");
  assert.ok(comment, "the retry is traceable from the card");
  assert.match(comment[2], /Retrying the scope-map run that failed/);
  assert.match(comment[2], /exec_1/, "and it names the run it is replacing");
  assert.deepEqual(d.published, ["card_1"], "and the card is republished, so the list repaints");
});

test("a card a stage ahead of its run refuses to retry it, and launches nothing", async () => {
  // This is the test that makes `card.stage` and `run.stage` distinguishable at
  // all. When they AGREE — which is the only time a retry proceeds — swapping
  // one for the other is unobservable, so a suite that only ever retries a
  // matching pair cannot tell which one the launch reads. Here they differ, the
  // retry must be refused, and NOTHING may be launched: a guard that refuses in
  // the message but still dispatches would re-run an old stage's recipe over
  // work the card has since done.
  const db = executionRunDb("card_1");
  seed(db, { id: "exec_1", stage: "critique", recipe: "plan-critique" });

  const ahead = deps(db, card({ stage: "execution" }));
  const refused = await retryExecutionRun(ahead, "exec_1");
  assert.equal(refused.ok, false, "a card a stage ahead of the run must not retry it");
  assert.deepEqual(ahead.started, [], "and must not have launched anything");

  // And the matching case, so the suite still covers the happy path with a
  // stage that is NOT the fixture default.
  const parked = deps(db, card({ stage: "critique" }));
  const result = await retryExecutionRun(parked, "exec_1");
  assert.equal(result.ok, true, "a card parked on the run's stage may retry it");
  assert.deepEqual(
    parked.started,
    [{ recipeId: "plan-critique", stage: "critique", prompt: "Build it" }],
  );
});

test("a state is named in the reader's words, never the raw enum", async () => {
  // Every other fixture here uses `running` and `succeeded`, which are spelled
  // IDENTICALLY in the label map — so returning the raw enum passed every one of
  // them. `needs_input` is the only status whose label differs from its value,
  // and it is the one that matters most: it is the state where a person is being
  // asked something, and `needs_input` is not a phrase anyone reads.
  const db = executionRunDb("card_1");
  seed(db, { id: "exec_1", status: "failed" });
  db.prepare("UPDATE execution_runs SET normalized_status='needs_input' WHERE id='exec_1'").run();
  const result = await retryExecutionRun(deps(db, card()), "exec_1");
  assert.equal(result.ok, false);
  assert.doesNotMatch(result.error, /needs_input/, "the raw enum never reaches the reader");
  assert.match(result.error, /waiting on a decision/, "and the reader gets words instead");
});

test("a run from a stage the card has left is refused, and says how to reach it", async () => {
  // The trap this closes: a card advanced after a failure, the reader finds the
  // old failed row weeks later and presses Retry. Re-running that recipe would
  // write the old stage's artifacts over work the card has since done.
  const db = executionRunDb("card_1");
  seed(db, { stage: "critique" });
  const result = await retryExecutionRun(deps(db, card({ stage: "execution" }), []), "exec_1");
  assert.equal(result.ok, false);
  // Derived, not written out: a catalog rename is not a regression, and the
  // thing that must never appear here is the stored slug.
  assert.match(result.error, new RegExp(`belongs to ${stageLabel("critique")}`, "i"));
  assert.match(result.error, new RegExp(`card is at ${stageLabel("execution")}`, "i"));
  assert.doesNotMatch(result.error, /\bexecution\b(?![ -])/i, "and never the raw stage id");
  assert.match(result.error, /reopen/i, "and it names the way to get there");
});

test("an archived card's runs cannot be retried", async () => {
  const db = executionRunDb("card_1");
  seed(db);
  const result = await retryExecutionRun(
    deps(db, card({ status: "archived" }), []),
    "exec_1",
  );
  assert.equal(result.ok, false);
  assert.match(result.error, /archived/i);
});

test("a launch refusal is reported, not swallowed", async () => {
  // A retry the server declines leaves the card exactly where it was. Returning
  // ok:true there would tell the reader the hold released when it did not.
  const db = executionRunDb("card_1");
  seed(db);
  const result = await retryExecutionRun(
    deps(db, card(), { launchError: "This card already owns an active execution run." }),
    "exec_1",
  );
  assert.equal(result.ok, false);
  assert.match(result.error, /already owns an active execution run/);
});

test("a run that does not exist is refused plainly", async () => {
  const db = executionRunDb("card_1");
  const result = await retryExecutionRun(deps(db, card(), []), "exec_missing");
  assert.equal(result.ok, false);
  assert.match(result.error, /not found/i);
});

// ---------------------------------------------------------------------------
// The door, drawn where the failure is.
//
// A retry the reader has to go looking for is a retry that does not happen: the
// run's own details are a disclosure, so a reason — and any control that lived
// beside it — was one click away from the row that said "Failed". card_r1u468bh
// is the receipt: a verification run that produced no report and a cancelled
// audit run, both of which the page rendered as a label, and the human asking
// "shouldn't they run again?"
//
// These are rendered claims, through the real RunActions and the real section:
// the sentence is on the row, the row's own retry is beside it, and there is
// exactly one of them.
// ---------------------------------------------------------------------------

const run = (patch) => ({
  id: "exec_1",
  recipeId: "recipe-1",
  stage: "execution",
  normalizedStatus: "failed",
  errorCode: "the recipe exited 1",
  startedAt: 100,
  ...patch,
});

/** A stateless hook runtime: the row's own open state lives behind useState. */
const reactStub = {
  useState: (initial) => [typeof initial === "function" ? initial() : initial, () => {}],
  useCallback: (fn) => fn,
  useEffect: () => {},
};

function renderSection({ stage = "execution", runs, blockingRunId = null }) {
  const Section = loadComponent("components/detail/execution-runs-section.tsx", "ExecutionRunsSection", {
    react: reactStub,
    clsx: { clsx: (...values) => values.filter(Boolean).join(" "), default: (...values) => values.filter(Boolean).join(" ") },
    "tailwind-merge": { twMerge: (...values) => values.filter(Boolean).join(" ") },
    "@get-bb/plugin-sdk/app": { useBbNavigate: () => () => {} },
    "../app-support/navigation": { goToExecutionRun: () => {} },
    "../disclosure": {
      DisclosureSection: ({ children, open }) => ({ type: "section", props: { open }, children }),
      DisclosureChevron: () => ({ type: "chevron", props: {}, children: [] }),
    },
    "../../lib/execution-deep-link.mjs": { executionRunRowId: (id) => `execution-run-${id}` },
    "./execution-run-detail": { ExecutionRunDetail: () => ({ type: "run-detail", props: {}, children: [] }) },
    "../../lib/execution-run-presentation.mjs": { liveProgressNote: () => "" },
    "../../lib/execution-run-ledger.mjs": { runStatusLabel: (status) => status },
    "../../lib/workflow-vocabulary.mjs": { stageLabel: (value) => value },
  });
  return Section({
    card: { id: "card_1", kind: "build", stage },
    runs,
    focusRunId: null,
    stoppingRunId: null,
    retryingRunId: null,
    blockingRunId,
    onCancel: () => {},
    onRetry: () => {},
  });
}

/** The tree the reader would get, then the single searchable text of it. */
const shownText = (tree) => treeText(renderTree(tree));

function retryButtons(tree) {
  let count = 0;
  walk(renderTree(tree), (node) => {
    if (node.type === "button" && node.children?.[0] === "Retry run") count += 1;
  });
  return count;
}

test("a stopped run is stated at its row, with its details still closed", () => {
  const stopped = run({ errorCode: "the recipe exited 1" });
  const tree = renderSection({ runs: [stopped], blockingRunId: stopped.id });
  assert.ok(
    shownText(tree).includes(runFailureSentence(stopped)),
    "the row carries the sentence itself — not a status label the reader has to interpret",
  );
  assert.equal(findElementByType(renderTree(tree), "run-detail"), null, "and it is visible with the run's own disclosure shut");
});

test("the retry is offered once, on the row whose failure is shown", () => {
  const blocking = run({ id: "exec_1" });
  const older = run({ id: "exec_0", stage: "scope", normalizedStatus: "cancelled", errorCode: "user-cancelled" });
  assert.equal(retryButtons(renderSection({ runs: [blocking], blockingRunId: blocking.id })), 1);
  // Two stopped runs, one door: a second retry entry point is two spells of one
  // rule, and the copy that drifts is the one a reader presses. The older run is
  // history — it stopped at a stage the card has left — so it is shown and not
  // offered.
  assert.equal(
    retryButtons(renderSection({ runs: [blocking, older], blockingRunId: blocking.id })),
    1,
    "a list of stopped runs still offers exactly one retry, on the row that can use it",
  );
});

test("a stage that failed, was retried and failed again still has one door", () => {
  // The ticket's own story, and the shape the first round missed: two stopped
  // runs at ONE stage, both calling retry for it. The newest is the run the gate
  // reads, so the door is there and nowhere else.
  const again = run({ id: "exec_2", startedAt: 200 });
  const first = run({ id: "exec_1", startedAt: 100 });
  const tree = renderSection({ runs: [again, first] });
  assert.equal(retryButtons(tree), 1, "one stage, one door — not one per failed attempt");
  assert.ok(shownText(tree).includes(runFailureSentence(first)), "the attempt it replaced is still stated");
});

test("a failed row offers no door while its retry is running", () => {
  // `startNativeStageForCard` refuses a card that already owns an active run, so
  // this button would only ever produce a refusal toast — on screen straight
  // after the press that started the run it refuses.
  const failed = run({ id: "exec_1", startedAt: 100 });
  const retrying = run({ id: "exec_2", normalizedStatus: "running", errorCode: null, startedAt: 200 });
  const tree = renderSection({ runs: [retrying, failed] });
  assert.equal(retryButtons(tree), 0, "the retry is already in flight");
  assert.ok(shownText(tree).includes(runFailureSentence(failed)), "the failure that is being retried is still stated");
});

test("a cancelled run holds nothing, and still offers its retry at the card's stage", () => {
  const cancelled = run({ id: "exec_audit", stage: "audit", normalizedStatus: "cancelled", errorCode: "user-cancelled" });
  const here = renderSection({ stage: "audit", runs: [cancelled] });
  assert.ok(shownText(here).includes(runFailureSentence(cancelled)), "the cancellation is stated too");
  assert.equal(retryButtons(here), 1, "the work did not finish, so the run can be started again");
  // The server refuses a retry for a stage the card has left — re-running it
  // would write that stage's artifacts over work the card has done since.
  const gone = renderSection({ stage: "execution", runs: [cancelled] });
  assert.equal(retryButtons(gone), 0, "history keeps no door the server would close");
  assert.ok(shownText(gone).includes(runFailureSentence(cancelled)), "the sentence stays: it happened");
});

test("a failure a later run finished reads as resolved, and asks for nothing", () => {
  const failed = run({ id: "exec_1", startedAt: 100 });
  const finished = run({ id: "exec_2", normalizedStatus: "succeeded", errorCode: null, startedAt: 200 });
  const tree = renderSection({ runs: [finished, failed] });
  const text = shownText(tree);
  assert.ok(text.includes(runFailureSentence(failed, true)), "the retry that finished answers it, in words");
  assert.ok(!text.includes(runFailureSentence(failed)), "and it does not still read as an open failure");
  assert.equal(retryButtons(tree), 0, "there is nothing left to retry");
});
