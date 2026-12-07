# Recon — Setup (`repository-recon`) — card_r1u468bh

Read-only reconnaissance of `bb-plugin-stelow` before `context`. Every claim below is
`file:line` evidence from this checkout at `c8f23922` (`package.json` version `0.104.3`),
plus the workspace facts in `.stelow/2026-12-03/sw-card_r1u468bh/context/recon-receipt.json`
(method `cymbal`, all optional tools available). No `state.md`, gate or completion file was
touched; the only file written is this one.

## 1. Prompt & scope

**Bucket (PT-BR, raw):**

> no board de research:
> - deveria ser possível selecionar mais de uma estratégia.
> - e deveria ter uma opção de permitir o stelow decidir quais estratégias de research
>   utilizar (podendo ser uma ou várias; e a sequencia). usar o decision api configurado no
>   proprio stelow, pra decidir quais valem ser selecionadas de acordo com o que o usuário
>   escreveu. talvez vale um affordance em ingles de algo como "pedir pro stelow decidir as
>   melhores estratégias" (pense numa frase curta e intuitiva em ingles). e qdo clicar, ele
>   seleciona.
> - qdo tiver mais de uma estrategia selecionada, a decision api poderia ser utilizada pra
>   decidir a melhor sequencia? pra saber se o output de uma valeria ser input de outra ou
>   poderiam ser paralelizadas? talvez valeria ser criada um bb workflow (nativo do bb)
>   customizado sob demanda pra executar as estrategias (seja ordenadas sequenciais ou
>   paralelas).
> - precisaria avaliar como seria o output de um card de research que contém várias
>   estratégias, talvez valeria ser um append de resultado na sequencia de cada estratégia?
>   avalie as alternativas e selecione a melhor.

**Restated as four claims, with no design opinion added:**

| # | Claim |
|---|---|
| C1 | Research strategy selection is single-choice today and should accept several |
| C2 | A one-click affordance should let Stelow pick which strategies apply, from the user's own text, using the Decision API already configured in Stelow |
| C3 | With more than one strategy, the order (and whether two runs may be parallel or one feeds the next) should also be decided — possibly by generating a custom native bb workflow per card |
| C4 | A multi-strategy card's output shape must be chosen deliberately, with append-per-strategy as the candidate to beat |

**Surface in scope:** research *creation* (New research dialog), research *follow-up* rounds
("Explore another strategy"), the strategy catalog and picker, the research RPC surface, the
research card's execution and output model, and the Decision API registry.

**Adjacent surfaces checked and *not* part of the report** (they must keep working, nothing
here is broken):

| Surface | File | Verdict |
|---|---|---|
| Explore creation (same dialog shell, same picker) | `components/creation/create-track-dialog.tsx:63` (`EXPLORE_DIALOG_CONFIG`), `lib/technique-catalog.mjs` | shares `StrategyPicker`; single-select is correct for it today |
| Fan-out of opportunities → build cards | `server/runtime/research-fanout.ts:29-60`, `lib/research-index.mjs:25-60` | reads `## Opportunities` only — unaffected by strategy count |
| Research artifact grouping / rounds UI | `lib/artifact-groups.mjs:39-58`, `server/runtime/research-artifacts.ts:42-52` | already groups by **round**, so it grows with strategy count by construction |
| Build-track stage recipes | `data/stelow-recipe-catalog.json`, `server/execution-native-*.ts` | no research recipe exists (see §6) |

## 2. What exists today (measured)

**Two entry points, both single-select, both the same component.**

- `StrategyPicker` (`components/creation/strategy-picker.tsx:131`) takes
  `value: string | null` and renders one `type="radio"` per catalog entry
  (`:76`, `:95`), with `onChange: (id: string) => void`. Callers:
  `components/creation/create-track-dialog.tsx` (creation) and
  `components/detail/research-detail-dialogs.tsx:215` (follow-up round).
- Creation dialog copy states the current contract explicitly:
  *"One strategy per round — run more rounds from the card to compound perspectives."*
  (`components/creation/create-track-dialog.tsx:66-67`).
- Follow-up dialog title/description: *"Explore another strategy … Its findings are added
  without overwriting existing results"* (`components/detail/research-detail-dialogs.tsx:212-214`).

**The single strategy is threaded through five layers, each typed as one value.**

