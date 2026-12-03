/**
 * Reading a project's releases from git, strictly.
 *
 * This is a sibling of `runGitIn` (server/runtime/git-evidence.ts), not an edit
 * to it. That runner's contract collapses every failure into an empty success,
 * which is fine for the five card surfaces that read "did anything change" and
 * fatal for this one: an unreadable repository must be a sentence the reader
 * can act on, never an empty release list. Two runners with different contracts
 * is the accepted cost of telling those two facts apart.
 *
 * Two commands per project, both bounded: `for-each-ref` for the tag spine, and
 * one `cat-file`/`show` pair for the changelog blob at the newest *release*
 * tag — which is also the copy that documents the releases below it. "Newest
 * release tag" is the first row after the shared version filter, never the
 * first ref git prints: a `nightly-…` or `archive/…` tag can be newer than
 * every version tag and carries no changelog, and reading there would call a
 * documented release undocumented.
 */
import { execFile } from "node:child_process";
import { realpath, stat } from "node:fs/promises";
import { promisify } from "node:util";
import {
  buildReleaseRows,
  normalizeVersion,
  releaseTags,
  type ReleaseRow,
} from "../../lib/project-releases.mjs";

const run = promisify(execFile);

const GIT_TIMEOUT_MS = 10_000;
const GIT_MAX_BUFFER = 4 * 1024 * 1024;
const FLEET_DEADLINE_MS = 15_000;
/** Projects read at once. The deadline bounds the answer; this bounds the work. */
const PROJECT_CONCURRENCY = 4;
const CHANGELOG_FILES = ["CHANGELOG.md", "Changelog.md"];

export type ProjectReleaseState =
  | "ok"
  | "no-repo"
  | "no-tags"
  | "no-record"
  | "path-missing"
  | "unreadable";

export type ProjectReleases = {
  projectId: string;
  name: string;
  state: ProjectReleaseState;
  newest: ReleaseRow | null;
  releases: ReleaseRow[];
  undocumentedCount: number;
  notesAhead: boolean;
};

export type ReleaseProject = { projectId: string; name: string; path: string | null };

/** The calendar day of a unix stamp, computed once so no component can disagree. */
export function dayOfUnix(stamp: number): string {
  if (!Number.isFinite(stamp) || stamp <= 0) return "";
  return new Date(stamp * 1000).toISOString().slice(0, 10);
}

type GitResult = { ok: boolean; stdout: string; code: number; aborted: boolean };

/** How a git command is run. Injectable so a test can count what is spawned. */
export type GitRunner = (
  cwd: string,
  args: string[],
  signal?: AbortSignal,
) => Promise<GitResult>;

/** Options shared by every read, so the runner and the signal travel together. */
export type ReadOptions = { signal?: AbortSignal; exec?: GitRunner };

async function runGit(cwd: string, args: string[], signal?: AbortSignal): Promise<GitResult> {
  try {
    const { stdout } = await run("git", args, {
      cwd,
      timeout: GIT_TIMEOUT_MS,
      maxBuffer: GIT_MAX_BUFFER,
      encoding: "utf8",
      signal,
    });
    return { ok: true, stdout, code: 0, aborted: false };
  } catch (error) {
    const abortError = (error as { name?: unknown }).name === "AbortError";
    const raw = (error as { code?: unknown }).code;
    return {
      ok: false,
      stdout: "",
      code: typeof raw === "number" ? raw : 1,
      aborted: abortError,
    };
  }
}

/**
 * Whether the path itself is a repository root — git discovers upward, so this
 * is asked. Both sides go through `realpath`, because a symlinked checkout or a
 * trailing `/.` compares unequal to git's own answer while naming one place.
 */
async function isRepoRoot(path: string, options: ReadOptions): Promise<boolean> {
  const result = await (options.exec ?? runGit)(path, ["rev-parse", "--show-toplevel"], options.signal);
  if (!result.ok) return false;
  const shown = await realpath(result.stdout.trim()).catch(() => result.stdout.trim());
  const own = await realpath(path).catch(() => path.replace(/\/$/, ""));
  return shown === own;
}

/** Tag rows as `version`/`day`, straight from git's own order. */
export async function readTagSpine(
  path: string,
  options: ReadOptions = {},
): Promise<Array<{ version: string; day: string }> | null> {
  const format = "%(refname:short) %(creatordate:unix)";
  const exec = options.exec ?? runGit;
  const result = await exec(path, [
    "for-each-ref",
    "--sort=-creatordate",
    `--format=${format}`,
    "refs/tags",
  ], options.signal);
  if (!result.ok) return null;
  return result.stdout
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [version, stamp] = line.split(" ");
      return { version, day: dayOfUnix(Number(stamp)) };
    });
}

/** A changelog that could not be read is not a changelog that does not exist. */
type ChangelogRead =
  | { kind: "ok"; text: string }
  | { kind: "absent" }
  | { kind: "unreadable" };

