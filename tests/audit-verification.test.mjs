import assert from "node:assert/strict";
import { detectedTestCommand, sameGitEvidence, verificationReadiness, verifyCommandEnv } from "../lib/audit-verification.mjs";

assert.deepEqual(detectedTestCommand(["package.json", "pnpm-lock.yaml"], { scripts: { test: "vitest run" } }), { command: "pnpm", args: ["test"], display: "pnpm test" });
assert.deepEqual(detectedTestCommand(["go.mod"]), { command: "go", args: ["test", "./..."], display: "go test ./..." });
assert.equal(detectedTestCommand(["README.md"]), null);
const evidence = { gitRoot: "/repo", headSha: "a".repeat(40) };
assert.equal(sameGitEvidence(evidence, { ...evidence }), true, "independent samples of the same checkout agree");
assert.equal(sameGitEvidence(evidence, { ...evidence, headSha: "b".repeat(40) }), false, "a moved checkout cannot agree");

// A card working in a linked worktree is ONE repository with its project
// checkout. Before this rule, `bb stelow verify --tests` recorded a root that
// `done` did not sample, so the evidence read as "a different checkout or HEAD"
// (10 occurrences over 3 cards in the action log — the most-repeated Done
// refusal — with card_rbkbfyqy holding runs at both roots of one repository).
const worktree = { gitRoot: "/worktrees/thr-1/plugin", headSha: "a".repeat(40), commonDir: "/repos/plugin/.git" };
assert.equal(
  sameGitEvidence({ gitRoot: "/repos/plugin", headSha: "a".repeat(40) }, worktree),
  true,
  "the project checkout and its linked worktree are the same checkout at the same HEAD",
);
assert.equal(
  sameGitEvidence({ gitRoot: "/repos/plugin", headSha: "a".repeat(40) }, { ...worktree, commonDir: "/repos/other/.git" }),
  false,
  "another repository's worktree is still a different checkout, however the paths look",
);
assert.equal(
  sameGitEvidence({ gitRoot: "/repos/plugin", headSha: "b".repeat(40) }, worktree),
  false,
  "same repository, different HEAD: the receipt is still stale",
);
assert.equal(
  sameGitEvidence({ gitRoot: "/repos/plugin", headSha: "a".repeat(40) }, { ...worktree, commonDir: null }),
  false,
  "without a common dir there is no repository identity to agree on",
);
// The rule is one-directional on purpose, and the limitation is pinned so the
// prose cannot drift wider than the code again: the receipt carries a path, so a
// WORKTREE receipt compared against the MAIN checkout still refuses (no common
// dir travels with the receipt). That card is not stranded — the refusal's exit
// is a re-run of `verify --tests` in the card's workspace, which records the
// root the card actually works in. card_e3u00eb4 holds receipts at both roots,
// so the widening is real work, not a nicety: it needs `common_dir` stored on
// verification_runs/scan_runs.
const worktreeReceipt = { gitRoot: "/worktrees/thr-1/plugin", headSha: "a".repeat(40) };
const mainSample = { gitRoot: "/repos/plugin", headSha: "a".repeat(40), commonDir: "/repos/plugin/.git" };
assert.equal(
  sameGitEvidence(worktreeReceipt, mainSample),
  false,
  "a worktree receipt against the main checkout is still refused — the declared one-directional limit",
);
assert.equal(verificationReadiness({ exit_code: 0, git_root: "/repos/plugin", head_sha: "a".repeat(40) }, worktree).ready, true);
assert.equal(verificationReadiness({ exit_code: 0, git_root: "/repo", head_sha: "a".repeat(40) }, evidence).ready, true);
assert.match(verificationReadiness({ exit_code: 0, git_root: "/repo", head_sha: "b".repeat(40) }, evidence).error, /different checkout or HEAD/);
assert.match(verificationReadiness(null, evidence).error, /verify --tests/);
console.log("audit verification test ok: completion accepts only a host-recorded test run at the audited HEAD");

// The verification command must never inherit the host's environment.
//
// Measured: with NODE_ENV=production, react-dom resolves its production build and
// `React.act` does not exist, so every rendering band dies and a build card can
// never be marked done - it parks at `audit` with six failed verification runs,
// on a clean origin/master. Inheriting was the bug; stating the environment is
// the fix.
{
  const env = verifyCommandEnv({ NODE_ENV: "production", PATH: "/usr/bin" });
  assert.equal(env.NODE_ENV, "test", "the verification command always runs as a test run");
  assert.equal(env.PATH, "/usr/bin", "and the rest of the environment is preserved");
  assert.equal(verifyCommandEnv({}).NODE_ENV, "test", "even when the host sets nothing");
}
