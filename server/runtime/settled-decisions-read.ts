// The git half of the settled-decisions read: resolve a repository and a commit,
// list `docs/settled/` at that commit, read each file, and hand the parsed rows
// to the pure fold.
//
// This module is deliberately thin. It owns the process boundary, the read cap
// and the cause classification; it owns no rule about what a decision is. Every
// path is commit-addressed (`<sha>:<path>`), never worktree-addressed, so the
// same code answers for a live workspace and for a discarded card's recorded
// commit. One content read per path, sequential: execFile has no stdin, a
// batched `cat-file --batch` would be a second runner, and a shared checkout is
// not a place to stampede.

import { existsSync } from "node:fs";
import {
  foldSettledDecisions,
  type SettledDecisionsRead,
} from "../../lib/settled-decisions-corpus.mjs";
import { parseSettledDecision } from "../../lib/settled-decisions.mjs";
import { type GitRunResult, runGitIn } from "./git-runner.js";

/** Above the row cap and well inside the runner's 1 MiB / 15 s envelope. */
export const SETTLED_READ_FILE_CAP = 100;

export type UnreadableCause =
  | "no-workspace"
  | "not-a-repo"
  | "unborn-head"
  | "exec-failed"
  | "timeout";

export type UnreadableRead = {
  state: "unreadable";
  cause: UnreadableCause;
  head: string | null;
  recordedHead: string | null;
  source?: "workspace" | "recorded";
};

export type SettledReadInput = {
  /** Absolute path of the repository to read; never assumed to be this plugin's. */
  repoPath: string | null;
  /** Commit to read; null means "the workspace HEAD". */
  commit?: string | null;
  /** The commit the card recorded, named beside the read commit when they differ. */
  recordedHead?: string | null;
};

export type SettledReadDeps = {
  /** The one shared runner, injected so a test can drive it without a process. */
  runGit?: (
    cwd: string,
    args: string[],
    maxBuffer?: number,
    options?: { strict?: boolean },
  ) => Promise<GitRunResult>;
  /** Node fs's existence check, injected so a test can simulate a removed checkout. */
  pathExists?: (path: string) => boolean;
};

type Entry =
  | { path: string; record: Record<string, unknown> }
  | { path: string; refusal: Record<string, unknown> };

function readFailure(
  cause: UnreadableCause,
  head: string | null,
  recordedHead: string | null,
): UnreadableRead {
  return { state: "unreadable", cause, head, recordedHead };
}

function contentRefusal(path: string): Record<string, unknown> {
  return {
    kind: "file",
    files: [path],
    field: null,
    value: null,
    reason: "this file could not be read from the commit that listed it",
    door: "close and reopen the section; if it persists, edit this file and commit it",
  };
}

/** The listing is read in full so a truncation is known, then capped for reads. */
async function readListed(
  repoPath: string,
  head: string,
  stdout: string,
  runGit: NonNullable<SettledReadDeps["runGit"]>,
): Promise<{ listed: string[]; entries: Entry[] }> {
  const listed = stdout
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const entries = await readEntries(repoPath, head, listed.slice(0, SETTLED_READ_FILE_CAP), runGit);
  return { listed, entries };
}

async function headTimedOut(
  repoPath: string,
  runGit: NonNullable<SettledReadDeps["runGit"]>,
): Promise<boolean> {
  const probe = await runGit(repoPath, ["rev-parse", "--verify", "HEAD"], undefined, {
    strict: true,
  });
  return Boolean(probe.timedOut);
}

async function resolveHead(
  repoPath: string,
  runGit: NonNullable<SettledReadDeps["runGit"]>,
): Promise<string | null> {
  const head = await runGit(repoPath, ["rev-parse", "--verify", "HEAD"], undefined, {
    strict: true,
  });
  const sha = head.ok ? head.stdout.trim() : "";
  return sha || null;
}

/**
 * Read the committed record corpus of one repository.
 */

/** One content read per path, sequential, each failure isolated to its own file. */
async function readEntries(
  repoPath: string,
  head: string,
  paths: string[],
  runGit: NonNullable<SettledReadDeps["runGit"]>,
): Promise<Entry[]> {
  const entries: Entry[] = [];
  for (const path of paths) {
    const shown = await runGit(repoPath, ["show", `${head}:${path}`], undefined, {
      strict: true,
    });
    if (!shown.ok) {
      // One unreadable blob cannot hide the other ninety-nine: a failed content
      // read is a file-level refusal inside the corpus, never a whole-corpus
      // `unreadable`.
      entries.push({ path, refusal: contentRefusal(path) });
      continue;
    }
    const parsed = parseSettledDecision(shown.stdout, path);
    if ("record" in parsed) entries.push({ path, record: parsed.record as Record<string, unknown> });
    else entries.push({ path, refusal: parsed.refusal as unknown as Record<string, unknown> });
  }
  return entries;
}

export async function readSettledDecisionsAt(
  input: SettledReadInput,
  deps: SettledReadDeps = {},
): Promise<SettledDecisionsRead | UnreadableRead> {
  const runGit = deps.runGit ?? runGitIn;
  const pathExists = deps.pathExists ?? existsSync;
  const recordedHead = input.recordedHead ?? null;

  if (!input.repoPath || !pathExists(input.repoPath)) {
    return readFailure("no-workspace", null, recordedHead);
  }

  const repo = await runGit(input.repoPath, ["rev-parse", "--git-dir"], undefined, {
    strict: true,
  });
  if (!repo.ok) {
    return readFailure(repo.timedOut ? "timeout" : "not-a-repo", null, recordedHead);
  }

  const workspaceHead = input.commit ? null : await resolveHead(input.repoPath, runGit);
  const head = input.commit ?? workspaceHead;
  if (!head) {
    // A killed `rev-parse --verify HEAD` is not a repository without commits.
    const killed = !input.commit && (await headTimedOut(input.repoPath, runGit));
    return readFailure(killed ? "timeout" : "unborn-head", null, recordedHead);
  }

  const listing = await runGit(
    input.repoPath,
    ["ls-tree", "-r", head, "--name-only", "--", "docs/settled"],
    undefined,
    { strict: true },
  );
  if (!listing.ok) {
    return readFailure(listing.timedOut ? "timeout" : "exec-failed", head, recordedHead);
  }

  const { listed, entries } = await readListed(input.repoPath, head, listing.stdout, runGit);

  return foldSettledDecisions({
    entries: entries as Parameters<typeof foldSettledDecisions>[0]["entries"],
    commit: head,
    recordedCommit: recordedHead,
    listedPaths: listed.length,
  });
}
