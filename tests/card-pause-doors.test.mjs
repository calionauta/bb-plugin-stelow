/**
 * The doors that would otherwise walk a paused card back out of `paused`, plus
 * the question a pause must not keep serving.
 *
 * `card-pause.test.mjs` covers the pause and resume handlers themselves. This
 * file covers the OTHER writers, because "resumeCard is the only thing that
 * writes the status away" is only worth the words if something fails when it
 * stops being true. Each case drives the real handler with injected
 * collaborators and asserts two things: the refusal names Resume, and nothing
 * downstream ran.
 *
 *   - `advanceCard` is the one that cost a round: `commitStage` writes
 *     `statusForStage(stage)`, which can never return `paused`, so an unguarded
 *     advance left the card `in-progress` + `running` with no worker id.
 *   - the CLI twin carries the same shape, so it gets its own case rather than
 *     a claim that the shared helper covers it.
 *   - `expired_questions` is a SECOND question store that `pauseCard` does not
 *     write, so the card served a timed-out question with an answer form whose
 *     submit is refused. The rows stay; the surface stops offering them.
 */
import assert from "node:assert/strict";
import test from "node:test";

const buildCard = (overrides = {}) => ({
  id: "card-1",
  kind: "build",
  status: "in-progress",
  stage: "verification",
  activity: "running",
  worker_thread_id: "thr_live",
  ...overrides,
});


// --- the fifth door -------------------------------------------------------
//
// `commitStage` writes `statusForStage(stage)`, which never returns `paused`, so
// `advanceCard` was a door OUT of the state that nobody had named. Worse than the
// spawn doors: the card would read `in-progress` + `running` with a null thread
// id, which `shouldSyncThread` refuses, so the row claims a worker that does not
// exist and the pause the person decided is gone. The guard belongs beside the
// archived one in BOTH entry points, before any workspace work.
test("advancing a paused card is refused, and touches no workspace, helper or row", async () => {
  const { createCardAdvance } = await import("../server/execution-advance-card.ts");
  const reached = [];
  const guard = (name) => async () => {
    reached.push(name);
    return null;
  };
  const advance = createCardAdvance({
    getCard: () => buildCard({ status: "paused", stage: "verification", worker_thread_id: null, activity: "idle" }),
    isArchivedCard: (value) => value.status === "archived",
    cardWorkspace: async () => {
      reached.push("workspace");
      return { path: "/project", hostId: "host_1" };
    },
    stateDir: async () => "/project/state",
    ensureArtifacts: guard("artifacts"),
    questionGate: guard("question"),
    runHelper: async () => {
      reached.push("helper");
      return { code: 0, stdout: "", stderr: "" };
    },
    updateCard: () => reached.push("update"),
    recordStageEvent: () => reached.push("stage"),
    publishCard: () => reached.push("publish"),
    requestGatePreReview: async () => undefined,
    errors: { cardNotFound: "missing", cardArchived: "archived", workspaceUnavailable: "workspace" },
  }, {
    prepareAdvance: async () => ({ route: null, note: "", evidence: "" }),
    dispatchAdvance: async () => ({ stdout: "", error: null }),
    applyBand: async () => undefined,
  }).advanceCard;

  const result = await advance({ cardId: "card_1", stage: "delivery" });
  assert.equal(result.ok, false, "the advance is refused");
  assert.match(result.error, /paused — Resume it to continue from its stage/, "and names Resume as the exit");
  assert.deepEqual(reached, [], "nothing advanced: no helper, no stage write, no publish");
});

