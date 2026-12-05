import assert from "node:assert/strict";
import test from "node:test";
import {
  FROZEN_ACCEPTANCE_FILE,
  frozenAcceptanceReadiness,
  parseFrozenAcceptance,
} from "../lib/audit-verification.mjs";
import {
  auditableBuildDone,
  callsNamed,
  cliHarness,
} from "./helpers/cli-harness.mjs";

/**
 * The "Acceptance tests" setting and the completion gate: ONE rule.
 *
 * Split from `frozen-acceptance.test.mjs` for the FILE budget (400 lines), not
 * for meaning. That file proves what the gate checks; this one proves what the
 * card's mode does with a finding, and that `verify` and `done` say the same
 * thing about it. The setting (`red_first:` in state.md, written by
 * `server/runtime/workflow-seeding.ts`) used to reach scope close and never
 * reach `done`, so a card created with "Off" was still refused and "advisory"
 * was indistinguishable from "strict" at submit.
 *
 * Every behavior below drives the real dispatcher; nothing here reimplements
 * the rule it checks, and nothing pins source text.
 */

const HEAD = "a".repeat(40);
const STATE = "/w/.stelow/state";
const FROZEN_PATH = `${STATE}/${FROZEN_ACCEPTANCE_FILE}`;

const greenFrozen = () => ({
  baseline: { "npm test": 0 },
  test_map: [
    { criterion: "checkout accepts a promo code", test: "node --test tests/promo.test.mjs" },
  ],
  red_proof: {
    failed_command: "node --test tests/promo.test.mjs",
    exit_code: 1,
    output_excerpt: "not ok 1 - promo applies",
  },
  freeze_sha: HEAD,
});

const withFrozen = (frozen) => {
  const base = auditableBuildDone();
  return { ...base, files: { ...base.files, [FROZEN_PATH]: JSON.stringify(frozen) } };
};

/** The same card, with `red_first:` declared in its state.md — the key
 * `server/runtime/workflow-seeding.ts` writes from the "Acceptance tests"
 * setting, and the only way a mode reaches a completion gate. */
const withFrozenAndMode = (frozen, redFirst) => {
  const base = withFrozen(frozen);
  const stateMd = base.files[`${STATE}/state.md`];
  return {
    ...base,
    files: { ...base.files, [`${STATE}/state.md`]: `${stateMd}red_first: ${redFirst}\n` },
  };
};

// Post-parse shape (camelCase): what parseFrozenAcceptance returns and what the
// readiness/gate layer reads.
const greenInput = () => ({ ...parseFrozenAcceptance(JSON.stringify(greenFrozen())), headSha: HEAD });

// --- Advisory/strict/off: ONE rule from the mode to the outcome. ---
//
// The "Acceptance tests" setting reached scope close and never reached `done`,
// so a card created with "Off" ("no acceptance-test gate") was still refused
// and "advisory" was indistinguishable from "strict" at submit. These tests
// pin the mode's meaning at the gate, through the real dispatcher, and pin the
// red-proof reading that a passing run is not proof of a failure.

test("red proof must be a FAILING run: exit_code 0 does not certify a red-first card", () => {
  const passing = {...greenInput(), redProof: { failed_command: "npm test", exit_code: 0, output_excerpt: "ok" }};
  const result = frozenAcceptanceReadiness(passing);
  assert.equal(result.code, "NoRedProof", "a passing run is not a red proof");
  assert.match(result.error, /passing run/i);
  const failing = {...greenInput(), redProof: { failed_command: "npm test", exit_code: 1, output_excerpt: "not ok" }};
  assert.equal(frozenAcceptanceReadiness(failing).ready, true, "a failing run still certifies");
});

test("the mode decides the outcome in one place: off skips, advisory warns, strict refuses", async () => {
  const { frozenAcceptanceOutcome } = await import("../lib/build-gates.mjs");
  const bad = { ...greenFrozen(), baseline: {}, headSha: HEAD };
  assert.deepEqual(frozenAcceptanceOutcome(bad, "off"), { refusal: null, warning: null });
  const advisory = frozenAcceptanceOutcome(bad, "advisory");
  assert.equal(advisory.refusal, null, "advisory never blocks the card");
  assert.match(advisory.warning ?? "", /\[MissingBaseline\]/, "advisory still reports the finding");
  const strict = frozenAcceptanceOutcome(bad, "strict");
  assert.match(strict.refusal ?? "", /\[MissingBaseline\]/);
  assert.equal(strict.warning, null, "strict refuses instead of warning");
  assert.match(frozenAcceptanceOutcome(bad, undefined).refusal ?? "", /\[MissingBaseline\]/, "an unknown mode is not the one that disables the gate");
});

