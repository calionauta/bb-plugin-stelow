---
name: cut the documentation sinks
intent: refactor
product_type: software
quality: production
exploration_count: 3
hybrid: true
review_mode: Auto
approved: true
approved_by: llm (Auto mode, no gate selected)
approved_at: 2026-12-10
---

# Cut the sinks, not the files

## Problem

Three documentation sinks cost more than the job each one does, and the cost is
paid every session rather than every release:

- `FEATURES.md` measures 4,915 lines / 56,207 words and claims to be "every
  user-facing feature grouped by job-to-be-done". It is a second source of
  truth with no index, no owner column and no shape a reader can scan.
- `AGENTS.md` is prepended to every session. At 3,190 words it is a per-turn tax
  forever, and much of it is incident narrative that already lives in
  `docs/release-incidents.md`.
- There is no decision register. Consequential choices are argued in commit
  messages and in prose inside `AGENTS.md`, so the next agent re-litigates them
  or, worse, contradicts them silently.
- Four `docs/rfc-*.md` files have zero inbound references and 3,286 words
  between them.

Measured on `origin/master @ e6fcfb6c`, re-measured on the branch before any
number was quoted.

## Solution

1. `FEATURES.md` becomes an inventory: one entry per feature stating the
   behaviour a person sees, the refusal or limit it names, its owner path and
   the test where one exists. Refusals are compressed, never dropped — a
   refusal is product behaviour and is cheaper to state than to infer.
2. `AGENTS.md` keeps rules only, behind a cap that a test enforces: 1,200 words,
   with the stamped ratchet lowered in the same commit.
3. `ARCHITECTURE.md` is created as one page of decisions in the only accepted
   shape — `We do X, not Y, because Z.` — each naming the symbol or path that
   expires it, plus a read-only checker that reports a decision whose name is
   gone.
4. The four dead RFCs are deleted by hand.

## Unanswered questions

- **Does the 1,000-line target survive the "no refusal lost" rule?** No, not by
  deletion. The recon measured that 181 of 237 feature bullets carry a refusal
  clause (76%), and those clauses carry almost all of the words. The resolution
  written into the plan: compress each refusal into its own entry rather than
  deleting prose, and report the measured result instead of forcing the number.
- **Is a test or an owner path the right second column?** Only 14 bullets cited a
  test (6%); 127 named a path (52%). A test column would be empty for most rows
  and would assert "unguarded" about features guarded by DB CHECKs, types and
  `lib/` refusals. Resolved: the owner path is the column, and the test is named
  where one exists.
- **Where does the symbol check bind?** Measured precedent existed in
  `check-agents-budget.mjs` and `test:source-shape`, so it binds there instead of
  a new band (a new band must raise the script floor, which is a second change).

## Alternatives

| Alternative | Why it was not taken |
|---|---|
| Delete unguarded prose and keep the refusal exception | Arithmetically self-defeating: the exception rescues 94% of the words, leaving the file roughly as large |
| Move refusals into the code that fires them | Every reader of `FEATURES.md` would have to follow a pointer to meet the refusal; the file stops answering "what happens when I do this" |
| An ADR folder, one file per decision | The brief rejects it, and a per-decision file has no expiry trigger other than a date, which says "old" rather than "no longer applies" |
| Keep `AGENTS.md` prose and lower only the ceiling | A budget that is raised to fit is not a budget; the test pins the ceiling below the request |
| Build an automatic "unlinked doc" deletion rule | Measured upstream: such a rule flags 24 of 40 files, of which 20 are false positives |

## Dangers

| Danger | Mitigation |
|---|---|
| A refusal clause is dropped in the rewrite | The four test-pinned blocks stay byte-identical; every four pin files is unmodified in the diff; the refusal-marker density is measured before and after |
| The register becomes an ADR folder in disguise | One line per decision, no dates, no four-field template, and the symbol check is what enforces it |
| A budget that drifts upward | The ceiling change ships in the same commit as the shrink, with a negative control |
| Numbers quoted from a moving tree | Every number re-measured on the branch, in the PR body's own `wc` table |
| The 244-bullet rewrite loses a feature quietly | One entry per original bullet, in the original order, with the original name |

## Out of scope

No `docs/` reorganisation, no filename migration, no ADR process, no CHANGELOG
surgery (it is generated), no prose restyling for taste, no automatic
unlinked-doc rule, and no fifth-RFC cleanup. The `docs/runs/` tree (78% of the
words under `docs/`) is generated and exempt.

## Scope Table

| Scope | Deliverable | Done criterion |
|---|---|---|
| agents-trim | `AGENTS.md` ≤ 1,200 words, ratchet lowered, ceiling pinned | `test:source-budgets` green and red-proved |
| architecture-register | `ARCHITECTURE.md` + checker + test | live register passes, a planted dead name fails |
| features-inventory | rewritten `FEATURES.md` | four pinning bands green, pin files unmodified |
| delete-dead-rfcs | four files removed | `test:source-shape` green, zero inbound references |

## Success measure

`FEATURES.md` 4,915 → 1,119 lines with every pinned block intact; `AGENTS.md`
3,190 → 1,200 words with every rule kept; a decision register whose entries
expire by symbol rather than by date; and four dead files gone. Anything less is
a partial win, and the PR body reports the measured numbers rather than the
targets.
