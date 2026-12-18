import assert from "node:assert/strict";
import test from "node:test";
import { createQuestionAnswers } from "../server/runtime/question-answers.ts";
import { answerDeps, card } from "./fixtures/answer-deps.mjs";
import { createQualitySeal } from "../server/runtime/quality-seal.ts";

test("live answer writes one receipt, continuation, and recovery update", async () => {
  const { deps, calls } = answerDeps();
  const answer = createQuestionAnswers(deps);
  const result = await answer.answerQuestions({
    cardId: "card_1",
    answers: [{ questionId: "ask_1", answers: ["A"] }],
  });
  assert.deepEqual(result, { ok: true, answered: 1, error: null, delivery: "sent", deliveryLine: null });
  assert.equal(calls.sends.length, 1);
  assert.equal(calls.answered[0], "ask_1");
  assert.match(calls.comments[0][4], /\[contract: direction-contract\]/);
  assert.deepEqual(calls.updates[0], {
    activity: "running",
    status: "in-progress",
    last_error: null,
  });
});

test("quality seal never trusts an unknown artifact path", async () => {
  const seal = createQualitySeal({
    bb: { sdk: { files: { read: async () => ({ content: "# unknown" }) } } },
    getCard: () => card(),
    getCardByWorkerThread: () => null,
    cardWorkspace: async () => ({ path: "/repo", hostId: null }),
    strategyRounds: () => [],
    readResearchIndex: async () => null,
  });
  const result = await seal({ cardId: "card_1", path: "notes.md" });
  assert.deepEqual(result, {
    status: "unverified",
    failures: [],
    evidence: null,
    label: null,
  });
});
