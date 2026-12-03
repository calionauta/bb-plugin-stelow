import { execFile } from "node:child_process";

/** Run a git command in a directory; failures read as an empty stdout. */
export type GitRunResult = {
  ok: boolean;
  stdout: string;
  /** Present only when the caller asked for strictness. */
  code?: number;
  /** Present only when the caller asked for strictness. */
  stderr?: string;
  /** Present only when the caller asked for strictness: the child was killed. */
  timedOut?: boolean;
};

/**
 * The one runner every git read in this plugin goes through.
 *
 * Fail-soft by default: a failure is `ok: false` with whatever stdout arrived,
 * because most callers ask "what does the tree say" and a missing tree is an
 * empty answer. A caller that must tell an empty tree from an unreadable one
 * passes `{ strict: true }` and receives `code` and `stderr` as well — one
 * runner with an explicit strictness flag, never a second runner, and never a
 * cause inferred from stderr text at a call site.
 */
export function runGitIn(
  cwd: string,
  args: string[],
  maxBuffer = 1024 * 1024,
  options: { strict?: boolean } = {},
): Promise<GitRunResult> {
  return new Promise((done) => {
    execFile(
      "git",
      args,
      { cwd, timeout: 15_000, maxBuffer },
      (error, stdout, stderr) => {
        const out = typeof stdout === "string" ? stdout : "";
        if (!options.strict) {
          done({ ok: !error, stdout: out });
          return;
        }
        const code =
          error && typeof (error as { code?: unknown }).code === "number"
            ? ((error as { code: number }).code)
            : 0;
        const killed = Boolean(
          error && (error as { killed?: boolean }).killed,
        );
        done({
          ok: !error,
          stdout: out,
          code,
          stderr: typeof stderr === "string" ? stderr : "",
          timedOut: killed,
        });
      },
    );
  });
}

