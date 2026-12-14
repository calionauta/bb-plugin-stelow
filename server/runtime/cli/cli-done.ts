import {
  exploreVerifyReport,
  exploreVerifyText,
  researchVerifyReport,
  researchVerifyText,
} from "../../../lib/research-artifacts.mjs";
import { isArchivedCard, isPausedCard } from "../../../lib/worker-action-policy.mjs";
import { planLine, planPending } from "../../../lib/research-plan.mjs";
import {
  ERR_CARD_ARCHIVED,
  noCardInContext,
  scanCardId,
  unknownCard,
  type CliCommandFn,
  type CliResult,
} from "./cli-contract.js";
import { completeCard } from "../card-completion.js";
import type { CliDeps } from "./cli-deps.js";
import type { ResearchReadiness } from "../research-artifacts.js";
import type { WorkerCard } from "../../workers-types.js";

const USAGE = "Usage: bb stelow done [--card <card_id>]";

/**
 * Why `done` must refuse a paused card, or null.
 *
 * Completion is terminal: a worker that finishes a card a person paused between
 * the spawn and this call would make Resume impossible (`paused` is not
 * `archived`, so `stripArchivedResuscitation` does not cover it).
 */
export const PAUSED_DONE_REFUSAL =
  "This card is paused — Resume it to continue from its stage; `done` would finish a card nobody resumed.";

/** Explicit completion commit for the two single-stage tracks. The worker
 * declares done; the host verifies in code: research/explore only with a
 * passing `verify` and no pending question. Every refusal names the fix. */
export function createDoneCommand(deps: CliDeps): CliCommandFn {
  return async (argv, ctx) => {
    if (argv[0] !== "done") return null;
    const scanned = scanCardId(
      argv.slice(1),
      ctx,
      deps.getCardByWorkerThread,
      { usage: USAGE, boolean: [] },
    );
    if (scanned.result) return scanned.result;
    if (!scanned.cardId) return noCardInContext();
    const card = deps.getCard(scanned.cardId);
    if (!card) return unknownCard(scanned.cardId);
    if (isArchivedCard(card))
      return { exitCode: 1, stderr: ERR_CARD_ARCHIVED };
    if (isPausedCard(card))
      return { exitCode: 1, stderr: PAUSED_DONE_REFUSAL };
    const pending = await deps
      .pendingQuestions(card.worker_thread_id)
      .catch(() => null);
    // An unreadable question source is UNKNOWN, not zero: closing now could
    // ship over a question that is still live on the card.
    if (pending === null)
      return {
        exitCode: 1,
        stderr:
          "Could not verify whether this card has an open question. Retry `done` once; do not assume the card is finished.",
      };
    if (pending.length > 0)
      return {
        exitCode: 1,
        stderr:
          "Refused: a question is still pending an answer. Answer it (or wait for the card answer to arrive) before "
          + "running `bb stelow done` — completing now would abandon it.",
      };
    if (card.kind === "research") return doneResearch(deps, card);
    if (card.kind === "explore") return doneExplore(deps, card);
    return {
      exitCode: 1,
      stderr: `Unknown card kind "${card.kind}". Archive this card and start a new one.`,
    };
  };
}

/** The completion event is read from the card as it stands now (the row
 * changed a moment ago), and its dedupe key carries the fingerprint so a
 * re-run with the same evidence never doubles the inbox row. */
function announceCompletion(
  deps: CliDeps,
  cardId: string,
  completion: { inbox: string; dedupeKey: string },
): void {
  const current = deps.getCard(cardId);
  if (!current) return;
  deps.recordInboxEvent(
    current,
    "completed",
    completion.inbox,
    completion.dedupeKey,
    deps.now(),
  );
}

/** A required review policy means the deliverable must have a passing review
 * covering the current fingerprint. */
async function reviewPolicyRefusal(
  deps: CliDeps,
  card: WorkerCard,
  fingerprint: string | null,
  what: string,
): Promise<string | null> {
  if (deps.reviewPolicy().mode !== "required") return null;
  const covered = await deps.passingReviewCovers(card, fingerprint).catch(() => false);
  if (covered) return null;
  return `Review policy is required: no passing review covers the current ${what} — run \`bb stelow review\`, then run done again.`;
}

