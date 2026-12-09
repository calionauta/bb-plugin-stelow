import { join } from "node:path";
import { ERRORS } from "../card-errors.js";
import { decideAskGate } from "../../../lib/question-gate.mjs";
import {
  recordAskContracts,
  validateAskContracts,
} from "../../../lib/question-contracts.mjs";
import { parseAskGroups } from "../../../lib/question-batch.mjs";
import { flagValue } from "../../../lib/cli-argv.mjs";
import { englishQuestionContentError } from "../../../lib/question-presentation.mjs";
import { retiredQuestionVocabularyError } from "../../../lib/retired-question-vocabulary.mjs";
import { shadowRecord } from "../../../lib/question-ownership.mjs";
import { parseWorkflowConfig } from "../../../lib/workflow-config.mjs";
import { SCOPE_ADJUST_TAG } from "../../../lib/question-gate.mjs";
import { refuse, type Refusal } from "./cli-contract.js";
import type { CliDeps, PendingAsk } from "./cli-deps.js";
import type { WorkerCard } from "../../workers-types.js";

export const ASK_USAGE =
  "Usage: bb stelow ask --thread <thr_id> --owner product|flow|blocked [--tag split|scope-adjust] --question <text> [--multiple] "
  + "--option <label> [--selected] [--recommended] [--needs-note] [--desc <text>] [--preview <text>] [--artifact <path>]...";

/** Machine tags a worker ask can carry. `split` owns split mechanics;
 * `scope-adjust` marks scope IN/OUT confirms for the shape gate. */
export type AskTag = "split" | typeof SCOPE_ADJUST_TAG | null;

// The parsed group keeps the parser's exact option shape (description and
// preview are strings, artifact is `{ path, display } | null`): the renderer
// and the expired-question rows read the same fields.
export type AskOption = {
  label: string;
  description: string;
  preview: string | null;
  artifact: { path: string; display?: string } | null;
  // Opt-out preselection from --selected. Sparse like everywhere downstream:
  // cleanOptions only forwards an explicit true, and the renderer reads
  // absence as unchecked — so the intent must not invent a false either.
  selected?: boolean;
  // Conditional options (--needs-note): submit waits for the note box.
  // Same sparseness as selected — explicit true travels, absence is off.
  needsNote?: boolean;
  // The AI's recommendation (--recommended) as a field rather than only as a
  // phrase in the label, so the form can count, sort and preselect it.
  recommended?: boolean;
};

export type AskGroup = {
  question: string;
  multiple: boolean;
  kind: "split" | "standard";
  options: AskOption[];
  contract: string | null;
};

export type AskIntent = {
  threadId: string;
  tag: AskTag;
  // product | flow | blocked; null when omitted (the gate then refuses when
  // required). Machine tags default to product in gateAsk.
  owner: string | null;
  groups: AskGroup[];
  batched: boolean;
};

/** Parses the ask argv: `--tag` is machine-readable (worker tags are
 * `split` and `scope-adjust`), `--locale` is refused because question content and the card UI are
 * English-only, and repeated `--question` groups become one blocking call. */
export function parseAskIntent(
  argv: string[],
  context: { threadId?: string | null },
): AskIntent | Refusal {
  const threadId = flagValue(argv, "--thread") ?? context.threadId;
  const scanned = scanAskArgv(argv);
  if ("refusal" in scanned) return scanned;
  const tag = askTag(scanned.tag);
  if ("refusal" in tag) return tag;
  const owner = scanned.owner.trim() ? scanned.owner.trim() : null;
  const parsed = parseAskGroups(scanned.askArgv);
  if (!threadId) return refuse({ exitCode: 2, stderr: "Missing --thread <thr_id>." });
  if (parsed.error || !parsed.groups)
    return refuse({ exitCode: 2, stderr: parsed.error ?? ASK_USAGE });
  const groups = parsed.groups.map((group) => ({
    question: group.question,
    multiple: group.multiple,
    kind: tag.tag === "split" ? ("split" as const) : ("standard" as const),
    options: group.options.map((option) => ({
      label: option.label,
      description: option.description,
      preview: option.preview,
      artifact: option.artifact,
      ...(option.selected === true ? { selected: true as const } : {}),
      ...(option.needsNote === true ? { needsNote: true as const } : {}),
      ...(option.recommended === true ? { recommended: true as const } : {}),
    })),
    contract: group.contract ?? null,
  }));
  for (const group of groups) {
    // One door, two content rules: a question in a retired vocabulary is as
    // unanswerable as one written in another language, so the first refusal wins.
    const contentError = englishQuestionContentError(group.question, group.options)
      ?? retiredQuestionVocabularyError(group.question, group.options);
    if (contentError) return refuse({ exitCode: 2, stderr: contentError });
  }
  return {
    threadId,
    tag: tag.tag,
    owner,
    groups,
    batched: groups.length > 1,
  };
}