| Layer | Evidence |
|---|---|
| Client submit | `components/creation/create-track-dialog.tsx:93` — `rpc.call("createResearchCard", { …base, strategy: selection })`; `selection` is `string \| null` (`:119`, blocked at `:128`) |
| RPC input | `server/lifecycle-rpc-contract.ts:158` — `strategy: z.string().min(1).max(60)` |
| Follow-up RPC | `server/lifecycle-rpc-contract.ts:336` — `{ cardId, strategy }` only |
| Card row | `server/cards-create-persist.ts:74-79` — writes `research_strategy` **and** seeds `research_strategies` as a one-element history `[{ id, at, file }]` (file = round 1 path, `server/cards-create.ts:174-175`) |
| Worker prompt | `server/runtime/track-prompts.ts:202-209` — one `<strategy> / <strategy-skill> / <strategy-id>` and one `<round-no> / <round-stamp> / <round-file>` per worker |

**Catalog:** 14 playbooks, one per `stelow-product-*` skill, each declaring
`contract: single | variant | composite` plus composite substeps
(`lib/research-strategies.mjs:8-24`). Contracts are merged with upstream
`data/product-strategies.json` (`lib/research-strategies.mjs:66-80`), so the catalog is not
free to grow client-side only.

**History already accepts many strategies** — `parseStrategyList` / `normalizeHistory`
(`lib/research-strategies.mjs:60-63`, `lib/research-rounds.mjs:124-150`) project an ordered
list, and the card label joins them (`lib/detail-presentation.mjs:6-14`, `"A + B"`). The
multi-strategy *record* exists; only selection refuses to create it up front.

## 3. Execution model: the constraint that decides the feature

C1 is not a picker change. The execution layer is built around **one strategy per worker,
one worker per card, rounds strictly serial**:

1. **One worker per card, and replacement is spawn-then-retire.** `beginRespawn` refuses an
   overlapping respawn rather than queueing it, and names the exit
   (`server/workers-respawn-guard.ts:31-37`); `server/workers-respawn.ts:147-180` spawns the
   replacement before stopping the old thread. Two *live* research workers on one card is
   currently an orphan bug, not a mode.
2. **One native run per card.** `activeExecutionRun` returns any run in
   `queued/running/needs_input` (`lib/execution-run-ledger.mjs:258-260`) and the launcher
   refuses a second start (`server/execution-native-launch.ts:69`).
3. **The round is recorded only after the new worker is live.** A failed respawn leaves
   history and index untouched so a retry is the same round
   (`server/runtime/research-strategy-rounds.ts:45-66`). Multi-select therefore cannot
   pre-record planned rounds without changing that guarantee.
4. **The append round is a read-modify-write of one file by one writer.** The prompt tells the
   worker to "APPEND a new ### section … never rewrite, delete, or re-check existing items"
   (`server/runtime/track-prompts.ts:97-107`), and the index is described to the model as a
   single shared document (`:130-156`). Two concurrent writers to `research-index.md` are a
   lost update by construction — this is why rounds are serial, not a UI preference.
5. **Completion is readiness of *recorded* rounds.** The idle sweep marks the card Done as
   soon as every recorded round validates (`server/runtime/research-track-sync.ts:239-254`,
   `:33`), and readiness refuses a card whose rounds are thin/missing. A planned-but-unrun
   round that is not in history is therefore **invisible**, and the card would complete early.
6. **Round files and substeps are already per-round artifacts.** `rounds/<strategy>-r<n>-<stamp>.md`
   plus one file per composite substep (`lib/research-rounds.mjs:35-71`), grouped for the UI by
   round (`lib/artifact-groups.mjs:39-58`). Any multi-strategy shape inherits this for free.

## 4. The prior documented decision this request reverses

`FEATURES.md:3068-3078` records the current design as a decision, not an accident:

> *"Composite strategy runs on the same request: **one round at a time**, each appending a
> `###` section to the index — **never parallel batches to merge**."*

