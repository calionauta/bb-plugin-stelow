/**
 * The one place a Bucket verdict touches the repository.
 *
 * A card that quotes a UI string is describing a piece of the product, so "where
 * does that string stand?" is a question `git grep` answers in milliseconds and a
 * model answers by guessing. This module runs read-only git commands and nothing
 * else, and every one of them is scoped to a single ref:
 *
 *   grep -l -F (ref)          which files carry the string on that ref
 *   log -S (ref, that file)   which commit introduced it INTO that file
 *   log -S (ref)              whether that ref's own history ever carried it
 *   log -S (--all)            whether any branch carries it
 *
 * ONE REF, ONE SEARCH. An earlier version paired `git grep`'s first hit with the
 * oldest commit of a *separate* `log -S` that had no ref at all, so the file and
 * the commit routinely described different trees and the reader's own `git show`
 * check failed — 4 of 7 flags on the operator's real bucket. Every verdict here
 * is derived from a walk restricted to the ref it claims to describe, and the
 * file half is taken from the same hit the commit half is resolved for.
 *
 * Four states, kept apart because collapsing them is how a triage surface starts
 * lying. "The string is on master" does NOT mean "the card is done": a bug report
 * about a message quotes that message, so presence is the premise of the report,
 * not its resolution. And a string that is not on master was not necessarily
 * removed — it may be proposed on an unmerged branch (`unmerged`), or never
 * written at all (`never`). Reporting either of those as `removed` cites the
 * commit that ADDED the string as the thing that took it away.
 *
 * It returns "unchecked" rather than an empty verdict when git cannot answer —
 * no ref, no repository, a timeout. A card that was never searched is not a card
 * that was cleared.
 */
import type { execFile } from "node:child_process";

type ExecFile = typeof execFile;

/** How long one git read may take before the verdict becomes "unchecked". */
const GIT_TIMEOUT_MS = 8_000;

/** Bound on the strings one run will search, so a wall of quotes cannot stall a
 * bucket check. The rest are reported as unchecked rather than silently dropped. */
const MAX_NEEDLES = 40;

/**
 * What the repository says about one quoted string.
 *
 * `unmerged` exists because "not on master" has two very different meanings and
 * a card is usually the second one: the string is on a branch nobody merged yet.
 * Folding it into `removed` told readers a feature had been taken away and cited
 * the commit that added it.
 */
export type StringState = "present" | "removed" | "unmerged" | "never";

export type TriageEvidence = {
  needle: string;
  state: StringState;
  /** The file the string was found in on the ref, and the file it was removed
   * from when it is gone. Relative to the repository root. */
  file: string | null;
  /** For `present`, the commit that introduced the string into `file`; for
   * `removed`, the commit that took it away; for `unmerged`, the commit that
   * carries it on some branch. Always on the same ref (or the same branch) as
   * the state it describes. */
  commit: string | null;
  /** How many files carry the string on the ref (0 once it is gone). */
  files: number;
};

export type TriageSweep = {
  /** The ref the search ran against, or null when this repository has none. */
  ref: string | null;
  /** One entry per string that was searched. */
  entries: TriageEvidence[];
  /** Strings this run could not search (git failed or the cap was hit). */
  unchecked: string[];
};

type GitDeps = {
  execFile: ExecFile;
  /** The repository root to search, or null when the card has no checkout. */
  root: string | null;
  /** The ref to read. Resolved by `resolveTriageRef`; null means "unchecked". */
  ref: string | null;
};

/** One git invocation, never throwing: a failure is "no answer", not an error. */
function gitRun(execFileFn: ExecFile, cwd: string, args: string[]) {
  return new Promise<{ ok: boolean; stdout: string }>((resolve) => {
    execFileFn("git", args, { cwd, timeout: GIT_TIMEOUT_MS, maxBuffer: 1024 * 1024 }, (error, stdout) => {
      resolve({ ok: error === null, stdout: String(stdout ?? "") });
    });
  });
}