type AskArgv = {
  askArgv: string[];
  owner: string;
  tag: "split" | typeof SCOPE_ADJUST_TAG | "other" | null;
} | Refusal;

/** Worker tags are machine-readable: `split` for card-split proposals at
 * triage, `scope-adjust` for scope IN/OUT confirms. Any other value refuses
 * by name, so a typo never reaches the human as a silent standard question. */
function askTag(raw: "split" | typeof SCOPE_ADJUST_TAG | "other" | null): { tag: AskTag } | Refusal {
  if (raw === null) return { tag: null };
  if (raw === "split") return { tag: "split" };
  if (raw === SCOPE_ADJUST_TAG) return { tag: SCOPE_ADJUST_TAG };
  return refuse({
    exitCode: 2,
    stderr:
      "Unknown --tag. Worker tags are --tag split (card-split proposals at triage) and --tag scope-adjust (scope IN/OUT confirms).",
  });
}

/** Splits the host flags from the question argv: `--tag` values are collected
 * (the last one wins, like every repeatable flag), `--locale` is refused, and
 * everything else is the question parser's business. */
function scanAskArgv(argv: string[]): AskArgv {
  const tagValues: string[] = [];
  const ownerValues: string[] = [];
  const askArgv: string[] = [];
  for (let index = 1; index < argv.length; index++) {
    if (argv[index] === "--tag") {
      tagValues.push(argv[index + 1] ?? "");
      index++;
      continue;
    }
    if (argv[index] === "--owner") {
      ownerValues.push(argv[index + 1] ?? "");
      index++;
      continue;
    }
    if (argv[index] === "--locale")
      return refuse({
        exitCode: 2,
        stderr: "Questions are English-only; do not pass --locale.",
      });
    askArgv.push(argv[index]!);
  }
  return {
    askArgv,
    owner: ownerValues.length > 0 ? ownerValues[ownerValues.length - 1]! : "",
    tag:
      tagValues.length > 0
        ? (tagValues[tagValues.length - 1] as "split" | typeof SCOPE_ADJUST_TAG | "other")
        : null,
  };
}

type AskCard = { id: string; status: string };

/** The thread must own a card: otherwise the question would surface nowhere
 * and the persist below would silently skip. Refuse fast with the fix (this is
 * almost always a provider session id passed where the bb worker thread id
 * belongs) instead of blaming storage. */
export function askOwningCard(
  deps: CliDeps,
  threadId: string,
): AskCard | Refusal {
  const cardRow = deps.db
    .prepare("SELECT id, status FROM cards WHERE worker_thread_id = ?")
    .get(threadId) as AskCard | undefined;
  if (!cardRow)
    return refuse({
      exitCode: 2,
      stderr: `No card owns thread "${threadId}". Pass your bb worker thread id ($BB_THREAD_ID, a thr_* id — confirm with: echo $BB_THREAD_ID), \
never a provider session id nor a workflow dirHash (sw-*).`,
    });
  if (cardRow.status === "archived")
    return refuse({ exitCode: 2, stderr: ERRORS.cardArchived });
  return cardRow;
}

/** A question may be open through the host interaction service or through the
 * durable recovery fallback. This preflight runs before any intent is
 * recorded: a proposal row alone is never evidence that the person has a
 * visible form to answer. */
export async function verifyAskSurface(
  deps: CliDeps,
  threadId: string,
): Promise<PendingAsk[] | Refusal> {
  const liveAsks = await deps.pendingAsks(threadId);
  if (liveAsks === null)
    return refuse({
        exitCode: 1,
      stderr:
        "Could not verify whether a card question is already open. Retry this same ask once; do not assume a prior question is visible.",
    });
  return liveAsks;
}

/** One dispatcher owns ask-refusal precedence (lib/question-gate): duplicate, then
 * intent, then evidence. Nothing is persisted before this call, so a refusal
 * never pings the human. */
