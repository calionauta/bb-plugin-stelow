import { splitQuestionText } from "../../../lib/question-presentation.mjs";
import {
  SPLIT_KEEP_LABEL,
  splitEligibility,
  validateSplitAskOptions,
  validateSplitSlices,
  withStandardSplitDisclosure,
} from "../../../lib/split-proposal.mjs";
import { refuse, type Refusal } from "./cli-contract.js";
import type { CliDeps } from "./cli-deps.js";
import type { AskGroup, AskOption } from "./cli-ask-gate.js";

/** A split proposal ask (lib/split-proposal): options are proposed child
 * cards, recorded by the host and executed by `bb stelow split` after
 * approval. Validated and stored BEFORE the blocking call — a refused shape
 * never pings the human. */
export async function recordSplitProposal(
  deps: CliDeps,
  cardId: string,
  groups: AskGroup[],
): Promise<Refusal | null> {
  const shape = splitAskShape(groups);
  if (shape) return shape;
  const gate = await splitAskGate(deps, cardId);
  if (gate) return gate;
  return persistSplitProposal(deps, cardId, groups[0]!);
}

/** A split ask is exactly one multi-select question: the proposed cards are
 * its options, plus one keep option the renderer and the executor own. */
function splitAskShape(groups: AskGroup[]): Refusal | null {
  if (groups.length !== 1)
    return refuse({
      exitCode: 2,
      stderr:
        'A split ask carries exactly one question: the proposed cards as its options, plus one "Keep as one card" option.',
    });
  if (!groups[0]!.multiple)
    return refuse({
      exitCode: 2,
      stderr:
        "A split ask must use --multiple so the user can approve more than one substantial deliverable (or choose Keep as one card).",
    });
  return null;
}

/** Single-source split gate (lib/split-proposal): state.md is truth, never the
 * DB cache. */
async function splitAskGate(
  deps: CliDeps,
  cardId: string,
): Promise<Refusal | null> {
  const splitCard = deps.getCard(cardId);
  if (!splitCard) return refuse({ exitCode: 2, stderr: `Unknown card "${cardId}".` });
  const gate = splitEligibility({
    kind: splitCard.kind,
    stage: await deps.cardStageSlug(splitCard),
  });
  if (!gate.ok) return refuse({ exitCode: 2, stderr: gate.error! });
  return null;
}

function persistSplitProposal(
  deps: CliDeps,
  cardId: string,
  group: AskGroup,
): Refusal | null {
  const options = group.options;
  const invalidOptions = validateSplitAskOptions(options);
  if (invalidOptions) return refuse({ exitCode: 2, stderr: invalidOptions });
  const slices = proposedSlices(options);
  const invalid = validateSplitSlices(slices);
  if (invalid) return refuse({ exitCode: 2, stderr: invalid });
  // The worker supplies the candidate slices, but the host owns the irreversible
  // semantics. State each consequence once: candidates are a multi-select,
  // while the keep option is an exclusive alternative handled by the renderer
  // and the split executor.
  group.question = splitQuestionText(group.question);
  deps.db
    .prepare(
      "INSERT OR REPLACE INTO split_proposals (card_id, question, slices, selected, asked_at, answered_at, consumed_at, created) VALUES \
(?, ?, ?, NULL, ?, NULL, NULL, '[]')",
    )
    .run(cardId, group.question, JSON.stringify(slices), deps.now());
  return null;
}

/** The proposed child cards: every option except the keep option, which is
 * the human's veto rather than a slice. */
function proposedSlices(
  options: AskOption[],
): Array<{ title: string; desc: string | undefined }> {
  return options
    .filter(
      (option) => option.label.trim().toLowerCase() !== SPLIT_KEEP_LABEL.toLowerCase(),
    )
    .map((option) => ({ title: option.label, desc: option.description }));
}

/** Standard questions at the split point read like split decisions but
 * execute nothing: host-append the consequence disclosure to every group (live
 * form and persisted expired rows carry it alike), decided through the same
 * shared gate on slug truth. */
export async function discloseStandardSplit(
  deps: CliDeps,
  cardId: string,
  groups: AskGroup[],
): Promise<void> {
  const card = deps.getCard(cardId);
  const stage = card ? await deps.cardStageSlug(card) : null;
  if (!card) return;
  const gate = splitEligibility({ kind: card.kind, stage });
  if (!gate.ok) return;
  for (const group of groups)
    group.question = withStandardSplitDisclosure(group.question);
}
