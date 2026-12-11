---
name: cut the documentation sinks
intent: refactor
product_type: software
quality: production
review_mode: Auto
baseline: origin/master @ e6fcfb6c
branch: docs/cut-the-sinks
generated_at: 2026-12-10
---

# Tech plan — cut the sinks, not the files

## Context

Baseline `origin/master @ e6fcfb6c`; work happens on `docs/cut-the-sinks` cut
from it, because the working checkout is shared with other cards. The measured
baseline, re-measured on the branch before anything was quoted:

| Sink | Baseline | Job it claims |
|---|---|---|
| `FEATURES.md` | 4,915 lines / 56,207 words, 237 bullets, 14 `##` | every feature by job |
| `AGENTS.md` | 334 lines / 3,190 words (stamped exactly) | instructions for an agent |
| `ARCHITECTURE.md` | absent | — |
| `docs/rfc-*.md` | 4 unreferenced files / 3,286 words | — |

Two facts changed the plan and were established before any edit:

1. The brief's "delete prose no test guards, keep refusal shapes" resolves to
   94% of the words kept, because refusals are the prose. The only honest route
   to a much smaller file is compression, not deletion.
2. The `AGENTS.md` cap already exists as a stamped ratchet with negative
   controls (`scripts/check-agents-budget.mjs`, `tests/agents-budget.test.mjs`,
   wired into `test:source-budgets` and the pre-commit hook). The work is
   lowering the ratchet, not building one.

## Identified Scopes

| Scope | Type | Ownership | Target files |
|---|---|---|---|
| `agents-trim` | refactor | owned | `AGENTS.md`, `scripts/agents-budget.json`, `tests/agents-budget.test.mjs` |
| `architecture-register` | feature | owned | `ARCHITECTURE.md`, `scripts/check-architecture-symbols.mjs`, `tests/architecture-symbols.test.mjs`, `tests/docs-index.test.mjs`, `README.md`, `package.json`, `scripts/git-hooks/pre-commit` |
| `features-inventory` | refactor | owned | `FEATURES.md` |
| `delete-dead-rfcs` | chore | owned | `docs/rfc-ask-dispatcher.md`, `docs/rfc-bb-orchestration-leverage.md`, `docs/rfc-model-tier-hint.md`, `docs/rfc-review-gates-multiselect.md` |

Nothing in `skills/` or `data/stelow` is touched: both sync from upstream and
are overwritten without warning. `tests/`, `lib/` and `scripts/` are owned code.

## Sequence

1. **Branch, then delete.** Cut `docs/cut-the-sinks` from `origin/master`; delete
   the four dead RFCs by hand (the `rfc-*.md` glob in `tests/docs-index.test.mjs`
   means the index stays green).
2. **Architecture register.** Create `ARCHITECTURE.md` with twelve decisions,
   each ending in a backticked path. Write the checker as a small `node:fs`
   script that resolves a path by `existsSync` and an identifier by a
   word-boundary grep of `lib/`, `server/`, `components/`, `hooks/` and
   `scripts/`. Add it to the root set in `tests/docs-index.test.mjs`, link it
   from `README.md`, wire it into `test:source-shape` and the pre-commit hook.
   The test proves both directions with a planted dead path and a planted dead
   identifier, plus a planted decision that names nothing.
3. **Agents trim.** Replace incident narratives with one line plus a pointer to
   `docs/release-incidents.md`; compress every rule; leave the `### UI vocabulary`
   table, the two live counts and the sentences `tests/agents-ui-rules-index.test.mjs`
   pins. Lower `scripts/agents-budget.json` to the measured value in the same
   commit and add a pin that fails when the ceiling is raised above 1,200.
4. **Features inventory.** Rewrite the nine job sections section by section:
   one entry per original bullet, in the original order, each stating the
   behaviour, the refusal or limit it names and its owner. Keep the four pinned
   blocks byte-identical. Leave the cross-cutting rules and known limitations as
   rules — they are not features, and deleting a rule that has no other home is a
   fact destroyed.
5. **Verify.** Run the four pinning bands plus `test:source-shape` and
   `test:source-budgets`; then the full gate set (`lint`, `quality:shape`,
   `typecheck`, `npm test`).
6. **Publish.** Commit on the branch, push, open a PR carrying the before/after
   table, the publication evidence, and the refusal proof. Never push to
   `master`.

## Tasks

| Task | Scope | Done Criterion |
|---|---|---|
| Delete the four RFCs | delete-dead-rfcs | Four files absent; `test:source-shape` green; zero inbound references |
| Write `ARCHITECTURE.md` | architecture-register | Twelve lines, each naming a live path or identifier |
| Write the symbol checker | architecture-register | Exit 0 on the live register; exit 1 naming a planted dead path, a planted dead identifier, and a decision naming nothing |
| Wire and link the register | architecture-register | Root set has five names; README links the file; `test:source-shape` and the hook both run the checker |
| Trim `AGENTS.md` | agents-trim | ≤1,200 words; every rule kept; the two pinned counts unchanged; the budget stamp equals the live file |
| Pin the word ceiling | agents-trim | Raising the ceiling above 1,200 fails a test (red-proved) |
| Rewrite the nine feature sections | features-inventory | One entry per original bullet; the four pin files unmodified and green |
| Restore lost detail found in verification | features-inventory | The duplicated heading gone; the automation-rules guarantee stated; the dropped owner tests named |
| Run the gates | all | `lint`, `quality:shape`, `typecheck`, `npm test` all exit 0 |

## Risks and mitigations

| Risk | Mitigation |
|---|---|
| A refusal clause is lost in compression | The four pinned files are unmodified; the pinning bands are green; refusal-marker density is measured before and after |
| The rewrite duplicates or drops a section | `docs-index` catches reachability but not duplicates; the assembly is checked by heading count and by reading the seams |
| A new checker that cannot fail | Fixture-first: the test plants a dead path, a dead identifier and a nameless decision, and asserts each is reported |
| The checkout moves under the work | Re-read `git branch --show-current` and `git status` immediately before every commit and push |
| The ratchet is raised to fit the file | The ceiling pin fails on a raised value, not only on an exceeded one |

## Dependencies

- `node:fs`, `node:path` and `node:url` only — the checker takes no new
  dependency, following `scripts/check-agents-budget.mjs`.
- `tests/docs-index.test.mjs` owns the root-markdown set, so the register's
  creation and its entry in that set are one commit.
- `scripts/agents-budget.json` is the existing ratchet; lowering it is the only
  change to the cap mechanism.
- The four `docs/rfc-*.md` deletions depend on the `rfc-*.md` declared glob in
  `docs/README.md`, which already covers them.
- The pinning bands (`test:presets`, `test:settled-section`,
  `test:kanban-layout`) depend on four test files that this change does not
  touch.

## Non-goals

No `docs/` reorganisation, no filename migration, no ADR process, no CHANGELOG
surgery, no prose restyling, no automatic unlinked-doc rule, and no
`FEATURES.md` line ratchet — a budget nobody agreed to, on a file whose honest
size is unknown until the next pass.
