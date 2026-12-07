---
stage: planning
task: planning-stack
recipe: planning-research
skill: stelow-workflow-tech-planning
workflow_id: card_r1u468bh
generated_at: 2026-12-06T14:20:00Z
workspace: /home/deploy/repos/bb-plugin-stelow
scope_of_this_run: tech:5 (Discover Stack) only
intent: feature
appetite: Lean
product_type: software
ui_scope_present: true
decision_reads:
  - dec_7j679nsp (selection: C-hybrid-list-with-plan-strip, scopes 1, 2 and 5)
checkout_state: branch feat/research-multi-strategy at c8f23922 (package.json 0.104.3); origin/master b3f85e9d (release 0.105.2), 18 commits ahead; two untracked lib modules
---

# Stack research — multi-strategy research cards

## 1. What this artifact is

This run delivers `tech:5 — Discover Stack` from `stelow-workflow-tech-planning`: the technology
base the five scopes must be built on, measured on this host today, plus the stack facts that make
some of those scopes cheap and others wrong. It does not produce `spec-tech_{v}.md`, does not touch
`state.md` or any gate, and approves nothing. Scope generation starts from §3 and §5 here and must
not re-derive them.

Prerequisites are met: `plans/spec-product_2.md` is the approved shape (v2), the interface selection
`dec_7j679nsp` (`C-hybrid-list-with-plan-strip`) is authorised for scopes 1, 2 and 5, and
`architecture/selected-architecture.md` names the construction. The draft `plans/spec-tech_1.md`
already conforms to every constraint below; this file is the evidence behind it, including the two
places where its wording is looser than the code.

## 2. Detection, and why no stack question was asked

The skill's detection ran against the checkout: `package.json` present, `go.mod` / `Cargo.toml` /
`pyproject.toml` absent → `stack_source: existing:node`. Per the skill, a brownfield detection asks
nothing and runs no web comparison. There is no greenfield choice to make: the feature has to live
inside a plugin the host already loads, against columns, contracts and gates that already exist.

```yaml
tech_stack:
  primary: "node 22.22.2 + react ^19.2 + typescript ^5.7 (strict, noEmit, skipLibCheck:false) — bb plugin, @get-bb/plugin-sdk ^0.4.108, bb 0.49.0"
  ui: "tailwind v4 utilities + hand-written primitives in components/ui (no component library); tokens in lib/design-tokens.ts"
  validation: "zod ^4.6.7 — RPC contracts as zod objects with .strict(), composed through RPC_FRAGMENTS"
  storage: "better-sqlite3 ^12 (dev dep); columns appended via CARD_COLUMNS + ensureColumns, not a hashed migration"
  decisions: "lib/decision-api.mjs (8 000-char state cap, 8 s timeout, default provider simplejev) + lib/decision-points.mjs registry (6 points today)"
  orchestration: "bb native workflows via server/bb-workflow-bridge.ts (bb workflows run --script/--file/--name)"
  test: "node:test + --experimental-strip-types; rendered tests via happy-dom + @testing-library/react + axe-core"
  lint_shape: "oxlint + scripts/check-source-shape.mjs (160 chars/line) + check-source-budgets.mjs (moved-line budgets) against scripts/source-debt.json"
  build: "bb plugin build && node scripts/postbuild.mjs; reload via bb plugin reload stelow"
  stack_source: "existing:node"
```

Versions are the installed/ranged truth in `package.json` and the host (`node -v`, `bb --version`),
not a wish list.

## 3. Checkout reality the executor inherits (measured, not assumed)

Four facts that decide where the work happens, none of them visible from the spec:

| Fact | Measured | Consequence |
|---|---|---|
| Dependencies are **not installed** in this checkout | `node_modules/` absent; `npm 10.9.7` available | `npm run typecheck`, `npm test` and `npm run build` cannot run here until `npm ci`. The executor must work in a workspace with deps installed, or install them first |
| The branch carries **no commits** of its own and is 18 behind `origin/master` | `HEAD..origin/master = 18`, `origin/master..HEAD = 0`; `package.json` 0.104.3 vs 0.105.2 on master | Branch from `origin/master`, not from this checkout's HEAD (AGENTS.md: never assume a checkout is still yours) |
| Two **untracked** `lib/` modules from earlier work exist | `lib/research-plan.mjs` 98 lines, `lib/research-suggest.mjs` 95 lines; no tests, no `.d.mts` siblings | They match scopes 2 and 5 almost line for line. Adopting them is a decision, never a silent overwrite: read, test, and either take them up or delete them in the scope that owns them |
| The repo has **605 test files** and one `npm test` chain | `package.json` scripts | Run the impact subset in-loop (`test:research`, `test:decision`, `test:contracts`, `test:source-shape`, `test:source-budgets`, `test:rendered-ui`), full suite once before push |

