/**
 * The ARCHITECTURE.md register: one shape, and an expiry trigger that fires.
 *
 * The register's whole mechanism is "a decision names the symbol that expires
 * it", and a sentence saying so is not a mechanism. Two things are asserted:
 * every decision is one line in the only accepted shape, and the checker
 * reports a name that no longer resolves.
 *
 * The failure side is proven with planted decisions, not by reading the live
 * tree — a check that only ever passes is how `contract_truth` spent its life
 * unwritten (`tests/contract-truth-gate.test.mjs` states the same lesson).
 */
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { decisionLines, findDeadSymbols, namelessDecisions } from "../scripts/check-architecture-symbols.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const register = readFileSync(join(root, "ARCHITECTURE.md"), "utf8");

test("the register lives at the root and carries decisions", () => {
  assert.ok(register.length > 0, "ARCHITECTURE.md exists");
  const lines = decisionLines(register);
  assert.ok(
    lines.length >= 5,
    `the register carries the consequential decisions, found ${lines.length}`,
  );
});

test("every decision is one line in the only accepted shape", () => {
  for (const line of decisionLines(register)) {
    assert.match(
      line,
      /^- We .+, not .+, because .+$/,
      `a decision is "We do X, not Y, because Z." and nothing else: ${line.slice(0, 70)}…`,
    );
    assert.ok(
      /`[^`]+`/.test(line),
      `the decision names the symbol or path that expires it, or it cannot be removed: ${line.slice(0, 70)}…`,
    );
  }
});

test("a decision that names no symbol is reported, not counted as healthy", () => {
  const planted = "- We keep the ghost, not the blank, because a name is the expiry trigger.\n";
  assert.deepEqual(namelessDecisions(planted).length, 1);
  assert.deepEqual(findDeadSymbols(planted, { sourceText: "" }), []);
});

test("every live decision still names something that exists", () => {
  assert.deepEqual(
    findDeadSymbols(register),
    [],
    "a decision whose symbol is gone no longer applies — delete it instead of keeping history",
  );
});

test("the checker reports a deleted path and a renamed identifier", () => {
  const planted = [
    "- We keep the ghost in `lib/no-such-module.mjs`, not nowhere, because the fixture must fail.",
    "- We call `noSuchSymbolAnywhere` and also the real `resolveCardWorkspacePath`.",
  ].join("\n");
  const dead = findDeadSymbols(planted, { root, sourceText: readFileSync(join(root, "lib", "card-workspace.mjs"), "utf8") });
  assert.deepEqual(
    dead,
    ["lib/no-such-module.mjs", "noSuchSymbolAnywhere"],
    "both directions report: a path that is missing and an identifier that greps nowhere",
  );
});

test("a live symbol planted next to a dead one is not reported", () => {
  const planted = "- We call `resolveCardWorkspacePath`, not `noSuchSymbolAnywhere`, because half the line resolves.";
  const dead = findDeadSymbols(planted, { root, sourceText: readFileSync(join(root, "lib", "card-workspace.mjs"), "utf8") });
  assert.deepEqual(dead, ["noSuchSymbolAnywhere"], "the check is per name, not per line");
});
