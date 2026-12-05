// Behavior: a finished card's open questions closed with it, and no projection
// may advertise a wait over one.
//
// Three cards sat in the Build board's Done column wearing "Waiting for you".
// The cause was the count: it added the live asks to every unanswered row in
// `expired_questions` whatever the card's status, and `effectiveActivity`
// promotes ANY card with a positive count to `awaiting-answer`. The card's own
// detail view already excluded terminal cards, so the tile promised an answer
// form that opened empty — a phantom wait, which this repo treats as a bug.
//
// The rule now lives in `openQuestionCount` so the board and the detail cannot
// answer the count differently again; `openExpiredQuestionIds` stays a raw row
// read on purpose (the inbox and the answer doors want those rows), so the
// rule is pinned where it is written, not at the read that feeds it.
//
// The other half matters just as much: a genuinely open question on a live or
// blocked card still projects the wait, and still answers.
import test from "node:test";
import assert from "node:assert/strict";
import Database from "better-sqlite3";
// Read at runtime rather than by a static import: on a tree where the count
// rule has no home yet, the pin has to say so and name the behaviour, instead
// of dying as a module syntax error that reports neither.
const { effectiveActivity, openQuestionCount } = await import("../lib/card-activity.mjs");
import { renderStatusLine } from "../lib/question-store.mjs";
import { runPluginMigrations } from "../server/core-migrations.ts";
import { createQuestionInbox } from "../server/runtime/question-inbox.ts";
import { createQuestionAnswers } from "../server/runtime/question-answers.ts";
import { createCardsServer, createCardStore } from "../server/cards.ts";
import { ERRORS } from "../server/runtime/card-errors.ts";
import { answerDeps } from "./fixtures/answer-deps.mjs";

const T = 5_000_000;

// --- 1. the count rule ----------------------------------------------------
test("a finished card counts no open question, a live one counts its own", () => {
  assert.equal(
    typeof openQuestionCount,
    "function",
    "the count has ONE home: the board and the detail answering it separately is how a Done tile kept a wait the detail had already dropped",
  );
  for (const status of ["completed", "archived"]) {
    assert.equal(
      openQuestionCount({ status }, 0, 2),
      0,
      `a ${status} card's leftover row must not project a wait: that count is what put "Waiting for you" on Done tiles`,
    );
    // The guard cannot be conditional on a zero/unknown read: `expired_questions`
    // is read raw by the recovery door, so a terminal card with a NONZERO live
    // count is a real input, and answering it resumes nothing.
    assert.equal(
      openQuestionCount({ status }, 2, 1),
      0,
      `a ${status} card counts zero even when a live ask is still attached to its thread`,
    );
  }
  // `blocked` matters: it is not terminal, remaining work resumes there, so a
  // guard written as "anything but in-progress" would silently end its wait.
  for (const status of ["in-progress", "blocked", "draft"]) {
    assert.equal(
      openQuestionCount({ status }, 1, 2),
      3,
      `a ${status} card still counts both its live ask and its recovery rows`,
    );
    assert.equal(openQuestionCount({ status }, 0, 1), 1, `a ${status} card counts a lone recovery row`);
  }
  assert.equal(openQuestionCount(null, 0, 2), 2, "no card row to judge is not a reason to drop the count");
});

test("an unreadable source is unknown only while the card can still answer it", () => {
  assert.equal(
    typeof openQuestionCount,
    "function",
    "without one count rule an unreadable source is indistinguishable from zero, which reads as \"the wait ended, go ahead\"",
  );
  // A finished card is a KNOWN zero: terminality is readable from the row
  // itself, so a failed interaction read cannot make "this card is done"
  // unknown. Reading the failure first is how a poll hiccup kept a Done tile's
  // wait alive through the same narrow door this fix is about.
  for (const status of ["completed", "archived"]) {
    assert.equal(
      openQuestionCount({ status }, null, 2),
      0,
      `a ${status} card's count is a known zero even when the live read failed`,
    );
  }
  for (const status of ["in-progress", "blocked", "draft"]) {
    assert.equal(
      openQuestionCount({ status }, null, 2),
      null,
      `a ${status} card with a failed live read is unknown, not zero: zero would read as "the wait ended, go ahead"`,
    );
  }
  // And an unknown keeps the projection the board was already showing, rather
  // than guessing either way — but only while the card can still answer it.
  assert.equal(
    effectiveActivity("awaiting-answer", openQuestionCount({ status: "completed" }, null, 1)),
    "idle",
    "a failed read must not resurrect the wait on a Done card",
  );
  assert.equal(
    effectiveActivity("awaiting-answer", openQuestionCount({ status: "blocked" }, null, 1)),
    "awaiting-answer",
    "a broken read on a card that can still answer leaves the last verified projection alone",
  );
  assert.equal(
    effectiveActivity("awaiting-answer", openQuestionCount({ status: "completed" }, 0, 1)),
    "idle",
    "a successful read of a finished card's leftovers ends the wait the tile was showing",
  );
});

