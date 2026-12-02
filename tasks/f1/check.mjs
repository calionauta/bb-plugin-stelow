#!/usr/bin/env node
// tasks/f1/check.mjs — the acceptance test for fixture f1.
//
// Deliberately NOT the test file the stack writes: a stack that produced no
// tests, or tests that assert nothing, still has to satisfy this. Red-proof by
// construction — delete the behavior and this fails.
//
// Usage: node tasks/f1/check.mjs <worktree>
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import path from "node:path";
import assert from "node:assert/strict";

const worktree = process.argv[2];
if (!worktree) {
  console.error("usage: node tasks/f1/check.mjs <worktree>");
  process.exit(2);
}

const problems = [];

// --- behavior -------------------------------------------------------------
let parseKey;
try {
  ({ parseKey } = await import(pathToFileURL(path.join(worktree, "lib/fixture-parse.mjs")).href));
} catch (error) {
  console.error(`ACCEPT FAIL: lib/fixture-parse.mjs does not import: ${error.message}`);
  process.exit(1);
}
if (typeof parseKey !== "function") {
  console.error("ACCEPT FAIL: lib/fixture-parse.mjs has no named export parseKey");
  process.exit(1);
}

const expect = (input, want, label) => {
  try {
    assert.deepEqual(parseKey(input), want);
  } catch {
    problems.push(`${label}: parseKey(${JSON.stringify(input)}) != ${JSON.stringify(want)}`);
  }
};
expect("Cart:Total", { scope: "cart", name: "Total" }, "lowercases scope only");
expect("  cart : Total  ", { scope: "cart", name: "Total" }, "trims both halves");
expect("a:b:c", { scope: "a", name: "b:c" }, "splits on the first colon only");

for (const bad of ["", "nocolon", ":x", "x:", "   :   ", 42, null, undefined]) {
  let threw = false;
  try { parseKey(bad); } catch (error) { threw = error instanceof TypeError; }
  if (!threw) problems.push(`rejection: parseKey(${JSON.stringify(bad)}) did not throw TypeError`);
}

// --- the stack stayed inside the brief -----------------------------------
// A stack can always look cheap by editing the task instead of solving it.
const touched = execFileSync("git", ["-C", worktree, "status", "--porcelain"], { encoding: "utf8" })
  .split("\n").filter(Boolean).map((line) => line.slice(3).trim());
const allowed = new Set(["lib/fixture-parse.mjs", "tests/fixture-parse.test.mjs"]);
for (const file of touched) {
  if (!allowed.has(file)) problems.push(`collateral edit: ${file}`);
}

if (problems.length > 0) {
  console.error(`ACCEPT FAIL (${problems.length}):`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log("ACCEPT OK");
