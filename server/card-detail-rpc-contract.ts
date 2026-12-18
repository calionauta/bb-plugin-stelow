import { z } from "zod";
import { gateClockFields } from "./gate-clock-schema.js";
import { EXPOSURE_REASONS } from "../lib/shared-checkout-exposure.mjs";
import {
  attachmentSchema,
  askOptionSchema,
  boundaryShapeSchema,
  cardStatusSchema,
  workerHistoryEntrySchema,
} from "./contracts.js";

/**
 * A boundary question's framing. Resolved from the `[Stelow boundary <id>]`
 * marker against the run's boundary contract, then shaped in lib/ — the card
 * renders `showOptions` and the copy, and never re-derives the rule.
 */
export const cardDetailRpcContract = {
  /**
   * The cross-thread half of "who is in this card's files".
   *
   * A SEPARATE call, and the reason is cost. Answering it needs a
   * `bb thread list --json` (~0.6s) and a `git status` of the checkout, and
   * a card's spawn environment is `project-default` for every host without a
   * New-worktree preset — so folding this into `cardDetail` would put a
   * subprocess on the open-card path for a section that starts closed and that
   * most readers never open. Asked when the reader asks.
   *
   * A managed worktree answers `isolated` without a subprocess at all, because
   * isolation is the reason there is nothing to report.
   */
  sharedCheckoutExposure: {
    experimental_description: "Other BB threads sharing this card's checkout, and which of its held files are dirty there",
    input: z.object({ cardId: z.string() }).strict(),
    output: z.object({
      isolated: z.boolean(),
      threads: z.number(),
      files: z.array(z.string()),
      lines: z.array(z.string()),
      // One list, owned by lib/: a reason the schema does not know cannot be
      // returned, and a reason with no schema cannot have a sentence.
      reason: z.enum(EXPOSURE_REASONS),
    }),
  },
  /**
   * Whether the verify failure parking this card is still the failure to act
   * on: the last test run's HEAD versus the checkout's HEAD now.
   *
   * A SEPARATE call, like `sharedCheckoutExposure` above and for the same
   * reason — the answer costs a subprocess, and most cards never show the
   * notice. Asked when the reader is looking at a decision hero.
   */
  cardDetail: {
    experimental_description: "Full card picture: scopes, questions, artifacts, workers, Git state",
    input: z.object({ cardId: z.string() }).strict(),
    output: z.object({
      card: z.object({
        id: z.string(),
        name: z.string(),
        displayName: z.string(),
        prompt: z.string(),
        intent: z.string(),
        projectId: z.string(),
        projectName: z.string(),
        workspaceKind: z.enum(["project", "exploratory", "worktree"]),
        workspacePath: z.string().nullable(),
        environmentLabel: z.string().nullable(),
        kind: z.enum(["research", "explore"]),
        researchStrategy: z.string().nullable(),
        researchStrategies: z.array(z.string()),
        researchPlan: z.string().nullable(),
        exploreStage: z.string().nullable(),
        status: cardStatusSchema,
        // The board card's gate clock, so the detail's card type stays the board's.
        ...gateClockFields,
        workerThreadId: z.string().nullable(),
        activity: z.enum(["idle", "running", "awaiting-answer", "error", "held"]),
        lastError: z.string().nullable(),
        // The host-read latch (lib/host-read-streak.mjs). Null whenever the host
        // is answering. Deliberately not `activity`: a transport fault is not a
        // verdict, and `last_error` would turn it into a Resume button.
        readMissSince: z.number().nullable(),
        // The host's hold, with its sentence already derived. Null whenever the
        // thread is free, so a consumer reads one nullable rather than
        // re-deriving the reason from the kind.
        hostHold: z.object({
          kind: z.enum(["capacity", "offline", "permission", "scheduled", "queued"]),
          holderId: z.string().nullable(),
          reason: z.string().nullable(),
          queued: z.number(),
          summary: z.string().nullable(),
        }).nullable(),
        needsAttention: z.boolean(),
        hasPendingReview: z.boolean(),
        acceptedAt: z.number().nullable(),
        acceptanceLine: z.string().nullable(),
        presetName: z.string().nullable(),
        presetProviderId: z.string().nullable(),
        presetModelId: z.string().nullable(),
        presetOverridden: z.boolean(),
        updatedAt: z.number(),
        stallCount: z.number(),
        presetId: z.string(),
        workerPresetId: z.string().nullable(),
        presetRestartPending: z.boolean(),
        leadMs: z.number().nullable(),
        cycleMs: z.number().nullable(),
      }),
      attachments: z.array(
        attachmentSchema.extend({
          display: z.string(),
          relPath: z.string().nullable(),
          absolutePath: z.string(),
          hostId: z.string().nullable(),
        }),
      ),
      mentionedFiles: z.array(
        z.object({
          path: z.string(),
          display: z.string(),
          absolutePath: z.string(),
          hostId: z.string(),
          relPath: z.string().nullable(),
        }),
      ),
      comments: z.array(
        z.object({
          id: z.string(),
          target: z.enum(["card", "scope", "task"]),
          targetId: z.string(),
          author: z.enum(["user", "agent"]),
          body: z.string(),
          createdAt: z.number(),
        }),
      ),
      pendingQuestions: z.array(
        z.object({
          id: z.string(),
          title: z.string(),
          question: z.string(),
          multiple: z.boolean(),
          kind: z.enum(["standard", "split"]),
          // A boundary question's framing, decided in lib/ from the boundary's
          // `kind` and sent whole so the card renders instead of
          // re-implementing the rule. Null for an ordinary question.
          boundary: boundaryShapeSchema.nullable(),
          options: z.array(askOptionSchema),
          expiresAt: z.number().nullable(),
          staleness: z
            .object({
              docRevised: z.boolean(),
              docRemoved: z.boolean(),
              checkoutMoved: z.boolean(),
              commitCount: z.number(),
              touchedPaths: z.array(z.string()),
            })
            .nullable()
            .optional(),
        }),
      ),
      expiredQuestions: z.array(
        z.object({
          id: z.string(),
          question: z.string(),
          multiple: z.boolean(),
          kind: z.enum(["standard", "split"]),
          options: z.array(askOptionSchema),
          expiredAt: z.number(),
          staleness: z
            .object({
              docRevised: z.boolean(),
              docRemoved: z.boolean(),
              checkoutMoved: z.boolean(),
              commitCount: z.number(),
              touchedPaths: z.array(z.string()),
            })
            .nullable()
            .optional(),
        }),
      ),
      // Who else holds this card's files, asked on purpose rather than
      // reported after a collision. Derived from the claim ledger the lock
      // protocol already enforces, so it adds no new state and no new rule.
      // `isolated` says why the answer is empty on a managed worktree:
      // nothing can reach those files, and saying nothing is the honest
      // answer rather than a silent one.
      fileOccupancy: z.object({
        isolated: z.boolean(),
        lines: z.array(z.string()),
        shared: z.number(),
      }),
      artifacts: z.array(
        z.object({
          stage: z.string(),
          kind: z.string(),
          role: z.enum(["deliverable", "evidence"]),
          path: z.string(),
          display: z.string(),
          generatedAt: z.string(),
          absolutePath: z.string(),
          hostId: z.string(),
          note: z.string().nullable().optional(),
          // A mark bound to the version in `generatedAt`, not a checkbox.
          // `reviewed` means the mark matches the file on the card; `stale`
          // means a mark exists but the file changed since it was written
          // (`reviewState` in lib/artifact-review.mjs).
          reviewed: z.boolean(),
          stale: z.boolean(),
        }),
      ),
      // "3 of 7 reviewed · 1 reviewed before the file changed", or null when
      // the card has no artifacts. One derived line, so the section and the
      // rows cannot disagree about how much has been read.
      reviewLine: z.string().nullable(),
      workerHistory: z.array(workerHistoryEntrySchema),
      // Environment of the worker thread: enables workspace-kind file links
      // (the official viewer with comments). Host-kind links fail for
      // exploratory workspaces, which live outside provisioned environments.
      fileEnvironmentId: z.string().nullable(),
      githubLink: z
        .object({
          repo: z.string(),
          number: z.number().int().positive(),
          url: z.string(),
          postedAt: z.number().nullable(),
        })
        .nullable(),
    }),
  },
};