and the same rule is restated at the call site
(`components/detail/research-detail-dialogs.tsx:185-186`: *"Rounds append to the index rather
than forming a parallel batch"*).

The mechanism behind it is §3.3–3.5: a single-writer index, one worker slot per card, and a
completion rule keyed on history. C3 therefore is not "add parallelism": it is a decision to
retire a documented constraint, and the shape of C4 is what decides whether the constraint can
be retired cheaply or not. Recon's read for design to confirm: **the append model survives a
multi-select if and only if execution stays serialized and ordered** (a round plan run one
respawn at a time); any parallel execution forces the index to have exactly one writer (a
merge/synthesis step), which is a different output shape (§7.B/C).

## 5. Decision API: what it can actually do (limits that shape C2/C3)

Registry-driven, settings-rendered automatically:

- A point is *one registry entry plus its question builder and resolver*
  (`lib/decision-points.mjs:9-12`); six points exist (`:95-…`), each declaring modes,
  `rules` fallback text, threshold label and defaults. Settings render straight from the
  registry (`components/settings/decision-routers-section.tsx:11,40`; RPC
  `server/decision-point-rpcs.ts:49`), so a new point needs no UI work.
- Call pattern at a call site: `route.callRoute(point)` → `evaluateDecisionCall({ state,
  questions })` → a `lib` resolver that applies `routeAt` and returns the rules fallback on
  any failure (`server/decision-auto-continue.ts:40-75`; `server/decision-seed.ts:1-40`).
- **Precedent for exactly C2's shape:** `triage-intent` judges a card prompt at creation and
  seeds an intent, failing soft to `unknown` so a misconfigured point never breaks creation
  (`server/decision-seed.ts:1-12`, `lib/decision-points.mjs:189-197`).

Hard limits found in the client itself:

| Limit | Evidence | Consequence for C2/C3 |
|---|---|---|
| Question kinds are `choice`, `score`, `noul` only — **no multi-label question** | `lib/decision-api.mjs:163-185` | "pick several strategies" must be **N atomic Choice questions** (one per strategy, criteria yes/no), not one "select all that apply" |
| Labels-schema providers answer **one** Choice question per call, ≥2 labels | `lib/decision-api.mjs:207-216` | a 14-question payload is refused by `classifier.dev`; the point must be Jev-schema or loop one call per strategy |
| A point is served by labels providers only when all its kinds are `choice` | `lib/decision-points.mjs:57-63` | a mixed yes/no + ordering point silently pins the point to Jev providers |
| Timeout 8 000 ms per call (`DECISION_API_TIMEOUT_MS`) | `lib/decision-api.mjs:14` | a click-to-select affordance in the create dialog carries up to ~8 s of dead UI unless the button owns a busy state and a failure exit |
| State capped at 8 000 chars | `lib/decision-api.mjs:15,151-158` | the user's text + strategy criteria must fit; criteria for 14 strategies are themselves ~1–2 KB |
| Mode `api` without a key requires the point to be configured; the global kill switch disables calls | `lib/decision-api.mjs:118-124`; `server/decision-auto-continue.ts:79` | with no key, the affordance must degrade to the picker with an honest reason, never select silently |
| Ordering is not a first-class question type | same as row 1 | C3's "should A feed B, or run in parallel" can only be expressed as *n−1 pairwise Choices* (or one Choice over a small enumerated set of orders), and a pairwise answer is a judgment the API returns with confidence, not a schedule |

Also relevant: the Decision API key is server-side only — settings expose presence, not the
secret (`components/settings/decision-routers-section.tsx:21-27`). So **any** "Stelow decides"
affordance needs a new RPC that runs the call server-side, with the card prompt as `state`.
The create dialog already holds both halves: `prompt` and `selection`
(`components/creation/create-track-dialog.tsx:118-119`).

Copy constraint: the picker is shared with Explore, where single-select is correct, so a
multi-select/research-only affordance has to be a parameter of the picker or a research-only
wrapper — not a global change to `StrategyPicker` (`components/creation/create-track-dialog.tsx:14-26,31-63`).

## 6. Native bb workflow on demand (C3): what is genuinely available

This is more feasible than it looks, with four concrete gaps.

**Available:**

- The plugin already renders its recipes into a **self-contained inline bb workflow script** at
  prepare time and hands it to the host: `renderInlineWorkflowScript(recipe, context)`
  (`server/bb-workflow-bridge.ts:301-340`) → `runNativeWorkflow`
  (`server/execution-native-catalog.ts:86-110`), started as `bb workflows run` with
  `BB_PROJECT_ID`/`BB_THREAD_ID` in the environment (`server/bb-workflow-bridge.ts:52-55`).
- Task scheduling is dependency-driven with **parallel batches**: the generated loop picks every
  task whose `dependsOn` is satisfied and runs that batch through `parallel(...)`
  (`server/bb-workflow-bridge.ts:321-335`). A linear chain is `dependsOn: [previous]`; a
  parallel fan-out is an empty `dependsOn` — no new machinery.
- Each task carries `skill`, `output`, `dependsOn`, `when`, `requirements`, `failurePolicy`,
  `humanBoundary`, `outputSchema` (`server/bb-workflow-bridge.ts:221-243`), and the per-task
  agent instruction is generated centrally from `task` + `dependencies` + `context`
  (`:271-276`), writing to `context.artifactRoot + '/' + task.output`.
- Run artifacts staged under `runs/<localId>/` are copied back to their canonical paths with a
  `.registered.json` receipt (`lib/artifact-registration.mjs:20-66`), so `rounds/…` outputs
  from a native run can land where research already looks.
- The recipe catalog and width/conditions are data, not code
  (`data/stelow-recipe-catalog.json`; `lib/recipe-catalog.mjs`, `lib/recipe-width.mjs`,
  `lib/recipe-conditions.mjs`), and `docs/native-workflows.md` records that width-1 recipes
  are pure overhead (63 s wall for 1 artifact) while width≥2 amortizes (147 s for 3).

**Gaps (all verified, none of them cosmetic):**

1. **No research recipe exists.** The catalog has 16 recipes, none for research; research is a
   *track* with its own worker, not a stage with a recipe (`lib/workflow-vocabulary.mjs:69`
   puts `research` in its own band; `docs/native-workflows.md` lists only stage recipes).
   A research run would be the first card kind owning a native run for non-stage work.
2. **A task cannot carry a per-task instruction.** There is no `prompt`/`params` field in the
   generated task shape, and the agent prompt is one template over `task` + `context`
   (`server/bb-workflow-bridge.ts:221-243,271-276`). Today the strategy is expressed as the
   *worker's card value* (`server/runtime/track-prompts.ts:202-209`). Per-strategy rounds need
   either a new task field or a per-task context slice.
3. **Research's own write protocol is not the workflow's.** A native task writes one file to
   `artifactRoot/task.output` and returns evidence; the research worker additionally appends to
   `research-index.md`, registers extra substep files in `state.md`, emits artifact chips and
   runs `bb stelow verify` (`server/runtime/track-prompts.ts:135-200`). A native path must
   either move the index write into a single merge task (one writer) or teach tasks that protocol.
4. **One active run per card, and completion is history-keyed** (§3.2, §3.5). A native research
   run must therefore be the card's only run, and readiness has to learn "planned rounds still
   running" or the card reports Done mid-run.

Also note `docs/native-workflows.md`'s pilot rule: a native decision must not fall back with
partial fan-out, and the router already refuses when a coordinator human boundary or zero
runnable tasks is at stake. A research workflow with strategy tasks would sit in that same
router, not beside it.

## 7. Output shape for a multi-strategy card (C4) — the three real alternatives

| Shape | What it reuses | What it must change | Evidence |
|---|---|---|---|
| **A. Append, serialized** — N rounds, one `###` section each, one index, round files as today | Everything: `research_strategy_rounds` append flavor, round groups, history pills, fan-out parser, verify CLI | Selection (multi), a round **plan** the sync loop walks one respawn at a time, readiness counting planned rounds, round *order* stored | §2, §3.3–3.5 |
| **B. Parallel files + one synthesis** — each strategy writes only its round file; a single final step writes Summary/Outputs; `## Opportunities` appended by that step only | Round files, substep validation, artifact registration, grouping | The index stops being worker-owned; needs a synthesis step; `research-index.mjs` parser assumes appendable sections | §3.4, `lib/research-index.mjs:10-23`, `docs/research-architecture-implementation-plan.md:11-40` |
| **C. Native workflow per card (N tasks + merge)** — the plugin renders a recipe for the selected strategies, dependencies from the decision order, a merge task writes the index | Inline script rendering, dependency batches, staging + `.registered.json`, ledger, native router | Gaps 1–4 of §6; a synthesis/merge skill that does not exist today in `RESEARCH_STRATEGIES` (`lib/research-strategies.mjs:8-24` has no synthesis entry) | §6 |

Facts that should weigh in design, stated as facts rather than a verdict:

- A is the only shape that needs **no** new artifact contract; its entire cost is the round
  plan + readiness + selection, all inside code that already exists.
- B and C both move the index write out of the research worker. That is the *only* way
  parallel strategy runs can be safe (§3.4), and it is also what the documented decision in
  §4 would have to be rewritten to say.
- C buys real parallelism (native batches) at the price of gaps 1–4 and a new merge skill;
  its own evidence base says width-1 runs are ~pure overhead, so C only pays from two
  strategies upward — which is exactly the case the request is about.
- `docs/research-architecture-implementation-plan.md:129-143` ("Fan-out behavior") and the
  index shape at `:11-40` are the written contract C4 must not silently contradict; a change
  of shape is a change to that document plus `FEATURES.md`.

## 8. Tests, docs and copy that gate this change

| Gate | Evidence | Why it moves |
|---|---|---|
| Creation-catalog test asserts **one radio per catalog entry** | `tests/track-create-catalog.test.mjs:68-75` (`getAllByRole("radio").length === catalog.length`) | multi-select (checkboxes) changes the role count by design — the test must be updated deliberately, not deleted |
| The follow-up RPC is pinned to a single strategy | `tests/research-contracts.test.mjs:187-188` (`rpc.call("runResearchStrategy", { cardId, strategy: active.id })`) | an ordered round plan changes that seam |
| Strategy contracts / substeps / rounds | `tests/research-strategies.test.mjs`, `research-rounds.test.mjs`, `research-substep-gate.test.mjs`, `runtime-research-strategy.test.mjs` | multi-strategy history is already exercised; a plan field is new state to test |
| Feature inventory + prose, same commit | `FEATURES.md:3068-3098`; repo `AGENTS.md` "Feature inventory" | the quoted "one round at a time / never parallel batches" sentence becomes false if C3 lands |
| UI rules are tests, not prose | repo `AGENTS.md` "UI vocabulary" table (`card-design-tokens`, `inbox-row-layout`, …) | a new toggle/checkbox row in the picker inherits those rules; a rule added here needs its test in the same commit |
| Decision-point registry consistency | `lib/decision-points.mjs:43-50` (`POINT_QUESTION_KINDS` is the single source for fit checks and the consistency test) | a new point must declare its question kinds or the fit check fails closed to Jev-only |
| Docs that already describe behaviour | `docs/decision-routing.md` (six points, none at a transition), `docs/native-workflows.md`, `docs/research-architecture-implementation-plan.md` | the decision-routing doc states the point count; both others state execution/output rules |

## 9. Decisions this recon leaves to `context` / `design`

1. **Selection semantics:** N strategies with an explicit stored order, or a set + a decided
   order? The record (`research_strategies` history) is ordered, so the cheapest answer is a
   list, not a set.
2. **The affordance:** research-only, and does it *replace* the picked value (one click =
   selected) or *suggest* (picked but editable)? State honesty in this repo says an automated
   choice must be visible and overridable, and a config with no key must say so instead of
   guessing.
3. **Where the decision call lives:** a new RPC (server-side key, 8 s timeout, rules fallback)
   — precedent `server/decision-seed.ts`. Which point id, which question kinds (Choice-only to
   stay labels-serviceable, or Jev-only for multi-question), and its `routeAt`.
4. **Order/parallelism judgment:** pairwise Choice questions (n−1), one Choice over a small
   enumerated order set, or rules-only (catalog order, all serial). Each maps to a different
   §5 limit.
5. **Execution shape:** A, B or C of §7 — and with it whether §4's documented constraint is
   amended or reversed.
6. **Failure/partial semantics:** a 3-strategy card where round 2 fails — does the card stay
   open on the remaining plan, park with an inbox error naming the round, or complete with a
   named gap? Today's rule is "readiness is all recorded rounds" (§3.5).
7. **Parked cards** (`start: false`, Bucket) with a plan: is the plan durable, and does Start
   still mean "start the first round"?
8. **Cap:** is there a maximum number of strategies per card (cost, wall time, index size)?

## 10. What this recon did not do

No provider call was made, so latency and answer quality of the configured Decision API are
unmeasured here; the 8 s timeout and the "one Choice per call" limits are read from code, not
observed. The app was not run, so nothing here is a measurement of the current picker's
behaviour under a real project. No file outside this artifact was written, and no state, gate or
completion state was read as mutable.
