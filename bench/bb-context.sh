#!/usr/bin/env bash
# bench/bb-context.sh — sourced by gate.sh and measure.sh. Establishes the BB
# context the autoresearch plugin does NOT hand an oracle command.
#
# WHY THIS EXISTS (each fact verified against the host, not assumed):
#
#   1. The plugin runs `oracle.gate` / `oracle.measure` as a PLAIN command via
#      `runner.run({cwd, command, timeoutMs})` — it passes no `env`. The daemon
#      carries no BB_* variables, so bare `bb workflows validate|run` dies with
#      "This command must run inside a BB project thread". Every bb call in this
#      harness therefore needs the context below re-established by hand.
#
#   2. A plugin-owned checkout (`<dataDir>/checkouts/<key>`, built with
#      `git worktree add`) is NOT a registered BB environment, and `bb` refuses
#      to run a workflow whose scriptPath is not inside one. So the run needs a
#      REGISTERED environment. (`validate --script` is exempt; `--file` is not.)
#
#   3. `bb thread spawn --prompt ""` creates the thread AND its worktree
#      environment but starts no provider turn: 0 token-usage events. That is
#      why this anchor thread is free, and why it is reused instead of respawned.
#
# The anchor is cached in $BENCH_STATE (outside the repo) and re-validated on
# every call, so a deleted thread or worktree is recreated rather than failing.

BENCH_STATE="${STUDY_BENCH_STATE:-$HOME/tmp/study-build-token-cost}"

bench_die() { echo "bench-context: $*" >&2; return 1; }

_json() { node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{let v;try{v=JSON.parse(s)}catch{v=null}for(const k of process.argv[1].split("."))v=v?.[k];process.stdout.write(v==null?"":String(v))})' "$1"; }

# The study project, resolved by git remote — never a hardcoded id, so a fork or
# a renamed project still resolves to the right one.
bench_project_id() {
  local remote
  remote="$(git -C "$1" remote get-url origin 2>/dev/null || true)"
  [ -n "$remote" ] || { bench_die "no origin remote in $1"; return 1; }
  bb project list --json 2>/dev/null \
    | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const want=process.argv[1];const hit=JSON.parse(s).find(p=>p.gitRemoteUrl===want);if(!hit)process.exit(1);process.stdout.write(hit.id)})' "$remote" \
    || { bench_die "no BB project has the remote $remote"; return 1; }
}

# A cached anchor is usable only while the thread still exists, still owns its
# environment, and that environment is still a worktree of THIS repository.
bench_cached() {
  local cf="$BENCH_STATE/bench-env.json" tid env path
  [ -f "$cf" ] || return 1
  tid="$(_json threadId < "$cf")"; env="$(_json envId < "$cf")"; path="$(_json envPath < "$cf")"
  [ -n "$tid" ] && [ -n "$env" ] && [ -n "$path" ] || return 1
  [ -e "$path/.git" ] || return 1
  [ "$(bb thread show "$tid" --json 2>/dev/null | _json thread.environmentId)" = "$env" ] || return 1
  [ "$(git -C "$path" rev-parse --path-format=absolute --git-common-dir 2>/dev/null)" \
  = "$(git -C "$1" rev-parse --path-format=absolute --git-common-dir 2>/dev/null)" ] || return 1
  printf '%s\t%s\t%s\n' "$tid" "$env" "$path"
}

bench_spawn_anchor() {
  local project="$1" out tid env path i
  out="$(bb thread spawn --project "$project" --new-environment worktree \
          --title "study bench anchor (build-token-cost)" --prompt "" --json)" \
    || { bench_die "could not spawn the anchor thread"; return 1; }
  tid="$(printf '%s' "$out" | _json id)"
  [ -n "$tid" ] || { bench_die "spawn returned no thread id"; return 1; }
  # The worktree and its environment are provisioned asynchronously.
  for i in $(seq 1 60); do
    env="$(bb thread show "$tid" --json 2>/dev/null | _json thread.environmentId)"
    [ -n "$env" ] && break
    sleep 1
  done
  [ -n "$env" ] || { bench_die "anchor thread $tid never got an environment"; return 1; }
  path="$(bb env show "$env" --json 2>/dev/null | _json path)"
  [ -n "$path" ] || { bench_die "environment $env has no path"; return 1; }
  printf '%s\t%s\t%s\n' "$tid" "$env" "$path"
}

# Exports BB_PROJECT_ID, BB_THREAD_ID, BENCH_ENV_DIR for the calling script.
bench_context_init() {
  local repo="${1:?repo path required}" tid env path
  mkdir -p "$BENCH_STATE"
  BB_PROJECT_ID="$(bench_project_id "$repo")" || return 1
  IFS=$'\t' read -r tid env path < <(bench_cached "$repo") || true
  if [ -z "${tid:-}" ]; then
    IFS=$'\t' read -r tid env path < <(bench_spawn_anchor "$BB_PROJECT_ID") || return 1
    printf '{"threadId":"%s","envId":"%s","envPath":"%s"}\n' "$tid" "$env" "$path" \
      > "$BENCH_STATE/bench-env.json"
  fi
  BB_THREAD_ID="$tid"; BENCH_ENV_ID="$env"; BENCH_ENV_DIR="$path"
  export BB_PROJECT_ID BB_THREAD_ID BENCH_ENV_ID BENCH_ENV_DIR
  echo "DIAG project=$BB_PROJECT_ID anchor_thread=$BB_THREAD_ID"
  echo "DIAG env=$BENCH_ENV_DIR"
}