// The CLI twin carries the same archived-only guard in the same shape, so it
// gets the same case. Driven through the real `advanceCli` with a card attached
// to the thread — the cardless path has no card to refuse.
test("the CLI advance refuses a paused card too, before the helper runs", async () => {
  const { createCliAdvance } = await import("../server/execution-advance-cli.ts");
  const polled = [];
  const deps = {
    errors: { cardNotFound: "missing", cardArchived: "archived", workspaceUnavailable: "unavailable" },
    isArchivedCard: (value) => value.status === "archived",
    getCardByWorkerThread: () =>
      buildCard({ status: "paused", stage: "verification", worker_thread_id: null, activity: "idle" }),
    cardWorkspace: async () => ({ path: "/project", hostId: "host_1" }),
    projectRoot: async () => "/project",
    stateDir: async () => null,
    ensureArtifacts: async () => {
      polled.push("artifacts");
      return null;
    },
    questionGate: async () => {
      polled.push("question");
      return null;
    },
    runHelper: async () => {
      polled.push("helper");
      return { code: 0, stdout: "", stderr: "" };
    },
    updateCard: () => polled.push("update"),
    recordStageEvent: () => polled.push("stage"),
    requestGatePreReview: async () => undefined,
  };
  const cli = createCliAdvance(deps, {
    prepareAdvance: async () => ({ route: null, note: "", evidence: "" }),
    dispatchAdvance: async () => ({ stdout: "", error: null }),
    applyBand: async () => undefined,
  }).advanceCli;

  const result = await cli(["advance", "delivery"], { threadId: "thr_live", projectId: "proj_1" });
  assert.equal(result.exitCode, 1);
  assert.match(result.stderr ?? "", /paused — Resume it to continue from its stage/, "the same sentence, not a second copy");
  assert.deepEqual(polled, [], "the helper never ran against a paused card");
});

// --- the question a pause must not keep serving ---------------------------
//
// A timed-out question lives in `expired_questions`, a store `pauseCard` does
// not write, and `readOpenExpiredQuestions` filtered on terminality only. So a
// card paused holding one still rendered "Needs your decision" with an answer
// form whose submit `answerExpiredQuestions` refuses — the phantom wait
// AGENTS.md names as a bug — while the trail printed "No questions were open."
// The rows stay (a question is the card's record); the SURFACE must stop
// offering them, which is `servesNoQuestions`.
test("a paused card serves no question form, and its count reads zero", async () => {
  const { readOpenExpiredQuestions } = await import("../lib/question-store.mjs");
  const { openQuestionCount, effectiveActivity } = await import("../lib/card-activity.mjs");
  const { servesNoQuestions } = await import("../lib/card-status.mjs");

  const row = { id: "q_exp_1", card_id: "card-1", thread_id: "thr_old", question: "Which?", multiple: 0, options: "[]", expired_at: 10, answered: 0 };
  const db = {
    prepare: () => ({
      all: () => [row],
    }),
  };
  const deps = { db, resolveAskOptions: async (_card, options) => options };

  assert.deepEqual(
    await readOpenExpiredQuestions(deps, buildCard({ status: "paused" })),
    [],
    "the card offers no form for it",
  );
  assert.equal(
    openQuestionCount(buildCard({ status: "paused" }), null, 1),
    0,
    "so it does not project 'Waiting for you' either",
  );
  assert.equal(
    effectiveActivity("idle", openQuestionCount(buildCard({ status: "paused" }), null, 1)),
    "idle",
    "the paused card reads as paused-by-idle, not as awaiting an answer",
  );

  // The row is NOT deleted or answered: it is the card's record of what it asked,
  // and Resume's new worker re-asks what it still needs.
  assert.equal(servesNoQuestions("paused"), true, "serving is what stops, not storage");
  assert.ok(row.answered === 0, "nothing pretended the question was answered");
});

// --- the sixth door -------------------------------------------------------
//
// `promoteCard` refuses only `archived` and then respawns unconditionally, so a
// paused exploratory Build card would come back with a live worker nobody
// resumed, a row reading `running` next to a thread `shouldSyncThread` refuses,
// and the pause gone. It is UI-reachable on exactly that shape ("Turn into
// project…" beside Resume), so it is refused at the handler and the two buttons
// are gated on the same rule.
/** Promotion deps that record every collaborator they reach, so a refusal can
 *  assert `reached` is empty rather than merely that `ok` is false. */
function promotionHarness(reached) {
  const preset = {
    id: "preset_1", name: "p", provider_id: "pi", model_id: "m", reasoning_level: "high",
    permission_mode: "auto", environment_kind: "host", base_branch: null, machine_id: null, instructions: "",
  };
  const record = (name, value) => async () => {
    reached.push(name);
    return value;
  };
  return {
    db: { prepare: () => ({ run: () => reached.push("write") }) },
    bb: {
      sdk: { projects: { list: record("projects.list", []), create: record("projects.create", { id: "proj_2" }) } },
      realtime: { publish: () => reached.push("publish") },
    },
    now: () => 20,
    getCard: () => buildCard({ status: "paused", workspace_kind: "exploratory", workspace_path: "/project" }),
    cardWorkspace: record("cardWorkspace", { path: "/project", hostId: "host_1" }),
    recoverySnapshot: record("recovery", { kind: "promote" }),
    getReliablePreset: () => preset,
    getCardPreset: () => preset,
    respawn: record("respawn", { ok: true, threadId: "thr_new" }),
    logComment: () => reached.push("comment"),
    errors: { cardNotFound: "missing", cardArchived: "archived", workspaceUnavailable: "workspace" },
  };
}

