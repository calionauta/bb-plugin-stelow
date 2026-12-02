#!/usr/bin/env bash
# bench/measure.sh — the benchmark. Runs the candidate stack on the fixed
# fixture task and prints the METRIC line the plugin parses.
#
# Contracts this script keeps:
#   * exit 0 only when the task was ACCEPTED — acceptance is a precondition,
#     not a scored guardrail, so a candidate that breaks it is rejected outright
#   * exactly one `METRIC tokens_per_accepted_task=<n>` line on success
#   * `DIAG` lines for humans and agents; never parsed as metrics
#   * every run's artifacts land outside the repository
#   * nothing has to be set by hand — the plugin passes no env (see below)
#
# WHAT THE PLUGIN DOES NOT GIVE US, and what this script does about it:
#
#   The plugin runs `oracle.measure` as a plain command: `runner.run({cwd,
#   command, timeoutMs})`, no `env`, cwd = a plugin-owned `git worktree` checkout
#   that is NOT a registered BB environment. Two consequences:
#
#   1. NO BB CONTEXT. Bare `bb` dies with "This command must run inside a BB
#      project thread", and `bb workflows run` additionally requires its
#      scriptPath to sit inside a REGISTERED environment. bench/bb-context.sh
#      resolves (or creates) that environment and exports BB_PROJECT_ID +
#      BB_THREAD_ID, so nothing here needs to be configured.
#
#   2. THE ENVIRONMENT HOLDS SOMEBODY ELSE'S TREE. Running `$STACK` from
#      whatever the environment happens to have on disk would measure the same
#      file on every run — every candidate would report the same number
#      forever, and the study would optimize nothing. So each run RESETS the
#      environment to the measured commit, COPIES the candidate stack in, and
#      commits that copy so the fixture's collateral-edit check sees only what
#      the agents changed.
#
# TWO FACTS THAT SHAPED THE TOKEN MATH (verified, not assumed):
#
#   1. BB does not attach usage to `workflow_calls.child_thread_id` (21 calls,
#      0 with usage). Tokens are therefore summed by TIME WINDOW. That is only
#      sound because the study runs `max_workers = 1`, `single_machine = "on"`
#      and `quiet_bench = true`. If anything else spends tokens on this machine
#      during a run, this number silently includes it.
#
#   2. The anchor thread is spawned with `--prompt ""`: it starts no provider
#      turn, so it reports no usage, and it is spawned BEFORE the window opens.
set -euo pipefail

cd "$(dirname "$0")/.."
REPO="$PWD"
FIXTURE="tasks/f1"
STACK="stacks/candidate.js"
DB="$HOME/.bb/bb.db"
ARTIFACT_ROOT="${STUDY_ARTIFACT_DIR:-$HOME/tmp/study-build-token-cost/runs}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"

[ -f "$REPO/$STACK" ] || { echo "measure: $REPO/$STACK is missing — is this a harness checkout?" >&2; exit 1; }
[ -f "$REPO/$FIXTURE/task.md" ] || { echo "measure: $FIXTURE/task.md is missing" >&2; exit 1; }

# shellcheck source=bench/bb-context.sh
. "$REPO/bench/bb-context.sh"

# A measurement owns the anchor environment for its whole duration (it resets
# that worktree and commits into it), so overlapping runs would corrupt each
# other. The study is single_machine/serial; this makes that explicit.
mkdir -p "$BENCH_STATE"
exec 9>"$BENCH_STATE/measure.lock"
flock 9

bench_context_init "$REPO" || { echo "measure: no BB context (see above)" >&2; exit 1; }
ENV_DIR="$BENCH_ENV_DIR"

# ---- put the candidate under test into the environment -------------------
# Reset first: leftovers from a previous run (an already-written
# lib/fixture-parse.mjs) would otherwise be credited to this candidate.
SHA="$(git -C "$REPO" rev-parse HEAD)"
git -C "$ENV_DIR" checkout -f --detach -q "$SHA" 2>/dev/null \
  || echo "DIAG warn=environment cannot check out $SHA; using its own tree" >&2
git -C "$ENV_DIR" clean -fdq
mkdir -p "$ENV_DIR/$(dirname "$STACK")"
cp "$REPO/$STACK" "$ENV_DIR/$STACK"
if ! git -C "$ENV_DIR" diff --quiet -- "$STACK"; then
  # Commit the synced stack so the fixture's collateral-edit check sees only the
  # agents' edits, not our own sync. The anchor environment is throwaway.
  git -C "$ENV_DIR" -c user.email=bench@localhost -c user.name=bench \
    commit -qam "bench: candidate stack under test"
fi
echo "DIAG candidate_sha=$SHA"
echo "DIAG stack_path=$ENV_DIR/$STACK"
echo "DIAG stack_sha1=$(sha1sum "$ENV_DIR/$STACK" | cut -d' ' -f1)"

T0_MS=$(( $(date -u +%s) * 1000 ))
echo "DIAG window_start_ms=$T0_MS"