/** The changelog at a tag, classified rather than collapsed into null. */
export async function readChangelogAt(
  path: string,
  version: string,
  options: ReadOptions = {},
): Promise<ChangelogRead> {
  const exec = options.exec ?? runGit;
  for (const file of CHANGELOG_FILES) {
    const exists = await exec(path, ["cat-file", "-e", `${version}:${file}`], options.signal);
    // 128 is git's "path does not exist in that tree"; anything else — a
    // missing object, a timeout, an abort — is a read that failed.
    if (!exists.ok) {
      if (exists.code === 128 && !exists.aborted) continue;
      return { kind: "unreadable" };
    }
    const shown = await exec(path, ["show", `${version}:${file}`], options.signal);
    if (shown.ok) return { kind: "ok", text: shown.stdout };
    return { kind: "unreadable" };
  }
  return { kind: "absent" };
}

function emptyState(project: ReleaseProject, state: ProjectReleaseState): ProjectReleases {
  return {
    projectId: project.projectId,
    name: project.name,
    state,
    newest: null,
    releases: [],
    undocumentedCount: 0,
    notesAhead: false,
  };
}

/**
 * One project, one typed answer.
 *
 * The order of questions is the order of the sentences: a missing path is not a
 * missing repository, a repository without tags is not one without releases,
 * and a failed read is neither.
 */
export async function readProjectReleases(
  project: ReleaseProject,
  options: ReadOptions = {},
): Promise<ProjectReleases> {
  if (!project.path) return emptyState(project, "no-repo");
  try {
    const info = await stat(project.path);
    if (!info.isDirectory()) return emptyState(project, "path-missing");
  } catch {
    return emptyState(project, "path-missing");
  }
  if (!(await isRepoRoot(project.path, options))) return emptyState(project, "no-repo");
  const spine = await readTagSpine(project.path, options);
  if (spine === null) return emptyState(project, "unreadable");
  if (spine.length === 0) return emptyState(project, "no-tags");
  const releases = releaseTags(spine);
  if (releases.length === 0) return emptyState(project, "no-record");
  const newest = releases[0];
  if (!newest) return emptyState(project, "no-record");
  // Git needs the ref as it is named on disk (`v0.2.0`); the row carries the
  // normalized version. Reading the normalized text finds no object and would
  // mark every documented release undocumented.
  const ref = spine.find((tag) => normalizeVersion(tag.version) === newest.version);
  const changelog = await readChangelogAt(project.path, ref?.version ?? newest.version, options);
  if (changelog.kind === "unreadable") return emptyState(project, "unreadable");
  const summary = buildReleaseRows({
    tags: releases,
    changelog: changelog.kind === "ok" ? changelog.text : null,
  });
  if (summary.rows.length === 0) return emptyState(project, "no-record");
  return {
    projectId: project.projectId,
    name: project.name,
    state: "ok",
    newest: summary.newest,
    releases: summary.rows,
    undocumentedCount: summary.undocumentedCount,
    notesAhead: summary.notesAhead,
  };
}

/** How a project is read. Injectable so the bound below is testable without git. */
export type ProjectReader = (
  project: ReleaseProject,
  signal?: AbortSignal,
) => Promise<ProjectReleases>;

/** The default reader, bound so a fleet read still honours its signal. */
const defaultReader: ProjectReader = (project, signal) =>
  readProjectReleases(project, { signal });

export type FleetOptions = {
  read?: ProjectReader;
  deadlineMs?: number;
  concurrency?: number;
};

/** One project that never answers in time reads as unreadable, not as quiet. */
async function withDeadline(
  project: ReleaseProject,
  deadline: number,
  read: ProjectReader,
): Promise<ProjectReleases> {
  const remaining = deadline - Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Math.max(0, remaining));
  try {
    // Aborting the controller kills the child, so a hung git costs the deadline
    // and not its own timeouts on top.
    return await read(project, controller.signal);
  } catch {
    return emptyState(project, "unreadable");
  } finally {
    clearTimeout(timer);
  }
}

/** The fleet: every project settles on its own, a few at a time. */
export async function readFleetReleases(
  projects: ReleaseProject[],
  options: FleetOptions = {},
): Promise<ProjectReleases[]> {
  const read = options.read ?? defaultReader;
  const deadline = Date.now() + (options.deadlineMs ?? FLEET_DEADLINE_MS);
  const list = Array.isArray(projects) ? projects : [];
  // Initialized to the failure sentence, not to holes: an index a worker never
  // reaches must still answer, and "unreadable" is the honest answer.
  const answers = list.map((project) => emptyState(project, "unreadable"));
  let cursor = 0;
  async function worker(): Promise<void> {
    while (cursor < list.length) {
      const index = cursor;
      cursor += 1;
      const project = list[index];
      if (!project) continue;
      answers[index] = await withDeadline(project, deadline, read);
    }
  }
  const size = Math.min(options.concurrency ?? PROJECT_CONCURRENCY, list.length);
  await Promise.all(Array.from({ length: size }, () => worker()));
  return answers;
}

/** One project, read under the same deadline the fleet uses. */
export async function readOneRelease(
  project: ReleaseProject,
  options: FleetOptions = {},
): Promise<ProjectReleases> {
  return withDeadline(
    project,
    Date.now() + (options.deadlineMs ?? FLEET_DEADLINE_MS),
    options.read ?? defaultReader,
  );
}
