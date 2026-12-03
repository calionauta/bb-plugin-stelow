import { z } from "zod";
import { optionalInput } from "./rpc-input.js";

const releaseRowSchema = z.object({
  version: z.string(),
  day: z.string(),
  documented: z.boolean(),
  takeaway: z.string().nullable(),
});

const projectReleasesSchema = z
  .object({
    projectId: z.string(),
    name: z.string(),
    state: z.enum(["ok", "no-repo", "no-tags", "no-record", "path-missing", "unreadable"]),
    newest: releaseRowSchema.nullable(),
    releases: z.array(releaseRowSchema),
    undocumentedCount: z.number().int().nonnegative(),
    notesAhead: z.boolean(),
  })
  .strict();

export const projectReleasesContract = {
  projectReleases: {
    experimental_description:
      "Recent releases of one project, or of every project when no id is given",
    input: optionalInput(
      z.object({ projectId: z.string().nullable().optional() }).strict(),
    ),
    output: z.object({ entries: z.array(projectReleasesSchema) }).strict(),
  },
};
