import { z } from "zod";
import { optionalInput } from "./rpc-input.js";

/**
 * The Bucket's triage sweep, as an RPC of its own.
 *
 * It is deliberately NOT folded into `listCards`: the board's tile read runs on
 * every poll and must stay one statement, while the sweep forks `git grep` and
 * `git log` once per quoted string. The board therefore decides *when* the sweep
 * runs (the reader presses it), and the sweep answers in one payload — every
 * verdict per card, plus the summary that says when it last ran and what it
 * could not decide.
 *
 * The input is a project id and nothing else: the card list comes from the
 * server's own bucket read, so a caller cannot ask the sweep to check cards the
 * board is not showing, and cannot smuggle text in to be grepped.
 */
const bucketFlagSchema = z.object({
  kind: z.enum(["duplicate", "present", "removed", "unmerged", "never"]),
  label: z.string(),
  evidence: z.string(),
});

const triageVerdictSchema = z.object({
  flags: z.array(bucketFlagSchema),
  unchecked: z.array(z.string()),
});

export const bucketTriageRpcContract = {
  bucketTriage: {
    experimental_description:
      "Check the Bucket for repeated requests and for strings already on master, with the evidence behind each flag",
    input: optionalInput(z.object({ projectId: z.string().nullable().optional() }).strict()),
    output: z.object({
      /** Per card id, and only for cards with a flag or something unchecked. */
      verdicts: z.record(z.string(), triageVerdictSchema),
      summary: z.object({
        ranAt: z.number(),
        /** The ref the repository read used; null when nothing could be read. */
        ref: z.string().nullable(),
        cardsChecked: z.number(),
        duplicatePairs: z.number(),
        flagged: z.number(),
      }),
      /**
       * The classes this check cannot decide without a model, named on the
       * surface rather than left to look like "no findings".
       */
      undecidable: z.array(z.string()),
      /** Why no repository read happened, when that is the case; else null. */
      unavailable: z.string().nullable(),
    }),
  },
};
