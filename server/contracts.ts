import { z } from "zod";

/**
 * Two status vocabularies, where there was one list pretending to be both.
 *
 * This file used to export a single `statusSchema` with twelve values, and every
 * caller used it for whatever status it had in hand. That is why it had twelve:
 * it was a union of card statuses plus `planning` and `approved`, which belong
 * to neither — `approved` is a scope MAP status and
 * `planning` is a stage name. A single enum serving two axes is the collision the
 * vocabulary work exists to end, and it had a second life as the only status
 * validator at the RPC boundary, where it refused nothing, because it accepted
 * anything anyone might send.
 *
 * The union also hid the more useful failure: nothing can reach `planning` or
 * `approved` as a status at all, and an enum admitting unreachable values cannot
 * fail fast on a reachable one.
 *
 * **These are written out rather than derived from `CARD_STATUSES` and
 * `TRACKABLE_STATUSES`, and that is not laziness.** A `.ts` file cannot derive a
 * type from a `lib/*.mjs` constant in this tree: importing the module by
 * extension resolves its runtime and its declarations as two unrelated type
 * identities, which propagates a nominal mismatch through the whole RPC type
 * graph and fails `tsc` far from the import that caused it. Deriving was tried
 * and reverted; `tests/status-axis-boundary.test.mjs` pins both lists to the
 * machine instead, so the duplication cannot drift and the constraint is recorded
 * rather than rediscovered.
 *
 * Split rather than narrowed: narrowing to a card's own list would have broken every
 * scope, task, workflow and workflow phase, which are separate statuses and legitimately
 * hold `blocked`, `done`, `skipped`, `escalated` and `failed`.
 */
export const cardStatusSchema = z.enum([
  "draft",
  "pending",
  "in-progress",
  "completed",
  "archived",
]);

/**
 * A boundary question's framing.
 *
 * Resolved from the `[Stelow boundary <id>]` marker against the run's boundary
 * contract, then shaped in lib/ — the card renders `showOptions` and the copy,
 * and never re-implements the rule. Null for an ordinary question.
 */
export const boundaryShapeSchema = z.object({
  kind: z.enum(["reaction", "confirmation"]),
  showOptions: z.boolean(),
  heading: z.string(),
  notice: z.string().nullable(),
});

/**
 * A thread's token usage, in per-leg detail.
 *
 * Declared once because it was declared twice, and the leg set is exactly the
 * kind of detail that rots quietly: a leg added for a child thread and not for
 * the parent renders as "no usage" on the run it belongs to. Nullable per leg,
 * not optional — a leg nobody reported is unknown, and a zero there would read
 * as "this cost nothing".
 */
export const tokenBreakdownSchema = z
  .object({
    input: z.number().nullable(),
    output: z.number().nullable(),
    cached: z.number().nullable(),
    reasoning: z.number().nullable(),
    total: z.number().nullable(),
  })
  .nullable();

export const attachmentSchema = z
  .object({
    path: z.string().min(1).max(4_000),
    type: z.enum(["localFile", "localImage"]),
  })
  .strict();