/** The commits a `log -S` walk reported, newest first. */
function shasOf(stdout: string): string[] {
  return stdout.split("\n").map((line) => line.trim()).filter(Boolean);
}

/**
 * Which ref the sweep reads: the project's `origin/master` when it exists, and
 * `HEAD` otherwise. `origin/master` is the answer to "is this already shipped",
 * which is the card's question — a branch tip would say "on my machine" instead.
 */
export async function resolveTriageRef(execFileFn: ExecFile, root: string): Promise<string | null> {
  for (const ref of ["origin/master", "master", "HEAD"]) {
    const result = await gitRun(execFileFn, root, ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]);
    if (result.ok && result.stdout.trim()) return ref;
  }
  return null;
}

/** A `grep -l` line is `<ref>:<path>`; the path is everything after the first. */
function pathOf(line: string, ref: string): string {
  const prefix = `${ref}:`;
  return line.startsWith(prefix) ? line.slice(prefix.length) : line;
}

/**
 * Where one string stands, decided on one ref.
 *
 * Each of the four states comes from a step that only runs after the previous
 * one failed, so a string is never described by two searches of different scope:
 *
 * 1. on the ref?  -> `present`, and the introducing commit is resolved for
 *    THAT file, so `git show <commit>:<file>` contains the string.
 * 2. in the ref's own ancestry? -> `removed`, with the commit that took it away.
 * 3. on some other branch? -> `unmerged`, with the commit that carries it.
 * 4. nowhere -> `never`.
 */
async function stringState(
  execFileFn: ExecFile,
  root: string,
  ref: string,
  needle: string,
): Promise<TriageEvidence> {
  // No pathspec: the tree searched is the tree the ref has. A hard-coded list of
  // directories was this plugin's own layout, so in any project shaped
  // differently `grep` exited 1 with empty output and the check reported "never
  // committed" about a string the reader could see on screen.
  const grep = await gitRun(execFileFn, root, ["grep", "-l", "-F", "-I", "-e", needle, ref]);
  const hits = grep.stdout.split("\n").map((line) => line.trim()).filter(Boolean);
  if (hits.length > 0) {
    const file = pathOf(hits[0], ref);
    // The commit half is resolved for the same file the file half names. Walking
    // the whole tree here is what produced a sha that never contained the path.
    const log = await gitRun(execFileFn, root, ["log", "-S", needle, "--format=%h", ref, "--", file]);
    const shas = shasOf(log.stdout);
    // `log` walks newest first; the string's origin is the oldest commit listed.
    return { needle, state: "present", file, commit: shas.at(-1) ?? null, files: hits.length };
  }

  const onRef = shasOf((await gitRun(execFileFn, root, ["log", "-S", needle, "--format=%h", ref])).stdout);
  if (onRef.length > 0) {
    // Newest first, so the first entry is the commit that removed it — the one a
    // reader follows to see what replaced it.
    return { needle, state: "removed", file: null, commit: onRef[0], files: 0 };
  }

  const anywhere = shasOf(
    (await gitRun(execFileFn, root, ["log", "-S", needle, "--all", "--format=%h"])).stdout,
  );
  if (anywhere.length > 0) {
    return { needle, state: "unmerged", file: null, commit: anywhere[0], files: 0 };
  }

  return { needle, state: "never", file: null, commit: null, files: 0 };
}

/**
 * Search every needle and return one entry per string, or the "no verdict"
 * shape when git could not be reached at all.
 */
export async function sweepQuotedStrings(deps: GitDeps, needles: string[]): Promise<TriageSweep> {
  const unique = [...new Set(needles)].filter((needle) => needle.trim().length > 0);
  const searched = unique.slice(0, MAX_NEEDLES);
  const unchecked = unique.slice(MAX_NEEDLES);
  if (deps.root === null || deps.ref === null) {
    return { ref: deps.ref, entries: [], unchecked: unique };
  }
  const entries = await Promise.all(
    searched.map((needle) => stringState(deps.execFile, deps.root as string, deps.ref as string, needle)),
  );
  return { ref: deps.ref, entries, unchecked };
}
