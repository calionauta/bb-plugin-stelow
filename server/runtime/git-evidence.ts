import { createHash } from "node:crypto";
import { realpathSync } from "node:fs";
import { isAbsolute, join as nodeJoin } from "node:path";
import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { runGitIn, type GitRunResult } from "./git-runner.js";

export { runGitIn, type GitRunResult };

export type RecoveryGitEvidence = {
  isGit: boolean;
  gitRoot: string | null;
  commonDir: string | null;
  branch: string | null;
  headSha: string | null;
  changedFiles: number;
};

export type GitEvidenceDeps = {
  bb: BbPluginApi;
  db: ReturnType<BbPluginApi["storage"]["database"]>;
  cardWorkspace: (card: WorkerCard) => Promise<{ path: string; hostId: string | null } | null>;
};

import type { WorkerCard } from "../workers-types.js";

const STALENESS_NOISE_PREFIXES = ["skills/", "data/", ".stelow/", "stelow.json"];
function isStelowNoise(path: string): boolean {
  return STALENESS_NOISE_PREFIXES.some((prefix) => path === prefix || path.startsWith(prefix));
}

async function dirtyStatusResult(runGit: typeof runGitIn, checkoutPath: string): Promise<{ ok: boolean; status: string }> {
  try {
    const result = await runGit(checkoutPath, ["status", "--porcelain=v1", "--untracked-files=all"], 4 * 1024 * 1024);
    return { ok: result.ok, status: result.ok ? result.stdout : "" };
  } catch {
    return { ok: false, status: "" };
  }
}

async function gitCommonDir(runGit: typeof runGitIn, path: string): Promise<string | null> {
  const common = await runGit(path, ["rev-parse", "--git-common-dir"]);
  if (!common.ok || !common.stdout.trim()) return null;
  const dir = common.stdout.trim();
  return realpathSync(isAbsolute(dir) ? dir : nodeJoin(path, dir));
}

async function recoveryGitEvidence(runGit: typeof runGitIn, path: string): Promise<RecoveryGitEvidence> {
  const root = await runGit(path, ["rev-parse", "--show-toplevel"]);
  if (!root.ok || !root.stdout.trim()) {
    return { isGit: false, gitRoot: null, commonDir: null, branch: null, headSha: null, changedFiles: 0 };
  }
  const [branch, head, status, common] = await Promise.all([
    runGit(path, ["branch", "--show-current"]),
    runGit(path, ["rev-parse", "HEAD"]),
    runGit(path, ["status", "--porcelain=v1", "--untracked-files=all"]),
    gitCommonDir(runGit, path),
  ]);
  return {
    isGit: true,
    gitRoot: root.stdout.trim(),
    commonDir: common,
    branch: branch.ok ? branch.stdout.trim() || null : null,
    headSha: head.ok ? head.stdout.trim() || null : null,
    changedFiles: status.ok ? status.stdout.split("\n").filter(Boolean).length : 0,
  };
}

async function gitTouchedSince(runGit: typeof runGitIn, gitRoot: string, fromHead: string): Promise<{ commitCount: number; paths: string[] }> {
  const empty = { commitCount: 0, paths: [] as string[] };
  try {
    const [count, log] = await Promise.all([
      runGit(gitRoot, ["rev-list", "--count", `${fromHead}..HEAD`]),
      runGit(gitRoot, ["log", "--name-only", "--pretty=format:", `${fromHead}..HEAD`, "--"], 4 * 1024 * 1024),
    ]);
    if (!count.ok || !log.ok) return empty;
    const seen = new Set<string>();
    for (const line of log.stdout.split("\n")) {
      const path = line.trim();
      if (path && !seen.has(path) && !isStelowNoise(path)) seen.add(path);
    }
    return { commitCount: Number(count.stdout.trim()) || 0, paths: [...seen].slice(0, 6) };
  } catch {
    return empty;
  }
}

async function sha256OfHostFile(bb: BbPluginApi, path: string): Promise<string | null> {
  try {
    const file = (await bb.sdk.files.read({ path }).catch(() => null)) as { content?: unknown } | null;
    if (!file || typeof file.content !== "string") return null;
    return createHash("sha256").update(file.content, "utf8").digest("hex");
  } catch {
    return null;
  }
}

function workingDiffFor(workspacePath: string, cap: number): Promise<string> {
  return runGitIn(workspacePath, ["diff", "HEAD", "--no-color", "--unified=1", "--", "."], 4 * 1024 * 1024)
    .then((r) => r.ok ? r.stdout.slice(0, cap) : "").catch(() => "");
}

export function createGitEvidence(deps: GitEvidenceDeps) {
  return {
    runGitIn,
    workingDiffFor,
    sha256OfHostFile: (path: string) => sha256OfHostFile(deps.bb, path),
    recoveryGitEvidence: (path: string) => recoveryGitEvidence(runGitIn, path),
    gitTouchedSince: (gitRoot: string, fromHead: string) => gitTouchedSince(runGitIn, gitRoot, fromHead),
    dirtyStatusResultIn: (checkoutPath: string) => dirtyStatusResult(runGitIn, checkoutPath),
  };
}
export type GitEvidence = ReturnType<typeof createGitEvidence>;
