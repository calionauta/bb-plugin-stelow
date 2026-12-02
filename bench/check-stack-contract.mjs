#!/usr/bin/env node
// bench/check-stack-contract.mjs — static bound check for a candidate stack.
//
// The gate refuses a stack that can loop without a cap, because an unbounded
// stack is the one candidate shape that can spend the whole token budget in a
// single measurement. This is a source check, not a semantic one: it cannot
// prove termination, only that the obvious unbounded shapes are absent and that
// every model call is attributed to a declared phase.
//
// Usage: node bench/check-stack-contract.mjs stacks/candidate.js
import { readFileSync } from "node:fs";

const file = process.argv[2];
if (!file) {
  console.error("usage: node bench/check-stack-contract.mjs <stack.js>");
  process.exit(2);
}
const src = readFileSync(file, "utf8");
const problems = [];

// 1. No unbounded loop shapes.
for (const pattern of [/\bwhile\s*\(\s*(true|1)\s*\)/, /\bfor\s*\(\s*;\s*;\s*\)/, /\bdo\s*\{[^}]*\}\s*while\s*\(\s*true\s*\)/]) {
  if (pattern.test(src)) problems.push(`unbounded loop: ${pattern}`);
}

// 2. Every iteration carries an explicit numeric cap. The stack must name it.
if (!/\b(maxAttempts|MAX_ATTEMPTS|maxVisits|MAX_VISITS|maxTurns|MAX_TURNS)\s*=\s*\d+/.test(src)) {
  problems.push("no explicit attempt cap (expected e.g. `const maxAttempts = 3`)");
}

// 3. Meta phases exist and are few. More than eight phases is a route, not a task.
const phases = [...src.matchAll(/title:\s*"([^"]+)"/g)].map((m) => m[1]);
if (phases.length < 2) problems.push(`expected >= 2 phases, found ${phases.length}`);
if (phases.length > 8) problems.push(`expected <= 8 phases, found ${phases.length}`);

// 4. Every agent() call names a phase, so the run's cost is attributable.
const calls = [...src.matchAll(/\bagent\s*\(/g)].length;
const named = [...src.matchAll(/\bagent\s*\([\s\S]{0,600}?phase:\s*"/g)].length;
if (calls === 0) problems.push("no agent() call: the stack does no work");
if (named < calls) problems.push(`${calls - named} agent() call(s) without a phase`);

if (problems.length > 0) {
  console.error(`STACK CONTRACT FAIL (${problems.length}):`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(`STACK CONTRACT OK (${calls} agent calls, ${phases.length} phases)`);
