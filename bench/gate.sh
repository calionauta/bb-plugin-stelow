#!/usr/bin/env bash
# bench/gate.sh — correctness gate. Fast, deterministic, no model calls.
#
# Runs from the repository root of a candidate checkout. Exits non-zero and says
# why when the candidate stack is not a legal, bounded, self-terminating stack.
# The gate must NOT measure anything: a gate that calls the model turns into a
# second, noisy benchmark that competes with measure.sh for the provider window.
set -euo pipefail

cd "$(dirname "$0")/.."
fail() { echo "GATE FAIL: $*" >&2; exit 1; }

STACK="stacks/candidate.js"
[ -f "$STACK" ] || fail "$STACK is missing — the study edits exactly this file"

# The plugin runs this as a plain command with no BB_* variables, so `bb` has no
# project context to resolve; bench/bb-context.sh supplies it (and creates no
# provider turn). See that file for why this is not optional.
# shellcheck source=bench/bb-context.sh
. "bench/bb-context.sh"
bench_context_init "$PWD" >/dev/null || fail "could not establish BB context"

# 1. The host compiler accepts it. This is the same validator `bb workflows run`
#    uses, so a candidate that passes here cannot fail on a syntax surprise at
#    measurement time and waste a bench slot.
#    --script with the file's TEXT, not --file. `--file` requires the path to be
#    inside a registered BB environment, and a plugin-owned checkout is not one;
#    passing a PATH to --script is the other trap ("Unexpected token (1:0)").
bb workflows validate --script "$(cat "$STACK")" --json \
  | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const r=JSON.parse(s);if(!r.valid){console.error(JSON.stringify(r.failures??r,null,2));process.exit(1)}})'

# 2. The stack is bounded. An unbounded loop is the one shape that can burn the
#    whole token budget in a single candidate.
node bench/check-stack-contract.mjs "$STACK"

# 3. The plugin still builds from this checkout, so a candidate cannot "win" by
#    leaving the tree in a state the next step cannot compile.
#    A plugin-owned checkout is a bare `git worktree`: it has no node_modules,
#    and the build fails on unresolvable imports for reasons that have nothing to
#    do with the candidate. The repo's own .gitignore documents the convention —
#    a bb worktree links node_modules to the main checkout's copy — so follow it,
#    and only when the link is genuinely absent.
if [ ! -e node_modules ]; then
  main="$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)")"
  [ -d "$main/node_modules" ] || fail "no node_modules here and none at $main — cannot build"
  ln -s "$main/node_modules" node_modules
fi
npm run build >/dev/null 2>&1 || fail "npm run build failed"

echo "GATE OK"
