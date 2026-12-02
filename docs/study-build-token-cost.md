# Study: build-token-cost

Everything needed to start this study. Read this before touching the spec.

## The question

Which build stack delivers an accepted task for the fewest tokens — and what
does the winning stack look like?

`tokens_per_accepted_task` is the metric. Acceptance is a **precondition**, not
a scored guardrail: if the fixture check fails, `measure.sh` exits non-zero and
the candidate is rejected. A rate-based guardrail at 0% regression cannot pass
calibration — a pass rate over a handful of runs always has a confidence
interval wider than 0% — so making it binary is both stricter and statistically
sound.

## Why the plugin is not the subject

A study keeps only measurable wins by editing code. In `bb-plugin-stelow`, the
things that actually drive token cost are **not editable**:

| Cost driver | Where it lives | Editable? |
|---|---|---|
| Route/stage shape, how many passes | `skills/`, `data/stelow` | No — synced upstream, overwritten without warning |
| Card briefing (prompt to the worker) | `lib/card-briefing.mjs` | Yes, but capped: `BRIEFING_MAX_CHARS = 4000` (~1k tokens) |
| What the worker re-reads per stage | the methodology, not the code | No |

A measured stelow build ran **601 model calls** in a single run. That cost is in
the methodology, and the repository's own rules forbid hand-editing it
(`AGENTS.md`: "Never hand-edit `skills/` or `data/stelow`"). A study scoped to
`lib/**` would have almost no lever on the number it is trying to move.

So the plugin is the **baseline**, and the subject is `stacks/candidate.js` — a
host `workflows` source the study may rewrite freely. That is also the only
subject that can answer "which stack" rather than "how do I make this one
cheaper".

## Why pi through bifrost

Not cosmetic. BB emits `thread/tokenUsage/updated` for **pi, codex and
claude-code only**. On `acp-opencode` it emits nothing — 0 usage events across
28 workflow threads — and `measure.sh` would read 0, which wins every study by
doing no work.

`pi` is configured against the local bifrost gateway
(`~/.pi/agent/models.json` → `providers.bifrost.baseUrl = http://127.0.0.1:8081/v1`),
so the model calls stay on this machine and the study budget is enforceable:
`budget.max_tokens` reads "as BB reports them", and pi is a provider that
reports.

## What is already verified

- `bb workflows validate --file <path> --json` → `{"valid":true}` for
  `stacks/candidate.js`. Note `--file`, never `--script`: `--script` takes
  inline source, and handing it a path produces a misleading
  `Unexpected token (1:0)`.
- `bb workflows run --file ... --json` → `{"runId":"wfr_...","status":"queued"}`.
- `bb workflows status <runId> --json` returns `status`.
- A bare `git worktree` is **not** an origin workspace: `bb workflows run`
  refuses it with *"Workflow scriptPath must stay inside the origin workspace"*.
  The run must happen inside a registered BB environment — that is what
  `STUDY_MEASURE_ENV` names.
- `workflow_calls.child_thread_id` carries no usage (21 calls, 0 with usage), so
  tokens are summed by time window. That is only sound because of
  `max_workers = 1` + `single_machine = "on"` + `quiet_bench = true`.

## What still has to be built before `bb study calibrate`

1. **`bench/` and `tasks/` and `stacks/` merged to `origin/master`.** The oracle
   reads them from the base branch; a checkout of `master` without them cannot
   gate or measure. Branch, PR, squash-merge — never push to `master` directly.
2. **A disposable, registered environment per measurement.** The intended source
   is the study thread's own environment:
   `bb thread spawn --new-environment worktree --project proj_a6wdkdcfkk`.
   Export its path as `STUDY_MEASURE_ENV` before the first manual run.
3. **One manual `measure` run** to prove the METRIC line parses and to check the
   fixture is neither trivial nor impossible. Only then approve calibration.

Run the first one by hand:

```bash
export STUDY_MEASURE_ENV=/path/to/the/registered/worktree
cd /home/deploy/repos/bb-plugin-stelow
bash bench/gate.sh     # must print GATE OK
bash bench/measure.sh  # must print exactly one METRIC line
```

## Submitting

From a thread whose project has a checkout on this machine
(`proj_a6wdkdcfkk` = `/home/deploy/repos/bb-plugin-stelow`):

```
study_propose(spec_toml = <contents of study-spec.toml>)
```

`proj_personal` cannot be used: `study_propose` fails with *"This project has no
checkout on the server's machine"* because that project has no source. If the
current thread is on `proj_personal`, spawn one in `proj_a6wdkdcfkk` first —
`bb thread update` has no `--project` flag.

Then: Studies → `build-token-cost` → Oracle → approve calibration
(`bb study calibrate build-token-cost`). Workers only start when you approve
that separately (`bb study start build-token-cost`).

## Layout

```
study-spec.toml              the spec, commented with the reasoning
bench/gate.sh                fast correctness gate, no model calls
bench/measure.sh             the benchmark; prints METRIC tokens_per_accepted_task
bench/check-stack-contract.mjs   refuses unbounded / unattributed stacks
tasks/f1/task.md             fixture brief handed to the stack
tasks/f1/check.mjs           acceptance test, red-proof, not the stack's own
stacks/candidate.js          THE FILE THE STUDY EDITS
```

## The one thing to change if you disagree

If you want the benchmark to run the **plugin** end-to-end (a real card through
the real route) instead of a stack, the spec's `[scope] editable` has no legal
value: the cost lives in synced content. That experiment is a measurement, not
a study — run it once by hand and compare, rather than paying a study to
optimize a file it is not allowed to touch.