// --- 2. the board projection ---------------------------------------------
//
// The rule is pinned against the real board read over a migrated database, with
// the REAL inbox seam bound in: what a person sees on the Done column.
function freshDatabase() {
  const db = new Database(":memory:");
  runPluginMigrations(
    {
      storage: { migrate: (_database, statements) => statements.forEach((statement) => db.exec(statement)) },
      log: { warn: () => undefined },
    },
    db,
    () => T,
  );
  return db;
}

/** A card row, plus the timed-out question it never got an answer to. */
function seedCard(db, id, status, { workerThreadId = `thr_${id}` } = {}) {
  db.prepare(
    `INSERT INTO cards (id, project_id, name, display_name, prompt, intent, status, stage, activity,
      worker_thread_id, created_at, updated_at, last_idle_at)
     VALUES (?, 'proj_1', ?, ?, 'do work', 'feature', ?, 'gate', 'awaiting-answer', ?, ?, ?, ?)`,
  ).run(id, id, id, status, workerThreadId, T, T, T);
  db.prepare(
    `INSERT INTO expired_questions (id, card_id, thread_id, question, multiple, options, expired_at, answered)
     VALUES (?, ?, ?, 'Which way?', 0, '[]', ?, 0)`,
  ).run(`row_${id}`, id, workerThreadId ?? `thr_${id}`, T - 1_000);
}

/** The host the board reads: no live interactions, so only the expired row can count. */
const bb = {
  pluginId: "stelow",
  sdk: {
    projects: {
      list: async () => [{ id: "proj_1", name: "Project" }],
      get: async () => ({ id: "proj_1", sources: [] }),
    },
    threads: { interactions: { list: async () => [] } },
  },
};

function board(db) {
  const questions = createQuestionInbox({ db, bb, syncPendingQuestionInbox: () => undefined });
  return createCardsServer({
    db,
    bb,
    now: () => T,
    store: createCardStore(bb, db),
    errors: { cardNotFound: "missing", workspaceUnavailable: "unavailable" },
    idleAttentionMs: 90_000,
    create: {},
    loadBoard: async () => ({ rootPath: null, workflows: [], error: null }),
    githubStatus: async () => ({ ok: true }),
    githubAutomationEnabled: () => false,
    strategyList: () => [],
    getReliablePreset: () => ({ name: "Default", provider_id: "pi", model_id: "model" }),
    fetchPendingQuestions: async () => [],
    // The production seam: the raw row read. It DOES return the leftover id for
    // the Done card, which is exactly why the count rule has to sit above it.
    openExpiredQuestionIds: questions.openExpiredQuestionIds,
  });
}

/** Read the board over a database seeded with the shapes each case needs. */
async function boardById(db) {
  const { cards } = await board(db).handlers.listCards({ projectId: "proj_1", kind: null });
  return new Map(cards.map((card) => [card.id, card]));
}

