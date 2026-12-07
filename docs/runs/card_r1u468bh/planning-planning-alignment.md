---
version: 1
task: planning-alignment
recipe: planning-research
skill: stelow-workflow-tech-planning (planning:15 — Bidirectional Alignment Check)
generated_at: 2026-12-06
workspace: /home/deploy/repos/bb-plugin-stelow
head: c8f23922 (feat/research-multi-strategy)
check_depth: deep (quality=production)
review_mode: Auto
classification: product_needs_update
blocking_items: 0
spec_deltas: 2 required, 4 advisory
inputs:
  - plans/spec-product_2.md (revision 2, approved via Auto at gate-approved.md)
  - scope-map.json (card-r1u468bh-scope-map-v1, status approved)
  - architecture/selected-architecture.md
  - interfaces/selected-interface.md (C-hybrid-list-with-plan-strip)
  - runs/exec_hvyu9q0q/plans/stack-research.md
  - runs/exec_hvyu9q0q/plans/testing-strategy.md
executed_during_check: nothing (node_modules/ is absent; every claim below is read from source, not from a run)
---

# Bidirectional alignment check — multi-strategy research cards

## 1. Verdict

**`product_needs_update` — two corrections, neither fatal.**

The tech plan (scope map + selected architecture) fits the product spec's *shape*: all five
IN rows are still feasible, the chosen construction (plan column + sweep chaining + prompt
clause + independent suggestion slice) survives contact with the code, and no scope needs a
file another scope rewrites. Two things the product spec asserts about *how* the feature
works are false against this checkout:

| # | Spec assertion | What the code offers | Consequence |
|---|---|---|---|
| **F1** | The suggestion "reads the live draft through the composer handle (`useComposer()` for the route draft, `useComposers()` matched by the dialog's `draftKey`)" (§3.7, `assumptions_resolved.picker-input-source`, `critique_resolutions.picker-input-source`) | `useComposers` does not exist; `useComposer()`/`useComposerView()` are mount-scoped to one composer, and the host composer rendered by the dialog is uncontrolled | AC5 and AC7 are not implementable where the spec puts them; the affordance's home must change |
| **F2** | "`completeCard` refuses while the plan is non-empty" (scope-3, §3.5 "the research completion path refuses") | `completeCard` cannot read `research_plan` (narrow deps, deliberate), and `cli-done` is a second research completion path that no sweep re-checks | AC3 holds (sweep) but the DoD's "never reports Done" does not, unless the guard reaches both call sites |

Review Mode is `Auto`, so the reference's auto path is "update spec-product to v+1 and
segue". This artifact states the exact deltas (§6) rather than writing `spec-product_3.md`:
this task's declared output is the alignment report, and the coordinated spec write belongs
to the same pass that writes `spec-tech`. **The plan gate must not open on
`spec-product_2.md` while §6 D1 and D2 are unapplied.**

## 2. Method

Quality `production` ⇒ deep check: each scope's ACs and capabilities were compared against
the code they name, not against the scope map's own prose. Every file:line below was read in
this checkout at `c8f23922`. Nothing was executed (`node_modules/` absent), so no gate,
test, or build claim here is a measured one — each is a statement about source text.

The reference's classification vocabulary is used verbatim: `aligned`,
`product_needs_update`, `blocking`.

## 3. Findings

### F1 — the suggestion cannot read the create dialog's draft (product spec delta D1, HIGH)

**Claim under test.** Spec §3.7: the button "reads the live draft through the composer
handle (`useComposer()` for the route draft; `useComposers()` matched by the dialog's
`draftKey` when the dialog owns its own), and is disabled with that reason while the draft is
empty" — which is what makes AC5 ("the matching strategies replace the selection") and AC7
("Given the draft is empty … the button is disabled") coherent.

**Measured.**

1. `@get-bb/plugin-sdk@0.4.108` (the pin in `package.json`) exports
   `useComposer(): PluginComposerApi` and `useComposerView(): ComposerView` — and no plural
   form (`bundled-types/bb-plugin-sdk-app.d.ts:2869,2992,3019,3027`).
