import { ERRORS } from "../card-errors.js";
import { decideAskGate } from "../../../lib/question-gate.mjs";
import { parseAskGroups } from "../../../lib/question-batch.mjs";
import { flagValue } from "../../../lib/cli-argv.mjs";
import { englishQuestionContentError } from "../../../lib/question-presentation.mjs";
import { retiredQuestionVocabularyError } from "../../../lib/retired-question-vocabulary.mjs";
import { refuse, type Refusal } from "./cli-contract.js";
import type { CliDeps, PendingAsk } from "./cli-deps.js";

export const ASK_USAGE =
  "Usage: bb stelow ask --thread <thr_id> --question <text> [--multiple] "
  + "--option <label> [--selected] [--recommended] [--needs-note] [--desc <text>] [--preview <text>] [--artifact <path>]...";

export type AskTag = null;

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
  kind: "standard";
  options: AskOption[];
  contract: string | null;
};

export type AskIntent = {
  threadId: string;
  tag: AskTag;
  groups: AskGroup[];
  batched: boolean;
};

/** Parses the ask argv: `--tag` is machine-readable (`scope-adjust`), `--locale`
 * is refused because question content and the card UI are English-only, and
 * repeated `--question` groups become one blocking call. */
export function parseAskIntent(
  argv: string[],
  context: { threadId?: string | null },
): AskIntent | Refusal {
  const threadId = flagValue(argv, "--thread") ?? context.threadId;
  const scanned = scanAskArgv(argv);
  if ("refusal" in scanned) return scanned;
  const tag = askTag(scanned.tag);
  if ("refusal" in tag) return tag;
  const parsed = parseAskGroups(scanned.askArgv);
  if (!threadId) return refuse({ exitCode: 2, stderr: "Missing --thread <thr_id>." });
  if (parsed.error || !parsed.groups)
    return refuse({ exitCode: 2, stderr: parsed.error ?? ASK_USAGE });
  const groups = parsed.groups.map((group) => ({
    question: group.question,
    multiple: group.multiple,
    kind: "standard" as const,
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
    groups,
    batched: groups.length > 1,
  };
}

type AskArgv = { askArgv: string[]; tag: "other" | null } | Refusal;

/** Worker tags are machine-readable: `scope-adjust` for scope IN/OUT confirms.
 * Any other value refuses by name, so a typo never reaches the human as a
 * silent standard question. */
function askTag(raw: "other" | null): { tag: AskTag } | Refusal {
  if (raw === null) return { tag: null };
  return refuse({ exitCode: 2, stderr: "Unknown --tag. Worker questions need no tag." });
}

/** Splits the host flags from the question argv: `--tag` values are collected
 * (the last one wins, like every repeatable flag), `--locale` is refused, and
 * everything else is the question parser's business. */
function scanAskArgv(argv: string[]): AskArgv {
  const askArgv: string[] = [];
  for (let index = 1; index < argv.length; index++) {
    if (argv[index] === "--tag") return refuse({ exitCode: 2, stderr: "Unknown --tag. Worker questions need no tag." });
    if (argv[index] === "--locale")
      return refuse({
        exitCode: 2,
        stderr: "Questions are English-only; do not pass --locale.",
      });
    askArgv.push(argv[index]!);
  }
  return {
    askArgv,
    tag:
      null,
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
): Promise<Refusal | null> {
  const gateCard = deps.getCard(cardId);
  const decision = decideAskGate({
    liveCount: liveAsks.length,
    expiredCount: deps.openExpiredQuestionIds(cardId).length,
    kind: gateCard?.kind,
    intent: gateCard?.intent,
    tag,
    forced: argv.includes("--force"),
    groups,
    reviewMode: null,
  });
  if (decision.allowed) return null;
  return refuse({ exitCode: decision.code, stderr: decision.reason! });
}


