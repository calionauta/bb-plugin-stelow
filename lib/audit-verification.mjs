/**
 * A Build receipt must be backed by one host-run test command, never only an
 * agent-authored claim. Commands are selected from conventional project files
 * and executed with execFile, so no shell text from a card can run here.
 *
 * No `node:` import belongs in this module: the app bundle imports
 * `isCertifyingRedProof` from it, and esbuild cannot resolve a Node builtin for
 * the browser. `parentDir` below is the one place that needed one.
 */

/** State-dir snapshot of frozen technical acceptance (test_map + red_proof). */
export const FROZEN_ACCEPTANCE_FILE = "frozen-acceptance.json";

/**
 * Parse a frozen-acceptance snapshot into { baseline, testMap, redProof,
 * freezeSha }. Snake_case on disk (like scope contracts), camelCase out.
 * Null on any misshape — callers treat a missing snapshot as "no snapshot
 * taken" (old cards fail open), never as a crash. A PRESENT file that parses
 * to null is passed through as {} by the done gate so enforcement still
 * bites: presence opts the card in, junk does not opt it out.
 */
export function parseFrozenAcceptance(content) {
  let parsed;
  try {
    parsed = typeof content === "string" ? JSON.parse(content) : null;
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
  const baseline = parsed.baseline && typeof parsed.baseline === "object" && !Array.isArray(parsed.baseline)
    ? parsed.baseline
    : null;
  const testMap = Array.isArray(parsed.test_map ?? parsed.testMap)
    ? (parsed.test_map ?? parsed.testMap)
    : null;
  const redProof = parsed.red_proof ?? parsed.redProof ?? null;
  const freezeSha = typeof parsed.freeze_sha === "string"
    ? parsed.freeze_sha
    : (typeof parsed.freezeSha === "string" ? parsed.freezeSha : null);
  if (!baseline && !testMap && !redProof && !freezeSha) return null;
  return { baseline, testMap, redProof, freezeSha };
}

/**
 * Frozen technical acceptance readiness (pure, no I/O). First failure wins,
 * in the order a worker repairs them: record the pre-change baseline, map
 * every criterion to its proving test, keep the FAIL proof, then freeze at
 * this HEAD. Codes are stable (MissingBaseline, UnmappedCriterion,
 * NoRedProof, FrozenAcceptance) so done refusals and verify warnings name
 * the same fact. Each check is its own function so the budget gate sees
 * four small steps instead of one long chain.
 */
function checkFrozenBaseline(baseline) {
  if (baseline && typeof baseline === "object" && !Array.isArray(baseline) && Object.keys(baseline).length > 0) {
    return null;
  }
  return "No pre-change baseline was recorded — run each scope's verify "
    + "commands once before changing code and store the exit codes, "
    + "then re-freeze. Without a baseline, regressions are undetectable.";
}

function checkFrozenTestMap(testMap) {
  const list = Array.isArray(testMap) ? testMap : null;
  const unmapped = list
    ? list.filter((entry) => {
      if (!entry || typeof entry !== "object") return true;
      const test = entry.test ?? entry.testCommand;
      return typeof test !== "string" || !test.trim();
    })
    : null;
  if (list && list.length > 0 && (!unmapped || unmapped.length === 0)) return null;
  const names = (unmapped ?? []).map((entry) => {
    if (!entry || typeof entry !== "object") return "unnamed criterion";
    const name = entry.criterion ?? entry.name;
    return typeof name === "string" && name.trim() ? name.trim() : "unnamed criterion";
  });
  const detail = names.length > 0 ? `: ${names.slice(0, 5).join("; ")}${names.length > 5 ? "…" : ""}` : "";
  return "Every acceptance criterion needs its proving test in test_map"
    + `${detail} — add the missing test command(s), then re-freeze. `
    + "An unmapped criterion certifies prose, not behavior.";
}

function redProofFields(redProof) {
  const proof = redProof && typeof redProof === "object" && !Array.isArray(redProof) ? redProof : null;
  const exit = proof
    ? (typeof proof.exit_code === "number" ? proof.exit_code : (typeof proof.exitCode === "number" ? proof.exitCode : null))
    : null;
  const command = proof
    ? (typeof proof.failed_command === "string" ? proof.failed_command : (typeof proof.failedCommand === "string" ? proof.failedCommand : ""))
    : "";
  const excerpt = proof
    ? (typeof proof.output_excerpt === "string" ? proof.output_excerpt : (typeof proof.outputExcerpt === "string" ? proof.outputExcerpt : ""))
    : "";
  return { proof, exit, command, excerpt };
}

/** The ONE reading of a red proof: the observed FAIL before the fix. A PASSING
 * run (`exit_code: 0`) is not proof of anything, matching the vendored helper's
 * `exit_code == 0` refusal (`data/stelow:2389-2392`). Exported because the card
 * hero's frozen row must read the same fact the gate enforces — two readings of
 * one snapshot is the disagreement `docs/acceptance-and-dod.md` exists to end. */
export function isCertifyingRedProof(redProof) {
  const { proof, exit, command, excerpt } = redProofFields(redProof);
  return Boolean(proof && Number.isInteger(exit) && exit !== 0 && command.trim() && excerpt.trim());
}

function checkFrozenRedProof(redProof) {
  const { proof, exit } = redProofFields(redProof);
  if (isCertifyingRedProof(redProof)) return null;
  if (proof && Number.isInteger(exit) && exit === 0) {
    return "The recorded red proof is a PASSING run (exit_code 0) — red proof is the "
      + "observed FAIL before the fix. Run the proving test against the unfixed tree, "
      + "keep that failing run ({failed_command, exit_code != 0, output_excerpt}) in "
      + "red_proof, then re-freeze.";
  }
  return "No red proof was recorded — keep the failing run "
    + "({failed_command, exit_code, output_excerpt}) in red_proof, "
    + "then re-freeze. Done certifies fixed work, "
    + "not work that never failed first.";
}

function checkFrozenSha(freezeSha, headSha) {
  if (typeof freezeSha === "string" && freezeSha.trim() && freezeSha === headSha) return null;
  if (!freezeSha || !freezeSha.trim()) {
    return "No freeze_sha was recorded — freeze the technical acceptance (test_map + red_proof at this HEAD) before running done.";
  }
  return "The checkout moved since the freeze (freeze_sha "
    + `${freezeSha} != HEAD ${headSha}) — re-run \`bb stelow verify --tests\` and re-freeze, then run done.`;
}

export function frozenAcceptanceReadiness({ baseline, testMap, redProof, freezeSha, headSha } = {}) {
  const baselineError = checkFrozenBaseline(baseline);
  if (baselineError) return { ready: false, code: "MissingBaseline", error: baselineError };
  const mapError = checkFrozenTestMap(testMap);
  if (mapError) return { ready: false, code: "UnmappedCriterion", error: mapError };
  const proofError = checkFrozenRedProof(redProof);
  if (proofError) return { ready: false, code: "NoRedProof", error: proofError };
  const shaError = checkFrozenSha(freezeSha, headSha);
  if (shaError) return { ready: false, code: "FrozenAcceptance", error: shaError };
  return { ready: true, code: null, error: null };
}
export function detectedTestCommand(entries, packageJson = null) {
  const names = new Set(Array.isArray(entries) ? entries.filter((entry) => typeof entry === "string") : []);
  if (packageJson?.scripts?.test && typeof packageJson.scripts.test === "string") {
    if (names.has("pnpm-lock.yaml")) return { command: "pnpm", args: ["test"], display: "pnpm test" };
    if (names.has("yarn.lock")) return { command: "yarn", args: ["test"], display: "yarn test" };
    return { command: "npm", args: ["test"], display: "npm test" };
  }
  if (names.has("go.mod")) return { command: "go", args: ["test", "./..."], display: "go test ./..." };
  if (names.has("Cargo.toml")) return { command: "cargo", args: ["test"], display: "cargo test" };
  if (names.has("pyproject.toml") || names.has("pytest.ini") || names.has("tox.ini")) return { command: "pytest", args: [], display: "pytest" };
  return null;
}

/**
 * True only when two independently sampled checkout identities agree.
 *
 * Same repository AND same HEAD. Comparing directory paths alone made a card
 * that works in a linked worktree fail this against a receipt recorded at its
 * project checkout: `bb stelow verify --tests` records the root it ran in,
 * `done` samples the card's workspace, and the two differ by path while naming
 * one repository whose trees at that sha are identical. It produced "The last
 * host-run test result belongs to a different checkout or HEAD" — 10
 * occurrences over 3 cards in the action log, the most-repeated Done refusal.
 *
 * **One direction only, deliberately.** The receipt carries a path and a HEAD,
 * not a repository; the fresh sample is the side that carries `commonDir`. So
 * this recognises a receipt recorded at the main checkout being checked against
 * a worktree of it, and not the mirror image (a receipt from the worktree
 * checked against the main checkout), because the receipt holds nothing that
 * says which repository its path belongs to — inferring it would mean reading
 * `.git` from a directory the gate has no business touching, and a worktree may
 * already be gone. The mirror is not a dead end: it falls through to the
 * refusal, whose exit is a re-run of `verify --tests` in the card's workspace,
 * which records the root the card actually works in.
 * `sameRepository` in `audit-trail-contract.mjs` settles the same question for
 * the audit trail, but it can: the snapshot it compares carries a common dir on
 * both sides.
 */
export function sameGitEvidence(expected, observed) {
  if (!expected?.gitRoot || !expected?.headSha || !observed?.gitRoot || !observed?.headSha) {
    return false;
  }
  if (expected.headSha !== observed.headSha) return false;
  return expected.gitRoot === observed.gitRoot
    || sharedRepositoryRoot(expected.gitRoot, observed.commonDir);
}

/**
 * The parent of a path git printed. `node:path` cannot be bundled for the app
 * (see the module docstring), and git always prints POSIX paths, so this is
 * the POSIX parent and nothing more.
 */
function parentDir(path) {
  const trimmed = path.replace(/\/+$/, "");
  if (trimmed === "") return "/";
  const cut = trimmed.lastIndexOf("/");
  if (cut === 0) return "/";
  return cut > 0 ? trimmed.slice(0, cut) : ".";
}

/**
 * Whether `root` is the main checkout of the repository `commonDir` belongs to.
 *
 * A linked worktree's common dir is `<main checkout>/.git`, and a main
 * checkout's is its own `.git`, so the repository root is the common dir's
 * parent (or the common dir itself, in a bare checkout).
 */
function sharedRepositoryRoot(root, commonDir) {
  if (typeof root !== "string" || !root) return false;
  if (typeof commonDir !== "string" || !commonDir) return false;
  return commonDir === root || parentDir(commonDir) === root;
}

export function verificationReadiness(run, gitEvidence) {
  if (!run || run.exit_code !== 0) return { ready: false, error: "Run `bb stelow verify --tests` successfully from this Build card before marking it Done. The host records the command, result, checkout, and HEAD." };
  if (!sameGitEvidence({ gitRoot: run.git_root, headSha: run.head_sha }, gitEvidence)) {
    return { ready: false, error: "The last host-run test result belongs to a different checkout or HEAD. Re-run `bb stelow verify --tests` after the current audit." };
  }
  return { ready: true, error: null };
}

/**
 * A Build receipt is backed by one host-recorded CLEAN scan at this HEAD,
 * never only by an agent claim. Exit 1 (findings) and exit 2 (did-not-run)
 * refuse with different next actions: fix the findings, or run the missing
 * scanners. Mirrors verificationReadiness, including the sameGitEvidence
 * staleness rule — a scan of another checkout proves nothing about this one.
 */
export function scanReadiness(run, gitEvidence) {
  if (!run || run.exit_code === 2 || run.exit_code === null || run.exit_code === undefined) {
    return {
      ready: false,
      code: "ScanMissing",
      error: "No passing security scan is recorded for this checkout. "
        + "Run `bb stelow scan --report <path>` with the required scanners, then run done. "
        + "A scan that did not run is not a clean scan.",
    };
  }
  if (run.exit_code !== 0) {
    return {
      ready: false,
      code: "ScanFailed",
      error: "The last security scan found findings at or above the threshold. "
        + "Fix them (or record an accepted finding with an expiry and owner), "
        + "re-run `bb stelow scan`, then run done.",
    };
  }
  if (!sameGitEvidence({ gitRoot: run.git_root, headSha: run.head_sha }, gitEvidence)) {
    return {
      ready: false,
      code: "ScanStale",
      error: "The last passing security scan belongs to a different checkout or HEAD. "
        + "Re-run `bb stelow scan` after the current audit.",
    };
  }
  return { ready: true, code: null, error: null };
}

/**
 * The frozen snapshot projected onto the card hero row (pure, no I/O).
 * Null when there is nothing to mirror: a missing snapshot, or a test_map
 * with no mappable entry, is an absent fact — the row renders nothing
 * instead of warning about a freeze it does not hold.
 */
export function frozenDetailView(snapshot, headSha) {
  const parsed = snapshot && typeof snapshot === "object" && !Array.isArray(snapshot) ? snapshot : null;
  const list = parsed && Array.isArray(parsed.testMap) ? parsed.testMap : null;
  // ONE reading of a red proof, and it is the gate's: a PASSING run is not a
  // freeze. The badge mapper in `components/detail/frozen-acceptance-row.mjs`
  // reads any integer exit_code, so it would paint `exit_code: 0` green and
  // locked while `done` refuses the same snapshot — two rules for one fact, with
  // a test defending each. Normalizing here, at the only production path into
  // that row, is what makes the hero and the gate agree; the row then reports
  // "missing" (its own word for "no valid proof"), never a lock on a run that
  // passed. Absence is still not failure, so a missing proof stays `null` rather
  // than becoming a red badge.
  const redProof = parsed && isCertifyingRedProof(parsed.redProof) ? parsed.redProof : null;
  const entries = (list ?? [])
    .map((entry) => {
      const test = typeof entry === "string"
        ? entry
        : entry && typeof entry === "object"
          ? entry.test ?? entry.testCommand
          : null;
      if (typeof test !== "string" || !test.trim()) return null;
      return { test, frozen: true, redProof };
    })
    .filter(Boolean);
  if (entries.length === 0) return null;
  return {
    frozenTestMap: entries,
    freezeSha: typeof parsed.freezeSha === "string" ? parsed.freezeSha : null,
    currentHeadSha: typeof headSha === "string" ? headSha : null,
  };
}

/**
 * The environment the verification command runs in.
 *
 * Inheriting the host's environment was a production bug, not a nicety: the bb
 * daemon runs with `NODE_ENV=production`, `react-dom` resolves its production
 * build in that mode, and `React.act` does not exist there - so every band that
 * renders with @testing-library/react dies with
 *
 *     TypeError: React.act is not a function
 *
 * and every verification run exited 1, including on a clean `origin/master`.
 * A build card could therefore never be marked done: it ran the whole stage path,
 * parked at `audit`, and the gate refused it forever. The suite never caught this
 * because the suite never ran in the environment the product runs it in.
 *
 * The test bands already knew - `package.json` prefixes the UI ones with
 * `NODE_ENV=test` - so the fix is to stop inheriting and state the environment.
 */
export function verifyCommandEnv(base = process.env) {
  return { ...base, NODE_ENV: "test" };
}