2. Both are scoped to *one* composer: `PluginComposerScope` is a single
   `thread | queued-message | side-chat | new-thread` value, documented as "Where
   `useComposer()` writes", and `ComposerView` as "the composer a plugin surface is **mounted
   in**" (`:2064-2115, 2126-2140`). There is no `draftKey` argument anywhere in the hook
   surface; `draftKey` is a *prop of the host component* (`:2670`, "drafts survive reloads and
   are shared by every composer using the same key") with no read API.
3. The composer the research dialog renders is `experimental_NewThreadComposer`, wrapped by
   `CreateCardComposer` (`components/creation/create-card-shared.tsx:45-70`). Its props carry
   no `value`, no `onChange`, no `onDraftChange`; `initialPrompt` is a **seed** ("Seeds the
   draft, only while the draft is still empty", `:2662-2670`); `onSubmit` is the only channel
   that yields text, via `submissionOf(request)` (`create-card-shared.tsx:21-38`).
4. The dialog is a plugin-owned modal (`CreateCardDialogShell` → `ui/dialog`), not a composer
   mount. The host's only documented way to place plugin UI *inside* a composer is
   `definePluginApp(...).composer.customize({actions|banners|plusMenu})`
   (`PluginAppComposer`, `bundled-types/bb-plugin-sdk-app.d.ts:2183-2210`), whose components
   receive `useComposer()` and `useComposerView()` — scope filtering is by composer *kind*
   only, never by instance.

**What survives.** AC5's *outcome* (picks replace the selection, ranked, editable, attributed)
and AC7's *outcome* (no text ⇒ the affordance is unavailable and says why) are both
achievable. What does not survive is the mechanism and therefore the button's location:
inside the modal there is no draft to read.

**Buildable shapes, ranked.**

| Shape | What it costs | Verdict |
|---|---|---|
| **A. Composer-mounted affordance** — register a composer `action`/`banner` (scope kinds including `new-thread`) that reads `useComposer().text`, calls the suggestion RPC, and writes the picks into plugin state the dialog renders | the button lives in the composer's action row / banner, not in the picker block; it must self-filter to the research dialog (the customization cannot target one instance), and one small store bridges composer → dialog | **recommended** — the only shape that reads the real draft and keeps "never submitted on the user's behalf" |
| **B. Suggest at submit** — no picks ⇒ `Start` runs the suggestion first | no preview, no edit-before-start; contradicts §3.7 "every pick stays editable afterwards" and the OUT row "submitting on the user's behalf" | reject |
| **C. Plugin-owned prompt field** — replace the host composer with a controlled textarea | loses attachments, provider/model/reasoning pickers, environment seeding — the reason `CreateCardComposer` exists | reject |

**Second-order consequence of A.** The selected interface is `C-hybrid-list-with-plan-strip`
and `interfaces/selected-interface.md` places the strip in the dialog. A composer-mounted
button means the hybrid's top strip gains a *sibling* rather than a member. That is an
interface note for spec-tech, not a re-selection: the strip, the chips and the plan line are
unchanged.

### F2 — the completion guard reaches one of two Done paths (product spec delta D2, HIGH)

**Claim under test.** Scope-3: "`completeCard` refuses while the plan is non-empty" and
"`completeCard` — the single terminal writer".

**Measured.**

- `completeCard(deps, cardId, options)` (`server/runtime/card-completion.ts:34-52`) takes
  `CompletionDeps = { updateCard, recordStageEvent }` — no card read, no `research_plan`.
  That narrowness is deliberate and documented: it exists so the poll paths stop re-deriving
  the column set (`card-completion.ts:1-20`).
- Two research paths reach it:
  - `research-track-sync.ts:191 completeResearch(...)` → `completeCard(...)` at `:152`, from
    the 45 s sweep;
  - `cli-done.ts:84 doneResearch(...)` → `completeCard(deps, card.id)` at `:116`, from the
    worker's own `bb stelow done`.
- `sweepTrack` bails before doing anything on a terminal card
  (`research-track-sync.ts:110 isTerminalTrackStatus(card.status)`), so once `cli-done` has
  completed a card, **no later sweep can chain the remaining plan steps**. A round-1 worker
  that runs `bb stelow done` after a PASS terminates the card with two strategies queued —
  exactly the Early Done the DoD forbids, reached by a different door than AC3's.

**What this changes.** Not the DoD, not AC3, not the readiness invariant. The scope's
*surface*: scope-3 must own both call sites through one shared refusal
(`planPending(raw)` — already written in the untracked `lib/research-plan.mjs:88`) and
leave `completeCard` as the single writer. The refusal wording constraint from the spec still
holds at both doors: it names the remaining rounds and never reads as "index unreadable", so
no worker is pushed into a verify loop.

### F3 — chaining needs one new dep, not a scheduler (aligned; planning correction C1)

`ResearchTrackSyncDeps` (`research-track-sync.ts:24-37`) is narrow by design and has no
respawn seam. The composition root already has everything a chain needs:
`ResearchTrackDeps.respawn(cardId, presetId, reason, {strategyId, flavor:"append", roundNo,
roundStamp, roundFile})` (`server/runtime/research-track-deps.ts:71`), and
`runResearchStrategy` (`server/runtime/research-strategy-rounds.ts:31-72`) already performs
the whole round: preset pick, round numbering from `strategyList(card).length + 1`, respawn,
**record only after the respawn succeeded** ("a failed respawn must leave the history and the
index untouched"), trail comment, realtime publish, and a `{ok:false, error}` refusal shape.

So `chain` is one new dep on `ResearchTrackSyncDeps` wired to that handler. Two traps:

- the handler *records* the round itself; a sweep that respawns directly as well would
  double-record it — call the handler, never the respawn;
- `strategyRound` derives the round number from history length, which is why "pop the step
  when the worker starts" and "record when it is live" can differ by one tick — the window
  `selected-architecture.md` already declares acceptable.

### F4 — the Summary clause lands in `researchCardValues`, and the append rule needs an explicit carve-out (aligned; correction C2)

`createTrackPrompts` assembles shared clauses first, per-card values last
(`track-prompts.ts:216-235`), and `researchSteps()` takes no arguments *on purpose* ("an
input read here is a per-card byte before the card values block, which is the exact
regression the file's header warns about", `:121-129`). The testing strategy's "the clause
sits in the card-values block, after the shared prefix" is therefore the only placement that
does not regress the cache — confirmed.

Two wording facts the Done Criterion must honour:

- The existing "never rewrite" sentences are scoped to *items*, not sections: the append
  flavor line says "APPEND a new ### section for it — never rewrite, delete, or re-check
  existing items" (`:98-100`), and Step 3 ends "never rewrite existing items" (`:155-158`).
  `## Summary` is not an item, so there is **no direct contradiction** — but a model reading
  "never rewrite" as absolute would skip the clause. The new text must name `## Summary` as
  the single section a final round may rewrite and forbid every other section.
- The index template already calls `## Summary` a "concise **cross-strategy** synthesis"
  (`:140-141`), so the clause is consistent with the documented shape rather than an
  amendment to it.

### F5 — `defaultMode: "api"` contradicts the registry's own rule and needs a code-level sentence (aligned; spec delta D3, MEDIUM)

`lib/decision-points.mjs:14-16`: *"No point ships executing until its judgments are calibrated
on real traffic (review_policy precedent)"* — and all six existing entries are
`defaultMode: "rules"` (`:97-166`). The spec knowingly deviates (§3.8) and assigns the
justification to `docs/decision-routing.md`. That is not enough: the rule lives in the
registry header, so the exception belongs next to the entry (or the header sentence is
amended), or the next reader applies the rule and reverts it.

Also verified, and load-bearing for the fallback design: `needsSchemaForPoint(id)`
(`:57-61`) returns `"jev"` for any point whose kinds are not all `choice` — a `noul` point
therefore **cannot** be served by a labels-only or Choice-only provider, so "labels-only ⇒
ranked shortlist" is not an edge case, it is a required path. `docs/decision-routing.md:12`
says "Six registered points"; the scope already assigns that sentence to scope-5.

### F6 — the dual-accept contract changes what the host reports as REQUIRED (aligned; correction C3, MEDIUM)

`createResearchCard.input` (`server/lifecycle-rpc-contract.ts:142-165`) is `.strict()` with
`strategy: z.string().min(1).max(60)` at `:158` — required. Dual-accept means both fields
optional plus an exactly-one refusal. Three facts to plan around:

- The file contains **no** `.refine`/`superRefine` on any RPC input, so a cross-field refusal
  is a new pattern here.
- This same file documents, twice, that the *host derives REQUIRED from optionality* and that
  its plugin probe is refused when the derived schema demands a field the handler actually
  tolerates (`:145-157`, `:170-180`). Making both fields optional flips the derived shape in
  the opposite direction — permissive schema, refusing handler — which is the safer of the
  two failure modes but must be tested.
- `tests/card-creator-environment-optional.test.mjs:30` already builds the research create
  payload as `{strategy:"x"}`; that is the file where the probe contract is asserted, and it
  is the file that must grow the both-fields/neither-fields refusal cases.

**Open choice for spec-tech:** strict dual-accept (spec as written) versus
`strategy` required + `strategies` optional (probe-proof, but "exactly one of" becomes "at
least the legacy field, whose value must equal `strategies[0]`"). Recommend the spec's
dual-accept, with the probe test extended — the probe omits only `environment` today, and no
evidence suggests it calls `createResearchCard`.

### F7 — AC2's "card body names the remaining steps" needs one new projected field (aligned; correction C4, LOW)

`card-detail-presentation.ts:264` projects `researchStrategy: card.research_strategy` and
nothing else about the plan; `components/detail/research-detail-content.tsx:58` joins
`card.researchStrategies` for pills. The status line therefore needs an additive output field
on the card-detail contract plus the client type — trivial, but it is a contract change that
scope-2 must own rather than discover mid-implementation.

### F8 — `research_plan` is one line, and the schema is already shaped for it (aligned)

`CARD_COLUMNS` (`server/core-migrations.ts:18-38`) is a plain array; `ensureColumns(db,
"cards", CARD_COLUMNS)` runs at `:207`. Appending `["research_plan", "TEXT"]` is additive and
touches no released statement, which is why the stack research's claim that it misses the
6-entry `BASE_MIGRATION_STATEMENTS` hash fixture holds: that array (`:41+`) is not edited by
a column append. Inherited from `plans/stack-research.md`, not re-measured here.

### F9 — two untracked modules already implement scopes 2 and 5 (adopt-or-delete, must be decided in spec-tech)

Present, uncommitted, and matching the scopes almost line for line:

| File | Lines | Exports | Docstring claims |
|---|---|---|---|
| `lib/research-plan.mjs` | 98 | `RESEARCH_PLAN_CAP=3`, `RESEARCH_PLAN_MAX_ATTEMPTS=3`, `readPlan`, `writePlan`, `planFromOrder`, `dropFirstStep`, `nextPlanStep`, `notePlanFailure`, `planPending`, `planLine` | `tests/research-plan.test.mjs` — **does not exist** |
| `lib/research-suggest.mjs` | 95 | `SUGGEST_SHORTLIST_SIZE=6`, `SUGGEST_MIN_SHORTLIST=2`, `shortlistStrategies`, `resolveSuggestion` | `tests/research-suggest.test.mjs` — **does not exist** |

Neither has a `.d.mts` sibling, and `tests/declaration-surface` (a blocking gate in the
testing strategy) requires one for every `lib/*.mjs`. Divergences from the approved scope
map, all of which are decisions rather than defects:

- plan storage shape is `{ steps, attempts }`, not "a bare JSON array of strategy ids" as
  `selected-architecture.md` states (the module reads both, which is the better shape because
  the attempt counter is per-step state the architecture also requires);
- `nextPlanStep({ plan, workerLive, attempts })` takes no `history` — history is only needed
  for round numbering, which the existing handler derives itself (F3);
- the shortlist minimum is **2**, while scope-5 says "3–6 candidates" and spec §3.7 repeats
  it. Both are defensible; they cannot both ship. Recommend the module's 2 (its rationale —
  "below this many the button is not worth a provider call" — is a real cost argument) and
  the spec's "3–6" becomes "2–6";
- `planPending(raw)` is precisely the predicate F2's two call sites need, so adoption is the
  cheaper path to a correct guard.

Adoption is not free: two test files, two `.d.mts` siblings, and the docstrings' claims
become obligations. Deletion is also legitimate — but then a scope must not silently ship
against a module that already encodes a *different* attempt/cap policy than the one planned.

### F10 — AC by AC against the code

| AC | Verdict | Evidence / correction |
|---|---|---|
| AC1 up to 3 ordered picks, 4th disabled with the cap named | **aligned** | `strategy-picker.tsx` is 175 lines of radio-cards today (`:6`, `:66`); multi mode is additive. `TrackDialogConfig.payloadKey` (`create-track-dialog.tsx:20`) must widen and `callTrackCreate` (`:93`) must send `strategies`; the "Start needs a pick" rule at `:128` becomes "non-empty array". Explore keeps `payloadKey:"stageId"` (`:39`). |
| AC2 round 2 starts from the plan with no user action; body names remaining steps | **aligned** | chain seam = F3; status line needs the projected field = F7 |
| AC3 plan non-empty ⇒ not completed, round verify unchanged; | **partially aligned** | holds for the sweep; the `cli-done` door is F2. The readiness predicate (`lib/research-ready.mjs:17`) is untouched, as specified. |
| AC4 final round names every strategy and requires the rewrite | **aligned** | placement + wording constraints in F4 |
| AC5 the API replaces the selection in rank order, names the source | **product_needs_update** | the *input* side is F1; the output side (replace, cap 3, attributed line) is unchanged and buildable |
| AC6 no route / timeout / labels-only ⇒ ranked shortlist, fallback named | **aligned** | `needsSchemaForPoint` ⇒ `"jev"` makes the fallback mandatory (F5); the untracked `resolveSuggestion` already returns a `source` |
| AC7 empty draft ⇒ button disabled with that reason | **product_needs_update** | F1 — the disabled condition can only be evaluated where the draft is readable |
| AC8 pending step ⇒ "Explore another strategy" refused, remaining steps named | **aligned** | `research-strategy-rounds.ts:31-72` already returns `{ok:false, strategy:null, error}` refusals before `respawn`; the plan refusal is one more branch in the same shape |
| AC9 Explore stays single-select | **aligned** | the picker's default is single; Explore's config keeps `stageId` and no multi opt-in |

No AC is untestable. The testing strategy's AC→test map survives intact except for the two
AC5/AC7 rows whose *wording* inherits F1's mechanism: those tests must be written against
whichever shape D1 selects, and a rendered test asserting "the button reads `useComposer()`
from the dialog" would be a test of an API that does not exist.

## 4. What the tech plan must not do (guardrails confirmed by this check)

- **Do not make readiness plan-aware.** Five consumers share `isResearchReadyForReview`
  (`research-track-sync.ts:246`, `cli-done.ts:97`, `cli-verify.ts:361`,
  `cli-review-subject.ts:176`, plus wiring). The spec's own invariant and scope-3's out-of-scope
  row agree; F2's fix must not tempt a sixth meaning into the predicate.
- **Do not add an argument to `researchSteps()` or `exploreWorkStep()`.** Both are
  argument-less for the prompt-cache reason stated in their docstrings.
- **Do not pre-record a planned round.** `runResearchStrategy` records only after a live
  respawn; a planned round with no worker is the phantom the current code refuses to create.
- **Do not let the suggestion write.** The RPC returns picks; the dialog (or the composer
  store) applies them. Two writers to one ordered selection array is the failure mode.
- **Do not widen the picker's cap without solving the review-load argument.** The cap is a
  review judgment (worst case ~12 files), and its justification is already corrected in the
  spec's `critique_resolutions.cap-evidence`.

## 5. Deferred / logged, not actioned

- **Resuming a failed step** (scope map `openDecisions` #2) remains open. Nothing in this
  check forces the answer: `research_plan` survives a restart either way, and the refusal
  names the blocked step either way. Spec-tech must pick "automatic on answer" or an explicit
  "resume plan" action and pin it — an unresolved "either" here becomes a phantom wait.
- **Approval provenance** is unchanged and remains what the scope map says: no human scope
  gate ran; Review Mode `Auto` with `review_gates: []`.
- **Fan-out provenance** stays out of scope (fanned-out build cards keep the primary).

## 6. Product spec deltas for `spec-product_3.md` (Auto mode: apply, then segue)

**D1 (required).** Rewrite §3.7's draft-read sentence, `assumptions_resolved.picker-input-source`,
and `critique_resolutions.picker-input-source` to the shape chosen in F1. Recommended text:

> It reads the prompt draft from the composer mount it lives in — the host exposes live draft
> text only to a surface mounted inside a composer (`useComposer().text` /
> `useComposerView().draft.text`); the creation dialog's own composer is uncontrolled and
> reports text only on submit. The affordance therefore registers as a composer customization
> (an action/banner in the `new-thread` scope) and writes its picks into the selection the
> dialog renders. It is unavailable, with that reason, while the composer's draft is empty.

AC5 and AC7 gain one clause each naming the composer (not the dialog) as the surface that
holds the draft; their outcomes are unchanged.

**D2 (required).** In §3.5 and 3.6, replace "`completeCard` refuses while the plan is
non-empty" with the two-door statement: *both* research completion paths — the idle sweep and
the worker's `bb stelow done` — refuse while the plan is non-empty, through one shared
predicate, with `completeCard` remaining the single writer. Add the reason: a card completed
by `done` is terminal and is never swept again, so a sweep-only guard would let round 1
certify a three-strategy card.

**D3 (advisory).** §3.8: state that the registry's "no point ships executing until calibrated"
rule is deliberately excepted for this point, and that the exception is written into
`lib/decision-points.mjs` next to the entry *and* into `docs/decision-routing.md` (which
already must go from six points to seven).

**D4 (advisory).** §3.7's "3–6 candidates" → the shortlist's actual floor (recommend 2–6, per
F9), so the spec and the module do not disagree on the first review.

**D5 (advisory).** §3.7 and the OUT row: name the composer-mounted affordance in the OUT list
of "explore-side suggestion" only, so the two suggestion surfaces are not confused later.

**D6 (advisory).** DoD bullet 2 gains the `done` door explicitly ("neither the sweep nor the
worker's own `done` completes a card whose plan is non-empty"), because the current phrasing
is arm's-length from the door that actually opens first.

## 7. Corrections the tech plan must carry (no spec change)

| # | Correction | Where it lands |
|---|---|---|
| C1 | Chaining is one new `ResearchTrackSyncDeps` dep wired to `runResearchStrategy`; never respawn from the sweep directly (double-record) | scope-2 |
| C2 | The Summary clause goes in `researchCardValues`; `researchSteps()`/`researchFlavorLine` stay argument-less; the clause must carve out `## Summary` explicitly against the "never rewrite" wording | scope-4 |
| C3 | Dual-accept refusal is a new cross-field pattern in a file with no `.refine`; extend `tests/card-creator-environment-optional.test.mjs` for the probe contract | scope-1 |
| C4 | AC2's status line is an additive card-detail output field + client type, owned by scope-2 | scope-2 |
| C5 | Scope-3 owns `cli-done.ts:116` as well as `research-track-sync.ts:152`; the refusal predicate is `planPending(raw)` | scope-3 |
| C6 | Adopt-or-delete both untracked modules **in writing** in spec-tech, with the test + `.d.mts` obligation named if adopted (and the shortlist floor reconciled with D4) | scope-2, scope-5 |
| C7 | `payloadKey` widens to include `strategies`; `callTrackCreate` sends the array; `if (!selection)` becomes an emptiness check | scope-1 |

## 8. Limitations

- **Nothing was executed.** `node_modules/` is absent in this checkout, so no gate, test, or
  type-check output backs any claim here; every statement is about source text at
  `c8f23922`. `npm ci` (or a prepared workspace) is a precondition for the first gate claim
  anywhere in this cycle.
- **The host runtime is not vendored.** F1's findings are read from
  `@get-bb/plugin-sdk@0.4.108`'s bundled types (same version as the `package.json` pin) from a
  separate checkout (`/home/deploy/work/matrix-repro/node_modules/@get-bb/plugin-sdk`), not
  from this workspace. `useComposer`/`useComposerView` are delegated to the host runtime
  (`dist/app.js:26-27`), so their *behaviour outside a composer mount* is not verifiable from
  the package: F1 rests on the documented scope ("the composer a plugin surface is mounted
  in") and on the host component's prop list, both of which are unambiguous. If shape A is
  chosen, its first task is a five-line probe against a live host.
- **`docs/runs/card_cbnihg4c/setup.md:139`** records an earlier investigation reaching the
  same conclusion about the `useComposer()` family being a host API, which corroborates F1
  from a different direction.
- **Line budgets are from the stack research**, not re-measured: `track-prompts.ts` 326,
  `research-artifacts.ts` 379/400, `strategy-picker.tsx` 175, `create-track-dialog.tsx`
  271/400. `tests/*.test.mjs` is 605 (re-measured, matches both dependencies).
- **Two of the four planning-research dependencies** (execution order, verification) may add
  cases; this artifact owns the product↔tech comparison, not the task breakdown.
- `lib/research-plan.mjs` and `lib/research-suggest.mjs` were left exactly as found
  (untracked, unmodified); no repo file was changed by this check.