test("the mode resolver matches the helper's precedence: env override, then red_first, then quality", async () => {
  const { resolveRedFirstMode } = await import("../lib/workflow-config.mjs");
  assert.equal(resolveRedFirstMode({ redFirst: "off" }, {}), "off");
  assert.equal(resolveRedFirstMode({ redFirst: "advisory" }, {}), "advisory");
  assert.equal(resolveRedFirstMode({}, {}), "strict", "production defaults to strict");
  assert.equal(resolveRedFirstMode({ quality: "experimental" }, {}), "advisory");
  assert.equal(resolveRedFirstMode({ redFirst: "strict" }, { STELOW_RED_FIRST: "off" }), "off", "the env override wins, as it does at scope close");
});

// An unrecognised declared mode is an ABSENT one on both sides of scope close:
// the helper's third step (`data/stelow:2371-2382`) takes the quality default
// for anything outside the three valid values, and the parser nulls it before
// this resolver sees it. An earlier version of this suite fed the resolver
// directly and claimed "strict"; that asserted the production default while the
// real path did something else on experimental cards. Pinned through
// `parseWorkflowConfig`, because that parser is what makes the value absent.
test("an unrecognised red_first is treated as absent, exactly as the helper treats it", async () => {
  const { parseWorkflowConfig, resolveRedFirstMode } = await import("../lib/workflow-config.mjs");
  const mode = (blob) => resolveRedFirstMode(parseWorkflowConfig(blob, { strict: true }), {});
  assert.equal(mode("quality: production\nred_first: nonsense\n"), "strict", "production still resolves strict — a typo cannot downgrade it");
  assert.equal(mode("quality: experimental\nred_first: nonsense\n"), "advisory", "experimental falls through to its default, as the helper does");
  assert.equal(mode("quality: production\n"), "strict", "absent behaves like unrecognised");
  assert.equal(mode("quality: experimental\n"), "advisory", "absent behaves like unrecognised");
  // The one thing a typo must never do: switch the gate off.
  assert.notEqual(mode("quality: experimental\nred_first: nonsense\n"), "off");
  assert.notEqual(mode("quality: production\nred_first: nonsense\n"), "off");
});

test("done completes a card set to Off even with a broken snapshot", async () => {
  const frozen = { ...greenFrozen(), baseline: {}, test_map: [], red_proof: null };
  const { invoke, calls } = cliHarness(withFrozenAndMode(frozen, "off"));
  const result = await invoke(["done"]);
  assert.equal(result.exitCode, 0, result.stderr);
  assert.deepEqual(callsNamed(calls, "updateCard").map(([, , fields]) => fields.status), ["completed"]);
});

test("done completes an advisory card but records the finding", async () => {
  const frozen = { ...greenFrozen(), baseline: {} };
  const { invoke, calls } = cliHarness(withFrozenAndMode(frozen, "advisory"));
  const result = await invoke(["done"]);
  assert.equal(result.exitCode, 0, result.stderr);
  assert.match(result.stdout ?? "", /advisory/i, "the worker is told, not just the log");
  assert.match(result.stdout ?? "", /MissingBaseline/);
  const comments = callsNamed(calls, "comment");
  assert.ok(comments.length >= 1, "the card keeps an openable record of the warning");
  assert.match(String(comments.at(-1)?.at(-1) ?? ""), /MissingBaseline/);
});

test("done still refuses a strict card, so advisory is not a rename of strict", async () => {
  const frozen = { ...greenFrozen(), baseline: {} };
  const { invoke, calls } = cliHarness(withFrozenAndMode(frozen, "strict"));
  const result = await invoke(["done"]);
  assert.equal(result.exitCode, 1);
  assert.match(result.stderr, /\[MissingBaseline\]/);
  assert.deepEqual(callsNamed(calls, "updateCard"), []);
});

