import { expiredDebts } from "../../../lib/gap-debt.mjs";
import { FROZEN_ACCEPTANCE_FILE, parseFrozenAcceptance } from "../../../lib/audit-verification.mjs";
import { doneBuildGates, frozenAcceptanceOutcome } from "../../../lib/build-gates.mjs";
import { parseWorkflowConfig, resolveRedFirstMode } from "../../../lib/workflow-config.mjs";
import { countScopeDialects } from "../../../lib/spec-scope-reader.mjs";
import { isDoneStatus, isSkippedStatus } from "../../../lib/trackables.mjs";
import { cardTaskReconciliationRefusal, frozenGatesEnabled } from "../../scope-batch-gates.js";
import { latestSpecTech, loadCardScopes } from "../../scopes.js";
import type { CliDeps } from "./cli-deps.js";
import type { WorkerCard } from "../../workers-types.js";
import { join } from "node:path";

/** Read the card's frozen snapshot once, in the shape every frozen consumer
 * wants. Null means "no snapshot was ever taken" (old cards fail open);
 * `{}` is a present-but-junk file, which opts the card in on purpose. */
export async function readFrozenSnapshot(
  deps: CliDeps,
  stateDir: string | null,
): Promise<Record<string, unknown> | null> {
  if (!stateDir) return null;
  const raw = await deps.bb.sdk.files
    .read({ path: join(stateDir, FROZEN_ACCEPTANCE_FILE) })
    .then((file) => file.content)
    .catch(() => null);
  if (raw === null) return null;
  return parseFrozenAcceptance(raw) ?? { baseline: null, testMap: null, redProof: null, freezeSha: null };
}

/**
 * The reasons a build card cannot be done.
 *
 * Each refusal answers one question — is the document deep enough, did the
 * gap loop close, is the acceptance frozen, does the spec-tech exist — and
 * each names the fix. They are a slice of their own because the file that
 * asks them was already at its line budget, and a file that answers every
 * question in one place grows past what a reader can hold.
 */
export async function documentRefusal(
  deps: CliDeps,
  card: WorkerCard,
): Promise<string | null> {
  const shallow = await deps.docDepths(card).catch(() => []);
  if (shallow.length === 0) return null;
  return shallow
    .map(
      (doc) =>
        `FAIL ${doc.label} (${doc.path}): needs depth — ${doc.failures.join("; ")} — rewrite it, then run done again.`,
    )
    .join("\n");
}

/** Gap-registry loop: a matched execution critique with escalate rows must
 * link every row to an audit-gap scope, and every linked scope must be done —
 * otherwise done would certify known rework as complete. Documented debt past
 * its date rejoins the loop the same way: settled until the date, open after
 * it. No matched critique means no enforcement. */
export async function reworkLoopRefusal(
  deps: CliDeps,
  card: WorkerCard,
): Promise<string | null> {
  const gapState = await deps.gapState(card).catch(() => null);
  if (!gapState?.matched) return null;
  if (gapState.failures.length > 0) return gapState.failures.join("\n");
  const expired = expiredDebts(gapState.gaps, deps.now());
  if (expired.length > 0) {
    return [
      `Build completion is blocked: ${expired.length} documented debt(s) past their expires date — settled debt is not open debt:`,
      ...expired.map((debt) => `- ${debt.description} (past ${debt.expires}${debt.owner ? `, owner ${debt.owner}` : ""})`),
      "Pick one: fix it inline and re-run the critique to reclassify it as fixed;",
      "change its resolution to escalate and run `bb stelow gap-scopes` to re-scope it;",
      "or re-date the expires with an owner and re-verify.",
    ].join("\n");
  }
  const linked = new Set(
    gapState.auditGapScopes
      .map((scope) => scope.gap)
      .filter((gap): gap is string => typeof gap === "string"),
  );
  const unscoped = gapState.escalated.filter((gap) => !linked.has(gap.description));
  if (unscoped.length > 0) {
    return `Build completion is blocked: ${unscoped.length} escalated gap(s) have no rework scope — this card is not done, it loops back: \
run \`bb stelow gap-scopes\`, \`bb stelow advance execution\`, execute the new scopes, re-run \
the critique, then run done again:\n${unscoped.map((gap) => `- ${gap.description}`).join("\n")}`;
  }
  // A skipped rework scope is resolved, not open: `isSkippedStatus` is the
  // documented done-gate treatment (lib/trackables.mjs), and the scope-level
  // gate in lib/completion.mjs already honors it. Without it here, a card that
  // skips a rework scope can never complete — the refusal below would name
  // "finish them" for a scope that was deliberately set aside.
  const pendingRework = gapState.auditGapScopes.filter(
    (scope) => !isDoneStatus(scope.status) && !isSkippedStatus(scope.status),
  );
  if (pendingRework.length === 0) return null;
  return `Build completion is blocked: ${pendingRework.length} audit-gap rework \
scope(s) still open — finish them, then run done again:\n${
    pendingRework.map((scope) => `- ${scope.name} (${scope.status})`).join("\n")
  }`;
}

/** Frozen technical acceptance: a present snapshot is checked against the four
 * facts (baseline, test_map, red_proof, freeze_sha at this HEAD) and the
 * CARD'S OWN Acceptance-tests mode decides what a finding means — strict
 * refuses, advisory reports and completes, off does not run the gate. The mode
 * comes from `resolveRedFirstMode` over the same state.md the helper reads, so
 * `done` and scope close cannot disagree about it. `STELOW_FROZEN_GATES` stays
 * the rollout kill-switch on top of the mode. Absent snapshot means no snapshot
 * was ever taken — old cards fail open. Runs after the rework loop (known
 * rework first) and before the live test-run check (the freeze must name the
 * HEAD the run just verified). */
export async function frozenAcceptanceCheck(
  deps: CliDeps,
  stateDir: string | null,
  headSha: string | null,
  stateBlob: string | null,
): Promise<{ refusal: string | null; warning: string | null }> {
  if (!frozenGatesEnabled()) return { refusal: null, warning: null };
  const snapshot = await readFrozenSnapshot(deps, stateDir);
  if (snapshot === null) return { refusal: null, warning: null };
  const mode = resolveRedFirstMode(parseWorkflowConfig(stateBlob, { strict: true }));
  return frozenAcceptanceOutcome({ ...snapshot, headSha }, mode);
}

/** Invisible-scopes companion: audit with zero synced scopes but scope
 * blocks in spec-tech means execution ran untracked — done must not certify
 * it. Missing/unreadable specs fail open here; thin specs are owned by the
 * depth gate. Gate order lives in lib/build-gates (first refusal wins). */
export function specTechRefusal(
  projectPath: string | null,
  cardId: string,
  currentStage: string,
  trackedScopes: ReturnType<typeof loadCardScopes>,
): string | null {
  if (!projectPath) return null;
  const specTech = latestSpecTech(projectPath, cardId);
  const specCounts = countScopeDialects(specTech?.content ?? null);
  const refusal = doneBuildGates({
    kind: "build",
    stage: currentStage,
    scopes: trackedScopes,
    specMachine: specCounts.machine,
    specHuman: specCounts.human,
    specContent: specTech?.content ?? null,
  });
  if (refusal) return refusal;
  // The same reconciliation rule `scope done` refuses on, at the card's end:
  // spec rows no worker claimed are a document, not work, so `done` cannot
  // certify a stage or a card that never resolved them.
  return cardTaskReconciliationRefusal({ trackedScopes, specContent: specTech?.content ?? null });
}