test("promoting a paused card is refused, and never binds, creates or respawns", async () => {
  const { createCardPromotion, PAUSED_PROMOTE_REFUSAL } = await import("../server/runtime/card-promotion.ts");
  const { pauseRefusal } = await import("../lib/card-pause.mjs");
  const reached = [];
  const promote = createCardPromotion(promotionHarness(reached));

  // A paused exploratory Build card is a legal card: `pauseRefusal` allows the
  // pause (kind "build" is not lightweight, and it had a worker), which is why
  // this door had to be closed rather than ruled out.
  const pausable = buildCard({ status: "in-progress", workspace_kind: "exploratory", workspace_path: "/project" });
  assert.equal(pauseRefusal(pausable), null, "this is exactly the card that can be paused — which is why it matters");

  const result = await promote({ cardId: "card-1", name: "Project" });
  assert.equal(result.ok, false, "the promotion is refused");
  assert.equal(result.error, PAUSED_PROMOTE_REFUSAL);
  assert.match(result.error, /Resume it to continue from its stage/, "and names Resume as the exit");
  assert.deepEqual(reached, [], "nothing ran: no project created, no bind, no respawn");
});

// The two UI offers of that door are gated on the same fact. Rendered, not
// asserted from source: a menu that still draws the button is the bug.
test("a paused exploratory card offers Resume and not 'Turn into project…'", async () => {
  const { loadComponent, renderTree, treeText } = await import("./helpers/render-component.mjs");
  const BuildRecovery = loadComponent("components/detail/build-recovery.tsx", "WorkspaceRecoveryPanel", {
    // `renderTree` calls a component with children folded into props, so the
    // stub reads them from there — a rest-args stub loses every label.
    "@/components/ui/button": {
      Button: (props) => ({ type: "button", props, children: props.children ?? [] }),
    },
  });

  const render = (promotable) => {
    const tree = renderTree(BuildRecovery({
      recovery: {
        kind: "promote",
        message: "This workspace contains source material.",
        candidates: [],
        looseEvidence: [],
        project: null,
        audit: null,
      },
      loading: false,
      onRefresh: () => undefined,
      promotable,
      onPromote: () => undefined,
      onAttach: () => undefined,
      onCreateAudit: () => undefined,
      onOpenAudit: () => undefined,
    }));
    return treeText(tree);
  };

  assert.match(render(true), /Turn this source workspace into a project/, "the door exists when it is open");
  assert.doesNotMatch(render(false), /Turn this source workspace into a project/, "and is absent when the card is paused");
});

// --- the seventh door: `bb stelow done` -----------------------------------
//
// Completion is terminal, so this door does not merely ignore the pause — it
// finishes the card. `pauseRefusal` and `resumeRefusal` then both see a terminal
// status, resume becomes impossible, and `stripArchivedResuscitation` never
// applies (`paused` is not `archived`). It is reachable on the path this feature
// creates: `resumeCard` spawns a worker, and that worker runs exactly this CLI.
test("`done` refuses a paused card, before any gate, bundle or completion write", async () => {
  const { createDoneCommand, PAUSED_DONE_REFUSAL } = await import("../server/runtime/cli/cli-done.ts");
  const reached = [];
  const deps = {
    getCard: () => buildCard({ kind: "research", status: "paused", worker_thread_id: null }),
    getCardByWorkerThread: () => undefined,
    pendingQuestions: async () => {
      reached.push("pendingQuestions");
      return [];
    },
    // Every remaining collaborator records the attempt, so a refusal that
    // slipped through to the gates would be visible rather than silently green.
    researchArtifacts: { researchReadiness: async () => { reached.push("readiness"); return null; } },
    strategyRounds: () => { reached.push("strategyRounds"); return []; },
    releaseCardClaims: async () => reached.push("releaseClaims"),
    updateCard: () => reached.push("updateCard"),
    logCardComment: () => reached.push("comment"),
    publishInbox: () => reached.push("inbox"),
  };
  const done = createDoneCommand(deps, async () => {
    reached.push("exportRunBundle");
    return { ok: false, error: "unreachable" };
  });

  const result = await done(["done", "--card", "card-1"], {});
  assert.equal(result.exitCode, 1, "a paused card is not completed");
  assert.equal(result.stderr, PAUSED_DONE_REFUSAL);
  assert.match(result.stderr, /Resume it to continue from its stage/, "and names Resume as the exit");
  assert.doesNotMatch(result.stderr, /Would complete/, "not the gate copy: the refusal is about the pause");
  assert.deepEqual(reached, [], "no gate read, no bundle, no completion write");
});