## 4. Where the feature actually plugs in (file:line, verified)

| Seam | Existing code | What a scope must fit into |
|---|---|---|
| Creation RPC | `server/lifecycle-rpc-contract.ts:142` `createResearchCard`, input **`.strict()`**, `strategy: z.string().min(1).max(60)` required | Adding `strategies` means dual-accept inside a strict schema: old callers keep sending `strategy`, a caller sending both must be refused, and `research_strategy` must stay the first pick so every existing reader keeps resolving a primary |
| Manual round RPC | `:335` `runResearchStrategy` `{cardId, strategy}` strict | This is the "append path" the chain must reuse (`{ok, strategy, error}`); its refusal while a plan is pending is the only behaviour change on an existing action |
| Card columns | `server/core-migrations.ts:20-38` `CARD_COLUMNS`, applied at `:207` by `ensureColumns` | `research_strategy` and `research_strategies` already live there; `research_plan` is **one array entry**, `ALTER TABLE ADD COLUMN`, additive, no backfill |
| Migration hashes | `tests/fixtures/migration-statement-hashes.json` — 6 entries, all preset statements | A card column append does **not** touch that fixture. The selected architecture's "appended through `core-migrations`" is correct in spirit; the mechanism is `CARD_COLUMNS`, not `BASE_MIGRATION_STATEMENTS` |
| Sweep | `server/runtime/research-track-sync.ts:241` `researchSettled` → readiness first, then complete or park | Chaining must be decided **before** readiness is honoured, because readiness is satisfiable after round 1 (next row) |
| Readiness | `lib/research-ready.mjs:17` — index parses with ≥1 opportunity; fingerprint is the **opportunity count** | A plan-pending card is "ready" from its first valid round, so the guard cannot live in the predicate without changing what a worker's own `bb stelow verify` means |
| Completion writer | `server/runtime/card-completion.ts:34` `completeCard` — the single writer of `status`/`activity` | The plan guard belongs here, refusing while `planPending`, naming the remaining rounds |
| Round numbering | `server/runtime/worker-respawn-preparation.ts:147-166` — round no + round file from `lib/research-rounds.mjs` | Chained rounds get their number from the same place; a second numbering path is the defect |
| Prompt builder | `server/runtime/track-prompts.ts` (326 lines) | The final-round `## Summary` clause is additive text in the card-values block, after the cacheable prefix |
| Strategy catalog | `lib/research-strategies.mjs` (89 lines) — 14 entries, each with `keywords`, `contract`, some `substeps` | `keywords` exist and are already asserted non-empty (`tests/research-strategies.test.mjs:15`); the suggestion needs no new catalog field |
| Picker | `components/creation/strategy-picker.tsx` (175 lines) — `type="radio"`, single select, `min-h-11` search field | Two call sites: `create-track-dialog.tsx:190` (multi) and `research-detail-dialogs.tsx:215` (must stay single). Mode is a prop, not a fork |
| Dialog | `components/creation/create-track-dialog.tsx` (271/400 lines), copy at `:66` "One strategy per round —" | The phrase occurs **once** in the repo outside docs and **no test asserts it**; the copy change is free, but the strip and the suggestion affordance are added to a file with 129 lines of budget |
| Decision registry | `lib/decision-points.mjs` (325 lines): 6 points, `POINT_QUESTION_KINDS`, `modesForPoint`, `needsSchemaForPoint` | A new point is a registry entry **plus** a question builder **plus** a resolver **plus** a route/validation pass (`server/decision-point-rules.ts`, `server/decision-route.ts`) **plus** the prose count in `docs/decision-routing.md:12` ("Six registered points") |

## 5. Stack-shaped constraints (each one is a gate, not a style note)

1. **`lib/` is `.mjs` + a hand-written `.d.mts`.** 323 `.mjs`, 321 `.d.mts` — the two missing are
   exactly the two untracked new modules. `tests/declaration-surface.test.mjs` checks each
   declaration against its sibling module (an orphan declaration is red); it does not require a
   declaration per module, so skipping one is legal and **still a mistake** for anything the server
   imports: `tsc` then reads `any` and the type gate reports nothing. Add the `.d.mts` in the same
   commit as the module.