test("done refuses a green snapshot whose red proof is a passing run", async () => {
  const frozen = {
    ...greenFrozen(),
    red_proof: { failed_command: "npm test", exit_code: 0, output_excerpt: "ok" },
  };
  const { invoke, calls } = cliHarness(withFrozen(frozen));
  const result = await invoke(["done"]);
  assert.equal(result.exitCode, 1);
  assert.match(result.stderr, /\[NoRedProof\]/);
  assert.deepEqual(callsNamed(calls, "updateCard"), []);
});

// --- verify says the same thing done does -----------------------------------
//
// `verify` used to print "done will refuse" unconditionally, so an advisory card
// was told a submit would be refused that in fact warns and completes. Its
// sentence must come from the same outcome `done` acts on; sharing only the
// resolver was not enough to make them one rule.

/** A verify fixture: the harness shape `verify --tests` needs, with the card's
 * `red_first:` declared. Not the `done` fixture — verify asserts its own chain. */
const verifyWithMode = (frozen, redFirst) => ({
  testCommand: { command: "npm", args: ["test"], display: "npm test" },
  hostTests: { exitCode: 0, output: "3 passing" },
  files: {
    [FROZEN_PATH]: JSON.stringify(frozen),
    [`${STATE}/state.md`]: `current_stage: audit\nred_first: ${redFirst}\n`,
  },
});

/** The frozen line only: the security-scan warning in the same output
 * legitimately still says "done will refuse" on its own gate. */
const frozenLine = (output) =>
  output.split("\n").find((line) => /frozen acceptance open/i.test(line)) ?? "";

test("verify tells an advisory card its finding will be reported, not that done will refuse", async () => {
  const frozen = { ...greenFrozen(), baseline: {} };
  const { invoke } = cliHarness(verifyWithMode(frozen, "advisory"));
  const result = await invoke(["verify", "--tests"]);
  assert.equal(result.exitCode, 0, "verify never blocks");
  const output = `${result.stdout}${result.stderr}`;
  const line = frozenLine(output);
  assert.match(line, /advisory/i, "the sentence names the mode it is in");
  assert.doesNotMatch(line, /done will refuse/i, "an advisory card completes, so this promise would be false");
});

test("verify still says done will refuse on a strict card", async () => {
  const frozen = { ...greenFrozen(), baseline: {} };
  const { invoke } = cliHarness(verifyWithMode(frozen, "strict"));
  const result = await invoke(["verify", "--tests"]);
  assert.equal(result.exitCode, 0, "verify never blocks");
  assert.match(frozenLine(`${result.stdout}${result.stderr}`), /done will refuse/i);
});

test("verify stays quiet on an Off card, matching done", async () => {
  const frozen = { ...greenFrozen(), baseline: {} };
  const { invoke } = cliHarness(verifyWithMode(frozen, "off"));
  const result = await invoke(["verify", "--tests"]);
  assert.equal(result.exitCode, 0, result.stderr);
  assert.equal(frozenLine(`${result.stdout}${result.stderr}`), "", "no frozen line when the mode runs no gate");
});

test("the hero's frozen row and the gate read one red proof: a passing run locks neither", async () => {
  const { frozenDetailView } = await import("../lib/audit-verification.mjs");
  // The UI badge mapper (`components/detail/frozen-acceptance-row.mjs`) reads
  // the same `isCertifyingRedProof` predicate, so it cannot lock a passing run
  // either; normalizing here is defence in depth for the row's other callers,
  // and this test is what stops the hero promising a freeze the gate refuses.
  const passing = {
    baseline: { "npm test": 0 },
    testMap: [{ criterion: "c", test: "node tests/a.test.mjs" }],
    redProof: { failed_command: "npm test", exit_code: 0, output_excerpt: "ok" },
    freezeSha: HEAD,
  };
  assert.equal(frozenDetailView(passing, HEAD).frozenTestMap[0].redProof, null, "a PASSING run certifies nothing, so the hero is told no proof");
  assert.equal(frozenAcceptanceReadiness({ ...passing, headSha: HEAD }).code, "NoRedProof", "and the gate refuses the same snapshot");
  // A real failing proof still reaches the row, so this is not "drop everything".
  const failing = { ...passing, redProof: { failed_command: "npm test", exit_code: 1, output_excerpt: "not ok" } };
  assert.equal(frozenDetailView(failing, HEAD).frozenTestMap[0].redProof.exit_code, 1);
  assert.equal(frozenAcceptanceReadiness({ ...failing, headSha: HEAD }).ready, true);
});
