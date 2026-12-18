/**
 * The gate surfaces shared by research and explore: the answer doors and the
 * quality seal. No scope maps, critique gaps, native runs or workflow gates.
 */
import { consumeAnsweredContract } from "../../../lib/question-contracts.mjs";
import { createQuestionAnswers } from "../question-answers.js";
import { markCommentsCarried, pendingAnswerComments } from "../answer-feedback.js";
import { createQualitySeal } from "../quality-seal.js";
import type { RuntimeCore } from "../runtime-core.js";

export type GateSurfaces = ReturnType<typeof createGateSurfaces>;

export function createGateSurfaces(deps: { core: RuntimeCore }) {
  const { core } = deps;
  const answers = buildQuestionAnswers(core);
  return {
    answerQuestions: answers.answerQuestions,
    answerExpiredQuestions: answers.answerExpiredQuestions,
    qualitySeal: buildQualitySeal(core),
  };
}

function buildQuestionAnswers(core: RuntimeCore) {
  const { bb, db, getCard, updateCard, questions } = core;
  const ERRORS = core.ERRORS;
  return createQuestionAnswers({
    bb,
    db,
    actions: core.actions,
    errors: {
      cardNotFound: ERRORS.cardNotFound,
      cardArchived: ERRORS.cardArchived,
      cardFinished: ERRORS.cardFinished,
    },
    getCard,
    isArchivedCard: (card) => card?.status === "archived",
    pendingAsks: async (threadId) =>
      questions.pendingAsks(await bb.sdk.threads.interactions.list({ threadId })),
    openExpiredQuestionIds: questions.openExpiredQuestionIds,
    syncPendingQuestionInbox: core.syncPendingQuestionInbox,
    syncOpenQuestionInbox: questions.syncOpenQuestionInbox,
    markInboxQuestionsAnswered: core.markInboxQuestionsAnswered,
    consumeAnsweredContract,
    // The premise observation is the card's own state dir: a rewind is a file
    // that changed, so read it at answer time against the current workspace.
    premiseObservation: async (cardId) => {
      const card = getCard(cardId);
      if (!card?.dir_hash) return null;
      const workspace = await core.cardWorkspace(card).catch(() => null);
      const rootPath = workspace?.path;
      if (!rootPath) return null;
      const stateDir = await core.workflowStateDir(bb, rootPath, card.id, card.dir_hash).catch(() => null);
      return stateDir ? (await import("../../../lib/premise-staleness.mjs")).observeFromCard({ stateDir }) : null;
    },
    answerFeedback: async (cardId) => pendingAnswerComments(db, cardId),
    markAnswerFeedbackCarried: (ids) => markCommentsCarried(db, ids, core.now()),
    logCardComment: core.ledger.logCardComment,
    updateCard,
    hasOpenQuestions: questions.hasOpenQuestions,
  });
}

function buildQualitySeal(core: RuntimeCore) {
  return createQualitySeal({
    bb: core.bb,
    getCard: core.getCard,
    getCardByWorkerThread: core.ledger.getCardByWorkerThread,
    cardWorkspace: core.cardWorkspace,
    strategyRounds: core.strategyRounds,
    readResearchIndex: core.researchArtifacts.readResearchIndex,
  });
}