2. **Shape budgets: 400 file lines / 50 function lines / 160 chars per line**, enforced on changed
   files by `test:source-shape` and `test:source-budgets` against `scripts/source-debt.json`. The
   baseline's two oversized files are `components/ui/dialog.tsx` (541) and
   `components/ui/icon.tsx` (450) — do not add a third. `create-track-dialog.tsx` at 271/400 means
   the strip and the suggestion affordance must **subtract elsewhere or extract**, not just append.
   The pure `nextPlanStep` file is small; the temptation is to let `research-artifacts.ts`
   (379/400) grow, and that file is the one at the edge.
3. **Logical changes live in `lib/` with a node test; `server.ts`/`app.tsx` regex pins only for
   wiring that cannot be extracted** (AGENTS.md, "Test value"). `nextPlanStep` and the keyword
   shortlist are node-test material; the sweep, the dialog wiring and the copy are the pinned
   remainder.
4. **RPC contracts are strict and typed by zod, with optional input declared as optional.**
   `strategy` (required today) and `strategies` (ordered, 1–3) cannot both be required; a caller
   sending neither must be refused with a redirect. Output fields stay required-with-nullable —
   a client never branches on a missing key.
5. **The Decision API budget is one call, 8 000 characters of state, 8 s.** `lib/decision-api.mjs`
   exports exactly those constants (`DECISION_API_TIMEOUT_MS = 8000`,
   `DECISION_STATE_MAX_CHARS = 8000`), default provider `simplejev` (keyless, deterministic). Per
   candidate questions inside **one** call are the only shape that fits the shortlist; a call per
   candidate multiplies the budget by the shortlist size.
6. **A `noul` point needs a Jev-schema provider.** `needsSchemaForPoint` returns `"any"` only for
   points whose kinds are all `choice`. A yes/no suggestion point therefore cannot be served by a
   labels-only provider (`classifier.dev`), and its fallback must be the deterministic shortlist —
   which is precisely what the interface promises (`Used its built-in rules: …`).
7. **The decision-point default mode is a policy, not a knob.** Five of six points default to
   `rules`; `preset-tier` is shadow-only. A seventh point defaulting to `api` is a deliberate
   deviation and must say so in `docs/decision-routing.md`, plus an entry in the point's `rules`
   prose describing what the rules path answers when the API is silent.
8. **Readiness and completion must not be merged.** `isResearchReadyForReview` has five consumers
   including a worker's own `bb stelow verify`; making it plan-aware turns "the index is readable"
   into "the card is finished", and a worker would be pushed into a fix-forever loop it cannot
   satisfy. Guard at `completeCard`, keep the predicate byte-identical.
9. **UI rules that are tested, not just written.** `card-design-tokens` (named type steps, no
   `block` beside `line-clamp-*`, shared names imported), `inbox-row-layout` (controls cluster after
   the text), `rendered-ui-audit` (real DOM + axe). The picker already uses `min-h-11` on its
   controls and `cursor-pointer` on its buttons; the new chips and the plan strip must match, and
   the numeral on each pick needs an accessible name (`aria-label` or `aria-describedby`), not a
   bare glyph in a span.
10. **Behavioural numbers in the spec are not constants.** `state.md`/spec figures (three-strategy
    cap, 14 strategies, six points → seven) were true when written. Re-measure at execution:
    catalog length, point count, line budgets. Assert behaviour, never a count that can drift.

## 6. The "generate a bb workflow on demand" alternative, measured

The user's brief asks whether a Decision-API-chosen sequence should materialise as a native bb
workflow, parallel or chained. The stack can do it — and the cost is the reason not to:

| Evidence | Measured | Meaning |
|---|---|---|
| `bb workflows run` supports inline source | `bb 0.49.0`; `--script <javascript>` / `--file` / `--name`, `--args <json>`, `--resume` | A generated graph needs no stored artifact; `server/bb-workflow-bridge.ts:102` already runs `--script` for recipe pilots |
| The bridge is a thin, cached CLI seam | `workflows --help` probe, `validate --script` 10 s, `run` 30 s, availability cached 60 s per thread+workspace | Every generated workflow pays two CLI round trips before it does any work |
| Per-run fixed cost dominates small fan-out | `docs/native-workflows.md`: setup-recon width 1 = 63 s for 1 artifact; planning-research width 2 = 147 s for 3 artifacts; acceptance 1 s at both widths | For a chain of 1–3 research rounds the orchestration overhead is larger than the work being orchestrated |
| Workers are fresh threads | run `input` is the only context, capped at 8 000 characters | A chained round wants the previous round's artifact, which is a file on disk — the spawn path already passes a round file; a workflow would re-plumb it |
| The host treats one execution run per card | `docs/native-workflows.md`: the sweep skips cards that already own their stage run | A per-round generated workflow would have to coexist with the card's own stage run, i.e. a second scheduler for the same card |

