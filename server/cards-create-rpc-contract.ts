import { z } from "zod";
import { attachmentSchema, composerExecutionSchema } from "./contracts.js";

/**
 * The research-card create entry: the legacy single `strategy` plus the ordered
 * `strategies` pick. Split out of the lifecycle contract so that file stays
 * under the 400-line budget, the same way `cardless-workflow-rpc-contract.ts`
 * already is. The object is spread back into it, in place, so the wire shape
 * and every method key stay unchanged.
 */
export const researchCreateRpcContract = {
  createResearchCard: {
    experimental_description: "Create a research card and optionally start its worker",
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
        // Exactly one of these: the legacy single pick, or the ordered
        // multi-pick the picker now offers. `.strict()` plus this refinement
        // means a caller that sends both is refused rather than silently
        // getting one of them.
        strategy: z.string().min(1).max(60).optional(),
        strategies: z.array(z.string().min(1).max(60)).min(1).max(3).optional(),
        presetId: z.string().nullable().optional(),
        start: z.boolean().default(true),
        execution: composerExecutionSchema.optional(),
      })
      .strict()
      .superRefine((value, ctx) => {
        const multi = Array.isArray(value.strategies) ? value.strategies.length : 0;
        const single = value.strategy ? 1 : 0;
        if (multi > 0 && single > 0) {
          ctx.addIssue({ code: "custom", message: "Send either strategy or strategies, not both." });
        }
        if (multi === 0 && single === 0) {
          ctx.addIssue({ code: "custom", message: "Pick at least one research strategy." });
        }
      }),
    output: z.object({ cardId: z.string(), threadId: z.string().nullable() }),
  },
};