// --- the net under the doors ----------------------------------------------
//
// The per-writer guards stay because each one names a usable exit at the moment
// a door is tried. But four rounds found four doors one at a time, so the choke
// point every card write passes through refuses too. Asked of the real
// `createCardUpdater` against a real row, because the rule is what reaches the
// database, not what a pure helper returns.
/** A real updater over a real cards table: the rule under test is what reaches
 *  the database, not what a pure helper returns. */
async function updaterHarness() {
  const Database = (await import("better-sqlite3")).default;
  const { createCardUpdater } = await import("../server/runtime/card-state.ts");
  const db = new Database(":memory:");
  db.exec(`
    CREATE TABLE cards (
      id TEXT PRIMARY KEY, status TEXT, activity TEXT, stage TEXT,
      last_error TEXT, worker_thread_id TEXT, updated_at INTEGER
    );
  `);
  const row = (id) => db.prepare("SELECT * FROM cards WHERE id = ?").get(id);
  for (const [id, status] of [["c_paused", "paused"], ["c_live", "in-progress"]]) {
    db.prepare("INSERT INTO cards (id, status, activity, stage, updated_at) VALUES (?, ?, 'idle', 'verification', 0)")
      .run(id, status);
  }
  const updateCard = createCardUpdater({
    db,
    bb: { realtime: { publish: () => undefined } },
    now: () => 100,
    getCard: (id) => row(id),
    randomId: () => "log_1",
    // Transition reconciliation is its own concern; the rule here is what
    // reaches the cards row, so the inbox resolvers are no-ops.
    resolveInbox: () => undefined,
    resolveAllInbox: () => undefined,
    recordInbox: () => undefined,
    recordErrorInbox: () => undefined,
  });
  return { db, row, updateCard };
}

test("no writer moves a paused card out of `paused`; Resume opts in and Archive is allowed", async () => {
  const { db, row, updateCard } = await updaterHarness();
  try {
    // 1. A completion write on a paused card — the `done` door's shape, and the
    //    one that would finish the card and make Resume impossible.
    updateCard("c_paused", { status: "completed", activity: "idle" });
    assert.equal(row("c_paused").status, "paused", "completion cannot finish a paused card");
    assert.equal(row("c_paused").activity, "idle", "but the non-status fields still land");

    // 2. The same for the advance and move shapes.
    updateCard("c_paused", { status: "in-progress", activity: "running", last_error: null });
    assert.equal(row("c_paused").status, "paused", "an advance cannot walk the card out either");
    assert.equal(row("c_paused").activity, "running", "and only the status is withheld");

    // 3. Resume opts in, and is the one writer that may.
    updateCard("c_paused", { status: "in-progress", activity: "idle" }, { leavePaused: true });
    assert.equal(row("c_paused").status, "in-progress", "Resume leaves the state, because it says so");

    // 4. Archive still passes through, exactly as AC4 requires — and it must
    //    keep working on a paused card without any opt-in, or the pause becomes
    //    a trap with no exit.
    updateCard("c_paused", { status: "archived", activity: "idle" });
    assert.equal(row("c_paused").status, "archived", "archiving a paused card behaves as it does today");

    // 5. The strip is about `paused`, not a general freeze: a live card still
    //    moves, so the net cannot wedge ordinary work.
    updateCard("c_live", { status: "completed", activity: "idle" });
    assert.equal(row("c_live").status, "completed", "a live card completes");
  } finally {
    db.close();
  }
});