test("a Done tile projects idle over a leftover question", async () => {
  const db = freshDatabase();
  seedCard(db, "card_done", "completed");
  // A finished card whose worker thread is already gone: the read that decides
  // the wait is skipped entirely, so the stored `awaiting-answer` would survive
  // with no question to answer behind it.
  seedCard(db, "card_done_nothread", "completed", { workerThreadId: null });
  try {
    const unanswered = db
      .prepare("SELECT COUNT(*) AS n FROM expired_questions WHERE answered = 0")
      .get().n;
    assert.equal(unanswered, 2, "both Done cards carry an unanswered expired question");
    const inbox = createQuestionInbox({ db, bb, syncPendingQuestionInbox: () => undefined });
    assert.deepEqual(
      inbox.openExpiredQuestionIds("card_done"),
      ["expired:row_card_done"],
      "the raw row read still reports the leftover: the row is real, only the projection must ignore it",
    );

    const byId = await boardById(db);
    for (const id of ["card_done", "card_done_nothread"]) {
      assert.equal(
        byId.get(id).activity,
        "idle",
        `${id}: a Done tile showing "Waiting for you" over a question that opens with nothing to answer is the reported bug`,
      );
      assert.equal(byId.get(id).needsAttention, false, `${id}: a finished card asks for no attention`);
    }
  } finally {
    db.close();
  }
});

test("a live card with the same open question still waits", async () => {
  const db = freshDatabase();
  seedCard(db, "card_live", "in-progress");
  try {
    const byId = await boardById(db);
    // The over-fix guard: the wait is a real fact on a live card, and removing
    // it everywhere trades one dishonest state for another.
    assert.equal(
      byId.get("card_live").activity,
      "awaiting-answer",
      "an in-progress card with the same open question must still project the wait",
    );
    assert.equal(byId.get("card_live").needsAttention, true, "the live card's wait still asks for attention");
  } finally {
    db.close();
  }
});

// --- 3. the save boundary -------------------------------------------------
//
// The UI hides the answer form on a finished card, but the CLI and the RPC call
// the same handler: a disabled control is not a protection.
const doneCard = () => ({ id: "card_1", status: "completed", worker_thread_id: "thread_1" });

test("both answer doors refuse a completed card before any dispatch", async () => {
  const { deps, calls } = answerDeps({
    expiredRows: [{ id: "old_1", thread_id: "thread_1", question: "Keep?", multiple: 1 }],
    deps: {
      errors: { cardNotFound: "missing", cardArchived: "archived", cardFinished: ERRORS.cardFinished },
      getCard: doneCard,
    },
  });
  const answer = createQuestionAnswers(deps);
  const live = await answer.answerQuestions({
    cardId: "card_1",
    answers: [{ questionId: "ask_1", answers: ["A"] }],
  });
  const expired = await answer.answerExpiredQuestions({
    cardId: "card_1",
    answers: [{ questionId: "old_1", answers: ["A"] }],
  });

  for (const [door, result] of [["live", live], ["recovery", expired]]) {
    assert.equal(result.ok, false, `the ${door} door refuses a completed card`);
    assert.equal(result.error, ERRORS.cardFinished, `the ${door} refusal speaks with the shared copy`);
    assert.match(result.error, /Move it back to an open column/, `the ${door} refusal names the exit`);
    assert.equal(result.delivery, null, `a refused ${door} answer carries no delivery verdict`);
  }
  assert.equal(calls.sends.length, 0, "no worker was resumed for a card that has nothing left to answer");
  assert.equal(calls.answered.length, 0, "no interaction was responded to and no inbox question marked answered");
  assert.equal(calls.updates.length, 0, "the card's activity was not rewritten by a refused answer");
  assert.equal(calls.comments.length, 0, "a refused answer leaves no trail comment on the card");
});

test("a blocked card is still answerable on both doors", async () => {
  const { deps, calls } = answerDeps({
    expiredRows: [{ id: "old_1", thread_id: "thread_1", question: "Keep?", multiple: 1 }],
    deps: {
      errors: { cardNotFound: "missing", cardArchived: "archived", cardFinished: ERRORS.cardFinished },
      getCard: () => ({ id: "card_1", status: "blocked", worker_thread_id: "thread_1" }),
    },
  });
  const answer = createQuestionAnswers(deps);
  const live = await answer.answerQuestions({
    cardId: "card_1",
    answers: [{ questionId: "ask_1", answers: ["A"] }],
  });
  const expired = await answer.answerExpiredQuestions({
    cardId: "card_1",
    answers: [{ questionId: "old_1", answers: ["A"] }],
  });
  assert.equal(live.ok, true, "blocked is not terminal: a person can still answer the live question");
  assert.equal(expired.ok, true, "blocked still accepts the recovery answer that resumes the work");
  assert.equal(calls.sends.length, 2, "both accepted answers dispatched the resume they recorded");
});