export async function gateAsk(
  deps: CliDeps,
  cardId: string,
  liveAsks: PendingAsk[],
  tag: AskTag,
  groups: AskGroup[],
  argv: string[],
  owner: string | null = null,
): Promise<Refusal | null> {
  const gateCard = deps.getCard(cardId);
  // A machine tag already classifies the ask: split and scope-adjust change
  // scope by definition, so they are product and need no --owner. A standard
  // ask must name its owner; the gate refuses a missing one with both exits.
  const effectiveOwner = owner ?? (tag !== null ? "product" : null);
  const decision = decideAskGate({
    liveCount: liveAsks.length,
    expiredCount: deps.openExpiredQuestionIds(cardId).length,
    kind: gateCard?.kind,
    intent: gateCard?.intent,
    stage: gateCard ? await deps.cardStageSlug(gateCard) : null,
    tag,
    forced: argv.includes("--force"),
    groups,
    reviewMode: gateCard ? await readCardReviewMode(deps, gateCard) : null,
    owner: effectiveOwner ?? undefined,
    ownerRequired: tag === null,
  });
  if (decision.allowed) return null;
  return refuse({ exitCode: decision.code, stderr: decision.reason! });
}

/**
 * Shadow record for a valid `flow` ask. Nothing about the card changes: the ask
 * still opens. The record is an action-log entry (measurement reads it) plus a
 * trail comment naming the rule that would have answered (a person can see and,
 * once enforcing, challenge it). Non-flow owners record nothing.
 */
export function recordShadowOwnership(
  deps: CliDeps,
  cardId: string,
  owner: string | null,
  groups: AskGroup[],
): void {
  const record = shadowRecord({ cardId, owner, groups });
  if (!record) return;
  deps.actions?.record({ kind: "question.ownership", outcome: "ok", cardId, detail: record });
  const answer = record.ruleId ? `rule ${record.ruleId} -> ${record.decision}` : "no rule names it yet";
  deps.logCardComment(
    cardId,
    "card",
    cardId,
    "agent",
    `Decided by the agent (shadow): ${answer}. The ask still reaches you this cycle.`,
  );
}

/**
 * The workflow's own review-mode label, or null when it cannot be read.
 *
 * Null fails the scope gate open: an unreadable state.md must never silence
 * a real ask. Uses the same seams and parser as every other state.md reader
 * (question contracts, review records), so the label means the same thing
 * everywhere it is read.
 */
export async function readCardReviewMode(
  deps: Pick<CliDeps, "bb" | "cardWorkspace" | "workflowStateDir">,
  card: WorkerCard,
): Promise<string | null> {
  if (!card.dir_hash) return null;
  const workspace = await deps.cardWorkspace(card).catch(() => null);
  if (!workspace?.path) return null;
  const stateDir = await deps.workflowStateDir(workspace.path, card.id, card.dir_hash).catch(() => null);
  if (!stateDir) return null;
  const stateFile = await deps.bb.sdk.files.read({ path: join(stateDir, "state.md") }).catch(() => null);
  const text = typeof stateFile?.content === "string" ? stateFile.content : null;
  if (!text) return null;
  try {
    return parseWorkflowConfig(text, { strict: true }).reviewMode ?? null;
  } catch {
    return null;
  }
}

/** Optional contract declaration (lib/question-contracts): links this ask to a
 * question contract for later matching. Validated, never enforced here —
 * unknown ids with a readable checklist refuse with the valid list; without
 * one the ask records raw (fail-open). Split asks carry none (their own
 * mechanics own the semantics). */
export async function declareAskContracts(
  deps: CliDeps,
  cardId: string,
  groups: AskGroup[],
  tag: AskTag,
): Promise<Refusal | null> {
  const declared = groups.filter(
    (group) => typeof group.contract === "string" && group.contract,
  );
  if (tag === "split" && declared.length > 0)
    return refuse({
      exitCode: 2,
      stderr: "Split asks carry no contract id — remove --contract.",
    });
  if (declared.length === 0) return null;
  const checklist = await deps.askContractChecklist(cardId);
  const verdict = validateAskContracts(
    declared.map((group) => ({ contractId: group.contract as string })),
    checklist,
  );
  if (!verdict.ok) return refuse({ exitCode: 2, stderr: verdict.error! });
  recordAskContracts(
    deps.db,
    declared.map((group) => ({
      id: deps.randomId("askc"),
      cardId,
      question: group.question,
      contractId: group.contract as string,
      askedAt: deps.now(),
    })),
  );
  return null;
}

// Split-proposal mechanics live in cli-ask-split; re-exported so callers keep one import.
export { recordSplitProposal, discloseStandardSplit } from "./cli-ask-split.js";