// What the user picked in the NewThreadComposer when opening a card. The
// composer's default* props are seeds only — every field stays changeable —
// so creation must carry the submitted choice instead of spawning the
// band/default preset. One schema shared by createCard, createResearchCard
// and createExploreCard; the merge rules live in lib/composer-execution.
export const composerExecutionSchema = z
  .object({
    providerId: z.string().min(1).max(60).optional(),
    model: z.string().min(1).max(120).optional(),
    reasoningLevel: z.string().min(1).max(20).optional(),
    permissionMode: z.enum(["accept-edits", "auto", "full"]).optional(),
    serviceTier: z.enum(["default", "fast"]).optional(),
    executionInputSources: z
      .object({
        providerId: z.enum(["explicit", "client-preference"]).optional(),
        model: z.enum(["explicit", "client-preference"]).optional(),
        reasoningLevel: z.enum(["explicit", "client-preference"]).optional(),
        permissionMode: z.enum(["explicit", "client-preference"]).optional(),
        serviceTier: z.enum(["explicit", "client-preference"]).optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

// Ask option detail (mirrors the Option schema in
// worker ask patterns): preview is the inline glance,
// artifact the openable source of truth. Both nullable so label-only
// options (and every historical row) keep working unchanged.
export const askArtifactSchema = z.object({
  path: z.string(),
  display: z.string(),
  absolutePath: z.string().nullable(),
  hostId: z.string().nullable(),
});
export const askOptionSchema = z.object({
  label: z.string(),
  description: z.string(),
  preview: z.string().nullable(),
  artifact: askArtifactSchema.nullable(),
  // True when the document was NOT attached to this option — it was
  // inherited from a sibling, or recovered from the stage manifest because
  // the ask attached nothing at all. Without this the card presents one
  // document as if it were the evidence for every option, which reads as a
  // broken control rather than as the recovery it is.
  artifactInherited: z.boolean(),
  // Sparse like the producer (`cleanOptions` in lib/question-batch): an
  // explicit true travels, absence means off. Declared here because zod
  // STRIPS unknown keys, so without this line the flags were silently
  // dropped on the way out of cardDetail while the renderer kept reading
  // them — every opt-out confirm (scope IN/OUT) rendered unchecked, which
  // inverts its meaning: "keeping means doing nothing" became "nothing is
  // kept", and the shape the ask declared was unreadable at the card.
  // A plain boolean, not a literal true: the readers test `=== true`
  // (lib/question-batch `preselectedAnswers`, batch-types "absent or false
  // reads as unchecked"), so a producer that spells out `false` must parse
  // rather than fail the whole cardDetail payload.
  selected: z.boolean().optional(),
  // A conditional option ("trim the scope — tell me which"): submit waits
  // for the note box. Lost the same way `selected` was, so the marker and
  // the field-level refusal never reached a reader served by this contract.
  needsNote: z.boolean().optional(),
  // The recommendation as DATA, not only as a phrase in `label` (issue #384).
  // Counted by `askShapeRefusal` for the one-per-radio rule, and what lets the
  // form sort, preselect, or offer "take the recommendations" as one action.
  // Sparse like its siblings: absence means "not recommended".
  recommended: z.boolean().optional(),
});

export const pluginUpdateSchema = z.object({
  outcome: z.enum(["checking", "update-available", "current", "incompatible", "pinned", "unavailable"]),
  installed: z.string().nullable(),
  installedDisplay: z.string().nullable(),
  candidate: z.string().nullable(),
  candidateDisplay: z.string().nullable(),
  detail: z.string().nullable(),
  checkedAt: z.number().nullable(),
});

// Newest GitHub release known for installs BB cannot update (supplement to
// the BB verdict, never a competitor): shared by buildInfo and
// checkPluginUpdate so a forced re-check delivers both halves together.
export const githubReleaseSchema = z.object({
  tag: z.string(),
  url: z.string(),
  checkedAt: z.number(),
  newer: z.boolean(),
});

/**
 * One worker's history row, as the card detail panel receives it.
 *
 * Lifted out of `card-detail-rpc-contract.ts` when that file crossed the repository's
 * 400-line budget, which is the budget working: the row is a shape of its own, shared
 * with the contracts module, not a detail of the card-detail response.
 *
 * `tokenUsageSource` is declared because zod strips undeclared
 * keys — a field that is not named here never reaches the UI that would show it, which
 * is how the token provenance crossed three files and vanished at this boundary.
 */
export const workerHistoryEntrySchema = z.object({
  
        threadId: z.string(),
        presetName: z.string().nullable(),
        startedAt: z.number(),
        endedAt: z.number().nullable(),
        endedReason: z.string().nullable(),
        tokenUsage: z.number().nullable(),
        // The provenance of `tokenUsage`, and it has to cross the RPC boundary or
        // the UI cannot tell an estimate from a measurement: a zod object strips
        // undeclared keys, so the field travelled all the way here and was
        // silently dropped, leaving every row labelled "provider-reported".
        tokenUsageSource: z.enum(["provider", "context-estimate"]).nullable(),
        tokenBreakdown: tokenBreakdownSchema,
        children: z.array(
          z.object({
            threadId: z.string(),
            title: z.string().nullable(),
            status: z.string(),
            providerId: z.string().nullable(),
            tokenUsage: z.number().nullable(),
            tokenBreakdown: tokenBreakdownSchema,
          }),
        ),
});

/**
 * The answer doors' shared result: the answers, and what the resume did.
 *
 * Both doors (`answerQuestions`, `answerExpiredQuestions`) commit the answers
 * first and wake the worker second, so the two facts are reported apart. A
 * `null` delivery is not "nothing happened" — it is a refusal, where nothing
 * was attempted, and it must not borrow the words of a failed attempt.
 *
 * `deliveryLine` is the sentence the reader sees, composed once in
 * `lib/answer-delivery.mjs`. A client that re-words it would be a second source
 * of truth for the same fact.
 */
export const answerResultSchema = z.object({
  ok: z.boolean(),
  answered: z.number(),
  error: z.string().nullable(),
  delivery: z.enum(["sent", "queued", "refused"]).nullable(),
  deliveryLine: z.string().nullable(),
});