// --- 4. the CLI status line ----------------------------------------------
//
// `bb stelow status` renders `open-questions=N` from `countOpenQuestions`, not
// from the board projection. A Done card carrying a leftover recovery row kept
// printing the count there long after the tile stopped showing it, so the same
// rule has to reach the CLI read — for BOTH terminal statuses and for both
// halves of the count.
import { QUESTION_RENDERER_ID } from "../lib/question-batch.mjs";

function askOn(threadId) {
  return {
    id: `pint_${threadId}`,
    status: "pending",
    origin: { kind: "plugin", pluginId: "stelow", rendererId: QUESTION_RENDERER_ID },
    payload: { data: { question: "Still needed?", multiple: false, kind: "standard", options: [] } },
  };
}

function cliHost({ pending = [], fail = false } = {}) {
  return {
    pluginId: "stelow",
    sdk: {
      projects: {
        list: async () => [{ id: "proj_1", name: "Project" }],
        get: async () => ({ id: "proj_1", sources: [] }),
      },
      threads: {
        interactions: {
          list: async ({ threadId } = {}) => {
            if (fail) throw new Error("interaction read failed");
            // Per thread, like the host: the same fake must not report another
            // card's ask on this card's thread.
            return pending.filter((entry) => !threadId || entry.id === `pint_${threadId}`);
          },
        },
      },
    },
  };
}

test("the CLI status line reports no open questions on a finished card", async () => {
  const db = freshDatabase();
  // `paused` is NOT terminal while Resume is reachable — terminality alone is
  // the wrong question; `servesNoQuestions` is the rule all three readers share.
  const statuses = { card_done: "completed", card_archived: "archived", card_paused: "paused", card_live: "in-progress" };
  for (const [id, status] of Object.entries(statuses)) seedCard(db, id, status);
  try {
    const host = cliHost({
      // The host still lists asks on every thread: the rule zeroes the count.
      pending: Object.keys(statuses).map((id) => askOn(`thr_${id}`)),
    });
    const inbox = createQuestionInbox({ db, bb: host, syncPendingQuestionInbox: () => undefined });
    const counts = await inbox.countOpenQuestions(
      Object.entries(statuses).map(([id, status]) => ({ id, status, worker_thread_id: `thr_${id}` })),
    );
    assert.ok(counts, "the read succeeded, so the board keeps its counts");
    const line = (name, status, questions) =>
      renderStatusLine({ name, status, stage: "gate", questions });
    for (const id of ["card_done", "card_archived", "card_paused"]) {
      assert.equal(
        line(id, statuses[id], counts.get(id)),
        `${id}\t${statuses[id]}\tgate`,
        `a ${statuses[id]} card's status line must not advertise a question it can no longer answer`,
      );
    }
    assert.match(
      line("card_live", "in-progress", counts.get("card_live")),
      /open-questions=2/,
      "the same live ask plus leftover row is still a real wait on a card that can answer it",
    );
  } finally {
    db.close();
  }
});

test("a failed read on a live card is unknown, never a zero, on the CLI path", async () => {
  const db = freshDatabase();
  seedCard(db, "card_done", "completed");
  seedCard(db, "card_live", "in-progress");
  try {
    const inbox = createQuestionInbox({
      db,
      bb: cliHost({ fail: true }),
      syncPendingQuestionInbox: () => undefined,
    });
    const counts = await inbox.countOpenQuestions([
      { id: "card_done", status: "completed", worker_thread_id: "thr_card_done" },
      { id: "card_live", status: "in-progress", worker_thread_id: "thr_card_live" },
    ]);
    // The whole map is null rather than dropping the unreadable card to zero:
    // "0 open questions" is the claim that stops a worker from asking the one
    // question it needed to ask. The terminal card's zero can wait for a read
    // that succeeds; it is not worth inventing a count for a live card.
    assert.equal(counts, null, "an unreadable live ask makes the CLI count unknown");
  } finally {
    db.close();
  }
});
