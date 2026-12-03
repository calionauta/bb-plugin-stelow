/**
 * The release read behind `projectReleases`.
 *
 * One project or the fleet from the same handler: `null` means "every project
 * the host knows", which is what the board asks for when no filter is set. The
 * projects list is the host's own, so a project the board shows is a project the
 * reader can answer for.
 *
 * Built at module scope, beside `buildFlowMetrics`, because the seam is real: a
 * project that cannot be read is one line on a board that still renders, never a
 * failed call.
 */
import { type BbPluginApi } from "@get-bb/plugin-sdk";
import { projectRoot } from "./root-paths.js";
import {
  readFleetReleases,
  readOneRelease,
  type ReleaseProject,
} from "./project-releases.js";

type ReleaseInput = { projectId?: string | null };

async function resolveProjects(
  bb: BbPluginApi,
  input: ReleaseInput,
): Promise<ReleaseProject[]> {
  // A failed list is a failed call, not an empty fleet: catching it here would
  // answer "no project has a release record" to a board whose host just could
  // not say. The chip's own failure sentence is the honest one.
  const list = await bb.sdk.projects.list();
  if (input.projectId) {
    const found = list.find((project) => project.id === input.projectId);
    if (!found) {
      // An id no project answers to is a caller bug, not a project state, so it
      // refuses instead of reading as "not a repository" about a project that
      // does not exist. The door it names is the board's own project filter.
      throw new Error(
        `No project matches id ${input.projectId}. Pick an existing project on the board.`,
      );
    }
    return [
      {
        projectId: found.id,
        name: found.name,
        path: await projectRoot(bb, found.id),
      },
    ];
  }
  return Promise.all(
    list.map(async (project) => ({
      projectId: project.id,
      name: project.name,
      path: await projectRoot(bb, project.id),
    })),
  );
}

/** The handler the RPC table registers. */
export async function buildProjectReleases(bb: BbPluginApi, input: ReleaseInput) {
  const projects = await resolveProjects(bb, input ?? {});
  if (projects.length === 1 && input?.projectId) {
    const single = await readOneRelease(projects[0]!);
    return { entries: [single] };
  }
  return { entries: await readFleetReleases(projects) };
}
