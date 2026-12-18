import { z } from "zod";
import { NO_INPUT } from "./rpc-input.js";
import { researchCreateRpcContract } from "./cards-create-rpc-contract.js";
import { BOARD_MOVE_COLUMNS } from "../lib/tracks.mjs";
import { answerResultSchema, attachmentSchema, composerExecutionSchema } from "./contracts.js";

export const lifecycleRpcContract = {
  addCardComment: {
    experimental_description:
      "Comment on a card, scope, or task; the worker sees it now, or with the next answer while a question waits",
    input: z
      .object({
        cardId: z.string(),
        target: z.enum(["card", "scope", "task"]),
        targetId: z.string(),
        body: z.string().min(1).max(10_000),
      })
      .strict(),
    output: z.object({
      commentId: z.string(),
      error: z.string().nullable(),
      /** `rides-answer` while a question waits: the comment is saved, not sent. */
      delivery: z.enum(["sent", "queued", "rides-answer", "saved"]).nullable(),
      deliveryLine: z.string().nullable(),
    }),
  },
  cancelCard: {
    experimental_description: "Stop the worker and archive the card; history preserved",
    input: z.object({ cardId: z.string() }).strict(),
    output: z.object({ archived: z.boolean() }),
  },
  deleteCard: {
    experimental_description: "Hard-delete an archived card, its rows, and its run files",
    input: z.object({ cardId: z.string() }).strict(),
    output: z.object({ deleted: z.boolean(), error: z.string().nullable() }),
  },
  deleteArchivedCards: {
    experimental_description: "Hard-delete a set of archived cards, reporting each outcome",
    input: z.object({ cardIds: z.array(z.string()).min(1).max(200) }).strict(),
    output: z.object({
      deleted: z.array(z.string()),
      failed: z.array(z.object({ cardId: z.string(), error: z.string() })),
    }),
  },
  retryWorker: {
    experimental_description: "Nudge the same worker in place; nothing resets",
    input: z.object({ cardId: z.string() }).strict(),
    output: z.object({ ok: z.boolean(), error: z.string().nullable() }),
  },
  restartWorker: {
    experimental_description: "Fresh worker thread on the current preset without moving the card",
    input: z.object({ cardId: z.string() }).strict(),
    output: z.object({ ok: z.boolean(), error: z.string().nullable() }),
  },
  startWorker: {
    experimental_description: "Start a parked inbox card's worker",
    input: z.object({ cardId: z.string() }).strict(),
    output: z.object({ ok: z.boolean(), error: z.string().nullable() }),
  },
  moveCard: {
    experimental_description: "Move a card between board columns, Bucket rules enforced",
    input: z.object({ cardId: z.string(), status: z.enum(BOARD_MOVE_COLUMNS as [string, ...string[]]) }).strict(),
    output: z.object({ ok: z.boolean(), error: z.string().nullable() }),
  },
  restoreCard: {
    experimental_description: "Restore an archived card to its previous column with a fresh worker; drag never restores",
    input: z.object({ cardId: z.string() }).strict(),
    output: z.object({ ok: z.boolean(), error: z.string().nullable() }),
  },
  researchStrategies: {
    experimental_description: "Research strategy catalog: labels, skills, keywords",
    input: NO_INPUT,
    output: z.object({
      strategies: z.array(
        z.object({
          id: z.string(),
          label: z.string(),
          skill: z.string(),
          blurb: z.string(),
          emoji: z.string(),
          keywords: z.array(z.string()),
        }),
      ),
    }),
  },
  ...researchCreateRpcContract,
  createExploreCard: {
    experimental_description: "Create an explore card for one technique and optionally start it",
    input: z
      .object({
        projectId: z.string(),
        // Optional, not merely unconstrained. `selectCardEnvironment` returns
        // the workspace's own environment whenever the request is absent or
        // unrecognised, so every creator genuinely answers "the project
        // default" — but a non-optional property is what the host's schema
        // derivation reports as REQUIRED. The host's plugin probe omits it and
        // was refused at validation for a call the handler supports, which
        // surfaced as "rpc createCard failed" on the plugin's own status line:
        // the one place a person looks to see whether a plugin is healthy.
        environment: z.unknown().optional(),
        prompt: z.string().min(1).max(20_000),
        attachments: z.array(attachmentSchema).max(20).default([]),
        stageId: z.string().min(1).max(60),
        presetId: z.string().nullable().optional(),
        start: z.boolean().default(true),
        execution: composerExecutionSchema.optional(),
      })
      .strict(),
    output: z.object({ cardId: z.string(), threadId: z.string().nullable() }),
  },
  stageCatalog: {
    experimental_description: "Explore technique catalog: labels, skills, keywords",
    input: NO_INPUT,
    output: z.object({
      stages: z.array(
        z.object({
          id: z.string(),
          label: z.string(),
          skill: z.string(),
          emoji: z.string(),
          blurb: z.string(),
          keywords: z.array(z.string()),
        }),
      ),
    }),
  },
  researchIndex: {
    experimental_description: "Research index with ranked opportunities and round readiness",
    input: z.object({ cardId: z.string() }).strict(),
    output: z.object({
      found: z.boolean(),
      indexPath: z.string().nullable(),
      content: z.string().nullable(),
      truncated: z.boolean(),
      opportunities: z.array(
        z.object({ id: z.string(), title: z.string(), checked: z.boolean(), group: z.string().nullable() }),
      ),
      rounds: z.array(
        z.object({
          n: z.number(),
          strategyId: z.string(),
          label: z.string(),
          emoji: z.string(),
          at: z.string(),
          status: z.enum(["ready", "pending", "missing"]),
          missing: z.array(z.string()),
          substeps: z.array(
            z.object({ slug: z.string(), status: z.enum(["ready", "missing", "invalid", "needs-depth"]) }),
          ),
          files: z.array(
            z.object({
              display: z.string(),
              path: z.string(),
              absolutePath: z.string(),
              hostId: z.string(),
              generatedAt: z.string(),
            }),
          ),
        }),
      ),
      error: z.string().nullable(),
    }),
  },
  fanOutResearch: {
    experimental_description: "Fan checked index opportunities out into research cards",
    input: z
      .object({ cardId: z.string(), opportunityIds: z.array(z.string().min(1).max(120)).min(1).max(20) })
      .strict(),
    output: z.object({
      ok: z.boolean(),
      created: z.array(z.object({ cardId: z.string(), title: z.string() })),
      error: z.string().nullable(),
    }),
  },
  suggestResearchStrategies: {
    experimental_description: "Suggest research strategies for a request via the configured decision route",
    input: z.object({ prompt: z.string().min(1).max(20_000) }).strict(),
    output: z.object({
      picks: z.array(z.object({ id: z.string(), label: z.string(), emoji: z.string() })),
      source: z.enum(["api", "rules"]),
      reason: z.string(),
    }),
  },
  runResearchStrategy: {
    experimental_description: "Run one more research strategy round on a card",
    input: z.object({ cardId: z.string(), strategy: z.string().min(1).max(60) }).strict(),
    output: z.object({ ok: z.boolean(), strategy: z.string().nullable(), error: z.string().nullable() }),
  },
  promoteCard: {
    experimental_description: "Turn an exploratory card into a real BB project, files in place",
    input: z.object({ cardId: z.string(), name: z.string().min(1).max(120) }).strict(),
    output: z.object({
      ok: z.boolean(),
      projectId: z.string().nullable(),
      projectName: z.string().nullable(),
      threadId: z.string().nullable(),
      error: z.string().nullable(),
    }),
  },
  answerExpiredQuestions: {
    experimental_description: "Answer timed-out questions from the card, all-or-nothing like live",
    input: z
      .object({
        cardId: z.string(),
        answers: z
          .array(
            z.object({
              questionId: z.string().min(1).max(200),
              answers: z.array(z.string().min(1).max(10_000)).min(1).max(20),
            }),
          )
          .min(1)
          .max(12),
      })
      .strict(),
    output: answerResultSchema,
  },
};