# ---- run the stack -------------------------------------------------------
ARGS="$(node -e 'process.stdout.write(JSON.stringify({task:require("fs").readFileSync(process.argv[1],"utf8")}))' "$REPO/$FIXTURE/task.md")"

RUN_JSON="$(cd "$ENV_DIR" && bb workflows run --file "$STACK" --args "$ARGS" --json)"
RUN_ID="$(printf '%s' "$RUN_JSON" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>process.stdout.write(JSON.parse(s).runId))')"
echo "DIAG run_id=$RUN_ID"

DEADLINE=$(( $(date -u +%s) + 2400 ))
while :; do
  ST="$(cd "$ENV_DIR" && bb workflows status "$RUN_ID" --json \
    | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>process.stdout.write((JSON.parse(s).status)||"unknown"))')"
  case "$ST" in
    succeeded|failed|cancelled) break ;;
  esac
  [ "$(date -u +%s)" -lt "$DEADLINE" ] || { echo "measure: run $RUN_ID timed out" >&2; exit 1; }
  sleep 10
done
echo "DIAG run_status=$ST"

# ---- tokens --------------------------------------------------------------
# Close the window on both sides, and attribute by thread CREATION, not by any
# usage event that happens to land inside it. A thread that already existed (this
# script's anchor thread, an open conversation, another agent's patrol) carries a
# lifetime total that has nothing to do with the candidate, and it keeps growing
# between runs — counting it makes two runs of the same commit disagree. The
# threads this run created are exactly its own agent threads, and for those the
# newest event IS their lifetime total, which is what we want.
T1_MS=$(( $(date -u +%s) * 1000 ))
echo "DIAG window_end_ms=$T1_MS"

RUN_THREADS="select id from threads
  where origin_plugin_id='workflows'
    and created_at >= $T0_MS and created_at <= $T1_MS"

# Let the run's final usage events land, bounded.
prev=""
for _ in $(seq 1 12); do
  cur="$(sqlite3 "$DB" "select count(*) from events
    where type='thread/tokenUsage/updated' and thread_id in ($RUN_THREADS);")"
  [ "$cur" = "$prev" ] && break
  prev="$cur"
  sleep 5
done

TOKENS="$(sqlite3 "$DB" "
  with win as (
    select thread_id, max(sequence) s from events
    where type='thread/tokenUsage/updated' and thread_id in ($RUN_THREADS)
    group by thread_id
  )
  select coalesce(sum(json_extract(e.data,'\$.tokenUsage.total.totalTokens')),0)
  from win w join events e
    on e.thread_id = w.thread_id and e.sequence = w.s
   and e.type='thread/tokenUsage/updated';")"
THREADS="$(sqlite3 "$DB" "select count(*) from threads
  where origin_plugin_id='workflows'
    and created_at >= $T0_MS and created_at <= $T1_MS;")"

# Name what was counted: a contaminated run must be visible in the log, not
# inferred later from the database.
sqlite3 "$DB" "
  with win as (
    select thread_id, max(sequence) s from events
    where type='thread/tokenUsage/updated' and thread_id in ($RUN_THREADS)
    group by thread_id
  )
  select 'DIAG counted_thread='||w.thread_id
      ||' tokens='||json_extract(e.data,'\$.tokenUsage.total.totalTokens')
      ||' title='||coalesce(t.title,'-')
  from win w
  join events e on e.thread_id = w.thread_id and e.sequence = w.s
   and e.type='thread/tokenUsage/updated'
  join threads t on t.id = w.thread_id
  order by w.thread_id;"
echo "DIAG threads_with_usage=$THREADS"

# Silence is not zero. On a provider that reports nothing this reads 0, and a 0
# would win every study — so refuse to score instead.
if [ "${TOKENS:-0}" -le 0 ]; then
  echo "measure: no token usage reported for this run (provider reports no usage)" >&2
  exit 1
fi

# ---- acceptance ----------------------------------------------------------
# The fixture owns its own red-proof check, run against the tree the stack
# actually edited. "The stack says it is done" is worth nothing here.
if ! node "$REPO/$FIXTURE/check.mjs" "$ENV_DIR"; then
  echo "measure: fixture check failed — task not accepted" >&2
  exit 1
fi

# ---- artifacts, kept outside the repo -----------------------------------
mkdir -p "$ARTIFACT_ROOT/$STAMP"
{
  echo "# run $STAMP ($RUN_ID)"
  echo "tokens=$TOKENS threads=$THREADS status=$ST env=$ENV_DIR"
  echo "candidate_sha=$SHA"
  echo
  git -C "$ENV_DIR" status --short
} > "$ARTIFACT_ROOT/$STAMP/manifest.md"
git -C "$ENV_DIR" diff > "$ARTIFACT_ROOT/$STAMP/changes.patch"
echo "DIAG artifacts=$ARTIFACT_ROOT/$STAMP"

echo "METRIC tokens_per_accepted_task=$TOKENS"