So: **decide the order with the Decision API, execute it with the card's own respawn path.** A
generated workflow is the right tool for a fan-out whose steps are independent and whose evidence is
its output; a research plan is a sequence of dependent rounds inside one card, and the sweep already
has the card in hand every 45 s. This is also what `architecture/selected-architecture.md` records —
the alternative is real, not straw, and it is rejected on measured cost.

## 7. What must not be added

- **No dependency.** Everything needed is already installed: zod for the contract, the existing
  `lib/` primitives, `lib/decision-api.mjs` for the suggestion, better-sqlite3 through `ensureColumns`.
- **No second scheduler and no new worker model.** The 45 s sweep and the existing respawn path are
  the scheduler; a tick loop or a queue table is a second writer to `cards`.
- **No new strategy id or synthetic round.** A synthesis round would need a strategy that is not in
  the 14-entry catalog, a history row whose round file the validator rejects, and a snapshot nothing
  persists. The Summary clause rides the final real round instead.
- **No change to `isResearchReadyForReview`.** Its consumers include worker `verify`.
- **No generated bb workflow** for this card (see §6), and no change to
  `server/bb-workflow-bridge.ts` to make one possible.
- **No version bump in `package.json`.** Release-please owns it; a hand-edited version is a
  merge conflict with the release PR.

## 8. Risks the downstream plan inherits

| # | Risk | Stack evidence | What the plan must carry |
|---|---|---|---|
| R1 | Gates cannot run in this checkout as-is | `node_modules/` absent | Install (`npm ci`) or execute in a prepared workspace before claiming a green gate |
| R2 | The executor branches from a stale HEAD | 18 commits behind `origin/master`; branch has no commits | Branch from `origin/master`; never rebase or reset this checkout |
| R3 | The two untracked modules get overwritten or silently adopted | `lib/research-plan.mjs`, `lib/research-suggest.mjs`, untested, no `.d.mts` | Scope 2 and scope 5 each open with an explicit adopt-or-delete decision, and add the `.d.mts` |
| R4 | The dense dialog crosses 400 lines | `create-track-dialog.tsx` 271/400 | Extract the plan strip and the suggestion control as their own components; do not append inside the dialog body |
| R5 | A plan-aware readiness predicate breaks worker `verify` | `lib/research-ready.mjs` has five consumers | Guard only at `completeCard`; assert the predicate's output is unchanged for a plan-pending card |
| R6 | The chain and the completion writer disagree in one sweep | `researchSettled` reads readiness before it can complete; both writers live in one tick | One pure `nextPlanStep` returning one verb, called once, before completion is considered |
| R7 | A strict contract refuses a legitimate legacy caller | `createResearchCard` is `.strict()` and `strategy` is required | Dual-accept with both-refused and neither-refused cases asserted, and `research_strategy` pinned to the first pick |
| R8 | The suggestion call stalls the dialog | 8 s timeout, 8 000-char state, one call for the whole shortlist | One call per click, busy label, disabled on empty draft never blocks the picker |
| R9 | A seventh decision point ships uncalibrated | Registry comment: no point executes until calibrated | `api` default justified and documented; shortlist is the rules path and always answers |
| R10 | Prose and counts drift | `docs/decision-routing.md:12` "Six registered points"; spec says five scopes | The same commit updates FEATURES, the decision-routing doc, and any count it changed |

## 9. Limitations of this research

Everything above was measured on this host, on this checkout, on 2026-12-06. No build, typecheck or
test was executed — `node_modules/` is absent, so every gate claim is read from the script and the
test source, not from a run. The browser was not driven: UI claims come from the components and
from the tests that already guard them (`rendered-ui-audit`, `card-design-tokens`,
`inbox-row-layout`). `npx skills` / doc-search were not used: no new library API is being written
against, and the standards skill is already installed for the executing scopes.

## 10. Handoff

```
stage          : planning
task           : planning-stack
status         : done
artifacts      : runs/exec_hvyu9q0q/plans/stack-research.md
next-candidate : plan-gate (after the coordinator writes plans/spec-tech_v{next}.md from
                 plans/stack-research.md + plans/testing-strategy.md + plans/planning-alignment.md)
gate           : none (this task has humanBoundary: none)
rework-on      : architecture
```

Nothing outside this artifact was written. `state.md`, gates and completion state were not touched.