/** The plan guard, at completion and nowhere else: a card that still owes
 * rounds is not unfinished research, and its index is perfectly readable — so
 * the refusal names the rounds instead of the artifact. */
function researchPlanRefusal(card: WorkerCard): CliResult | null {
  if (!planPending(card.research_plan)) return null;
  return {
    exitCode: 1,
    stderr: `This card still owes research rounds — ${planLine(card.research_plan)}. `
      + "The card starts the next one itself; mark it done once the plan drains.",
  };
}

/** Research completion: the deterministic verify over the strategy rounds is
 * the gate (lib/research-artifacts) — the same predicates the sync poll
 * enforces, so `done` never certifies an index the inbox would flag. */
async function doneResearch(deps: CliDeps, card: WorkerCard): Promise<CliResult> {
  const planRefusal = researchPlanRefusal(card);
  if (planRefusal) return planRefusal;
  const readiness = await deps.researchArtifacts
    .researchReadiness(card)
    .catch(() => null);
  if (!readiness)
    return { exitCode: 1, stderr: "Unable to read card state — retry done." };
  const verified = researchVerifyGate(deps, card, readiness);
  if (verified) return verified;
  const reviewRefusal = await reviewPolicyRefusal(
    deps,
    card,
    readiness.fingerprint,
    "index",
  );
  if (reviewRefusal) return { exitCode: 1, stderr: reviewRefusal };
  completeCard(deps, card.id);
  await deps.releaseCardClaims(card.id);
  announceCompletion(deps, card.id, {
    inbox: `Research complete — results ready to review in Done.${
      readiness.evidence === "hypothesis-only"
        ? " Marked hypothesis-only: web research was unavailable — requires human validation."
        : ""
    }`,
    dedupeKey: `completed:${card.id}:index:${readiness.fingerprint ?? "ready"}`,
  });
  return {
    exitCode: 0,
    stdout: `Done. Research "${card.name}" completed.`,
  };
}

/** The deterministic round check, reported with the same copy `verify`
 * prints, so a worker reads one failure shape wherever it meets it. */
function researchVerifyGate(
  deps: CliDeps,
  card: WorkerCard,
  readiness: ResearchReadiness,
): CliResult | null {
  const report = researchVerifyReport(
    card.id,
    deps.strategyRounds(card).length,
    readiness.ready || readiness.invalid.length > 0,
    readiness.invalid,
    readiness.evidence,
  );
  if (report.pass) return null;
  const textOut = researchVerifyText(report);
  return {
    exitCode: 1,
    stdout: textOut.stdout,
    stderr:
      textOut.stderr || "verify failed — fix the rounds above, then run done again.",
  };
}

/** Explore completion mirrors research on the stage artifact: deterministic
 * verify, then the review policy, then the completion writer. */
async function doneExplore(deps: CliDeps, card: WorkerCard): Promise<CliResult> {
  const artifact = await deps.researchArtifacts
    .exploreArtifact(card)
    .catch(() => ({
      ready: false as const,
      fingerprint: null as string | null,
      failures: [] as string[],
    }));
  const verified = exploreVerifyGate(card, artifact);
  if (verified) return verified;
  const reviewRefusal = await reviewPolicyRefusal(
    deps,
    card,
    artifact.fingerprint,
    "artifact",
  );
  if (reviewRefusal) return { exitCode: 1, stderr: reviewRefusal };
  completeCard(deps, card.id);
  await deps.releaseCardClaims(card.id);
  announceCompletion(deps, card.id, {
    inbox: "Exploration complete — result ready to review in Done.",
    dedupeKey: `explore-completed:${card.id}:${artifact.fingerprint ?? "ready"}`,
  });
  return {
    exitCode: 0,
    stdout: `Done. Exploration "${card.name}" completed.`,
  };
}

function exploreVerifyGate(
  card: WorkerCard,
  artifact: { ready: boolean; failures: string[] },
): CliResult | null {
  const report = exploreVerifyReport(
    card.id,
    card.explore_stage,
    artifact.ready,
    artifact.failures,
  );
  if (report.pass) return null;
  const textOut = exploreVerifyText(report);
  return {
    exitCode: 1,
    stdout: textOut.stdout,
    stderr:
      textOut.stderr || "verify failed — fix the artifact above, then run done again.",
  };
}
