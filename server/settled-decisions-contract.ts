import { z } from "zod";

// The settled-decisions read, as a wire shape.
//
// Its own module rather than a block inside `card-detail-rpc-contract.ts`: that
// file measures 396 of its 400 lines, and a four-member union is the kind of
// thing that would quietly spend the last four. A fragment of its own keeps the
// headroom and keeps this shape readable next to the reader that produces it.

const settledRefusal = z.object({
  kind: z.enum(["record", "file", "corpus"]),
  files: z.array(z.string()),
  field: z.string().nullable(),
  value: z.string().nullable(),
  reason: z.string(),
  door: z.string(),
});

const settledRow = z.object({
  id: z.string(),
  title: z.string(),
  author: z.string(),
  date: z.string(),
  path: z.string(),
  head: z.string(),
  supersedes: z.array(z.string()),
});

const common = {
  head: z.string().nullable(),
  recordedHead: z.string().nullable(),
  // Which repository the read came from: a live workspace, or the commit the
  // card recorded after its checkout was discarded. The caption depends on it.
  source: z.enum(["workspace", "recorded"]).optional(),
};

// Four members, disjoint by construction: `unreadable` carries a cause, `empty`
// carries nothing, `refused` carries refusals only, `populated` carries rows and
// may also carry refusals above them. `retired` rides on `empty` and `populated`
// because it is what separates "nothing is committed" from "everything
// committed is superseded": without it those two facts share one shape and the
// section can only state one of them.
export const settledDecisionsReadSchema = z.discriminatedUnion("state", [
  z.object({
    state: z.literal("unreadable"),
    cause: z.enum(["no-workspace", "not-a-repo", "unborn-head", "exec-failed", "timeout"]),
    ...common,
  }),
  z.object({
    state: z.literal("empty"),
    head: z.string(),
    recordedHead: z.string().nullable(),
    retired: z.number(),
    source: z.enum(["workspace", "recorded"]).optional(),
  }),
  z.object({
    state: z.literal("refused"),
    head: z.string(),
    recordedHead: z.string().nullable(),
    refusals: z.array(settledRefusal),
    retired: z.number(),
    source: z.enum(["workspace", "recorded"]).optional(),
  }),
  z.object({
    state: z.literal("populated"),
    head: z.string(),
    recordedHead: z.string().nullable(),
    records: z.array(settledRow),
    refusals: z.array(settledRefusal),
    remaining: z.number(),
    retired: z.number(),
    // Without these the schema strips them on the way out and the capped hint
    // silently falls back to the page's own span.
    oldestDate: z.string().optional(),
    truncated: z.boolean().optional(),
    listedPaths: z.number().optional(),
    source: z.enum(["workspace", "recorded"]).optional(),
  }),
]);

export const settledDecisionsRpcContract = {
  settledDecisions: {
    experimental_description: "Committed settled decisions read at one git commit",
    input: z.object({ cardId: z.string() }).strict(),
    output: settledDecisionsReadSchema,
  },
};
