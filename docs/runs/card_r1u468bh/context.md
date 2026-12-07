---
stage: context
task: context-synthesis
recipe: strategic-context
skill: stelow-workflow-orchestrator
workflow_id: card_r1u468bh
generated_at: 2026-12-06T13:20:00Z
workspace: /home/deploy/repos/bb-plugin-stelow
commit: c8f23922 (package.json 0.104.3)
inputs:
  - strategic/context-analysis.md
intent: feature
appetite: Lean
review_mode: Auto
outputs_for: shape
---

# Strategic context — one compound answer from several research methods

Synthesis of `strategic/context-analysis.md` (multi-method market analysis, Variant 1,
adapted in-domain). This is the hand-off document: Shaping reads **this**, and follows a
link into the analysis only when it needs the argument behind a bullet.

---

## 1. The card in one paragraph

The request asks for four things on the Research board: select several strategies, a
one-click "let Stelow choose" affordance backed by the Decision API, API-decided ordering
(possibly a per-card native bb workflow), and a deliberate output shape. Measured against
this checkout, the four claims are **one product decision — what a multi-strategy card is
for — plus one surface nobody owns** (the `## Summary` that every card already promises and
no round ever rewrites). The compound answer is cheap here; mere quantity is not.

**Thesis handed to Shape:** ship multi-select with serialized append rounds *and* a final
synthesis step that owns `## Summary`; make "let Stelow choose" a visible, editable,
shadow-calibrated *suggestion* over a deterministic shortlist; answer sequencing with
catalog data, not a model call; do not build the per-card native workflow.

---

## 2. Executive summary (the 12 bullets Shaping needs)

1. **The synthesis surface already exists and has no owner.** `server/runtime/track-prompts.ts:140-141`
   specifies `## Summary` as "concise **cross-strategy** synthesis"; the only later
   instruction touching the index is "APPEND … never rewrite" (`:99-103`), and the template's
   append sentence names `## Opportunities` and `## Outputs` only (`:150-156`). On a
   three-strategy card the headline prose stays round 1's, forever. Not requested; decisive.
2. **The record is already plural.** `research_strategies` is seeded as a one-element
   *history*, and pills already join `A + B` (`lib/detail-presentation.mjs:5-13`). Multi-select
   is the documented model made reachable at creation — a layout change, not a new concept.
3. **The single-select picker is a shared component with a legitimate single-select caller.**
   `components/creation/strategy-picker.tsx` serves research creation *and* "Explore another
   strategy" (`components/detail/research-detail-dialogs.tsx`). Multi-select is research-only;
   Explore keeps single. This is the cheapest correct scoping decision on the card.
4. **The create dialog still teaches the old model verbatim:** "One strategy per round — run
   more rounds from the card to compound perspectives"
   (`components/creation/create-track-dialog.tsx:66-67`). It is the last single-strategy
   artifact in the flow and must move in the same commit as the behaviour.
5. **Execution is genuinely one-strategy-at-a-time, by construction, not by taste.** A second
   respawn is *refused*, not queued (`server/workers-respawn-guard.ts:31-37`); a round is
   recorded only once its new worker is live (`server/runtime/research-strategy-rounds.ts:53-57`).
   Serial rounds are therefore the natural shape; parallelism would be a new contract, not a flag.
6. **Done is keyed on *recorded* rounds being valid** (`server/runtime/research-track-sync.ts:235-254`).
   A three-strategy plan with one recorded round completes early and invisibly — a defect the
   request introduces unless readiness learns "planned rounds remain". **Highest-severity risk.**
7. **There is no strategy cap anywhere** (`grep maxStrateg*/MAX_STRATEG*/cap`: no matches), while
   `job-to-be-done` alone carries 10 substeps (`lib/research-strategies.mjs:14`). Three composite
   strategies = 30 substep files + 3 round files + 1 index for one card. Recommend a hard cap 3.
8. **One Decision API call can burn 8 000 ms, and state is capped at 8 000 chars**
   (`lib/decision-api.mjs:14-15,154`). A 14-strategy payload is not a prompt; a silent 8 s click
   is not acceptable. Pre-filter deterministically, then ask, and say what is happening.
9. **Policy forbids shipping C2 authoritative.** "No point ships executing until its judgments
   are calibrated on real traffic"; "no point sits at a stage transition"
   (`lib/decision-points.mjs:13-16`, `docs/decision-routing.md:13-14`). `preset-tier` ships
   shadow-only — the exact precedent to copy: record what Stelow would have picked, override nothing.
10. **The product's own bet is rules first, model second** (`docs/decision-routing.md:3-6`;
    default provider `simplejev` is keyless and deterministic). A *sequencing* judgment is exactly
    what that bet declines to spend a model on.
11. **"One round at a time, never parallel batches to merge" is a written commitment**
    (`FEATURES.md:3068-3078`, echoed by `docs/research-architecture-implementation-plan.md:11-40`).
    Append-serialized *strengthens* it by giving it a synthesis; parallel rounds reverse it.
12. **The expensive reading of C3 is the one hosts are commoditizing.** The plugin can already
    render a recipe into a native workflow script with parallel dependency batches
    (`server/bb-workflow-bridge.ts:301-340`) but has **no research recipe** (16 recipes, none for
    research) — and Claude Code now documents generated orchestration whose bundled example is
    `/deep-research` (vendor doc fetched 2026-12-06). The runner is becoming a host primitive;
    the catalog of 14 product playbooks and the joint-output contract are not. Build the moat,
    not the generator.

---

## 3. Where the four claims land

| # | Claim | Verdict | Cost class | Why |
|---|---|---|---|---|
| **C1** | select several strategies | **Ship** — with the round plan in the same change | S | Record already plural; only the form control and a persisted ordered list are new |
| **C2** | "let Stelow choose" via Decision API | **Ship as a suggestion** — deterministic shortlist → API → visible, editable, attributed, shadow-calibrated | M | First decision point at a *creation* moment; must not ship executing |
| **C3** | API decides the sequence | **Reframe** — composition as catalog data (`needs`/`enriches` → topological order, pick-order ties) | S as data / L as API | `n−1` pairwise Choices at ≤8 s = 16–24 s of click latency, and the answer is a confidence, not a schedule |
| **C4** | output shape | **Ship A (append, serialized) + an owner for `## Summary`** | S | Only option that neither reverses the written decision nor needs a new artifact protocol |

**Output-shape decision (A beats B and C on every commitment):**

| Criterion | A. Append, serialized | B. Parallel + synthesis | C. Native workflow per card |
|---|---|---|---|
| Shows a compound | Yes, **once Summary has an owner** | Yes | Yes |
| Writers to `research-index.md` | One, unchanged | Two, new rule | One, new protocol |
| Readiness correctness | + "planned rounds remain" | same + synthesis state | same + run-ledger coupling |
| Machinery gaps | none | synthesis skill | **four** (no research recipe, no per-task prompt field, second write protocol, one-run-per-card) |
| Reverses a written decision | No — strengthens it | Yes | Yes, into generated script |

B and C do not remove the unowned-Summary defect; they relocate it. So shape and synthesis are
one question: **keep one writer, keep serial order, make the last planned step a synthesis whose
only permitted rewrite is `## Summary`.** The mechanism already exists in vocabulary — rounds carry
a `flavor` (`server/workers-types.ts:92`) and the append line is one branch in
`researchFlavorLine` (`server/runtime/track-prompts.ts:96-107`). A third flavor is the whole
contract; `## Opportunities` stays append-only and `parseResearchIndex` never reads Summary
(`lib/research-index.mjs:26-40`), so verify, round-file rules, substep validation and the fan-out
parser stay untouched.

---

## 4. Recommended focus areas (what Shape should spend the Lean appetite on)

**Must be in the shaped scope — the card is incoherent without them:**

- **F1 · Multi-select + ordered round plan.** Research-only; Explore unchanged. The plan is
  persisted with the card and is the source of truth for "what still has to run".
- **F2 · The synthesis round (C4-A).** A third flavor that re-reads every `###` section, rewrites
  `## Summary` only, appends nothing else, as the last planned step.
- **F3 · Readiness counts planned-but-unrun rounds.** Otherwise a 3-strategy card declares Done
  after round 1. This is the correctness test that pins F1+F2 together.
- **F4 · Copy and contract moved in the same commit:** the "One strategy per round" sentence
  (`create-track-dialog.tsx:66-67`), the quoted decision at `FEATURES.md:3068-3078`, and the
  research-architecture doc.
- **F5 · A cap of 3**, stated in the picker and dialog, and enforced where Stelow's suggestion is
  produced. Reason: a card nobody can read is a card whose Summary nobody reads.

**Should be in scope, shaped as suggestion-not-authority:**

- **F6 · "Let Stelow choose".** Copy: **"Let Stelow choose"**, result line naming the outcome
  ("Stelow picked 3 strategies — edit any of them"). Deterministic keyword/contract shortlist
  (14 → 3–6) first, Decision API among the shortlist, an attributed result written into the same
  editable multi-select state, busy copy that names the activity ("Reading your request…"),
  and a fallback that names its reason — including keyless ("used its built-in rules").
  Shadow-calibrate before it ever becomes the default.
- **F7 · Composition as catalog data.** `needs`/`enriches` per strategy → deterministic order.
  Survives the upstream merge because `mergeStrategyContracts` copies local fields and only
  overrides skill/contract/substeps (`lib/research-strategies.mjs:66-80`), so it can land here
  and be proposed upstream later.

**Explicitly out of scope now, with the trigger that would change it:**

- A per-card native workflow, a research recipe, a merge/synthesis *skill*, and parallel rounds.
  Trigger to revisit: a raised cap or a measured wall-time complaint users actually make — at
  which point it becomes a **recipe** reusing `renderInlineWorkflowScript`, not a per-card generator.

---

## 5. Consolidated opportunities (ranked, for Shaping/Critique to attack)

| Rank | Opportunity | Why it matters | Effort | Evidence |
|---|---|---|---|---|
| 1 | Give `## Summary` an owner (synthesis round) | Turns three stapled reports into one answer — the only thing that makes multi-strategy worth anything | S | `track-prompts.ts:140-141` vs `:99-103` |
| 2 | Multi-select research creation, single-select Explore | Removes the flow's only remaining single-strategy artifact; matches the record | S | `strategy-picker.tsx`, `detail-presentation.mjs:5-13` |
| 3 | Make readiness understand a plan | Prevents a silent early Done — the defect this request would otherwise ship | S | `research-track-sync.ts:235-254` |
| 4 | "Let Stelow choose" over a deterministic shortlist | The door for a user who does not know the catalog; safe because it is a visible suggestion | M | `lib/decision-api.mjs:14-15`; `decision-points.mjs:13-16` |
| 5 | Composition as reviewable data | Cheap sequencing knowledge that a model would only guess, and one that survives the upstream merge | S | `lib/research-strategies.mjs:66-80` |
| 6 | A cap of 3 | Readability and review load; the compound dies at 30 substeps | S | absence of any cap; `:14` |
| 7 | Retire the "one per round" copy + quoted decision | The repo's same-commit rule; a stale promise is a second source of truth | S | `create-track-dialog.tsx:66-67`; `FEATURES.md:3068-3078` |
| — | Per-card native workflow / research recipe / parallel rounds | Deferred with a named trigger; the runner is going commodity | XL | `bb-workflow-bridge.ts:301-340`; `docs/native-workflows.md:14-19` |

---

## 6. Open questions Shaping should resolve (deliberately not resolved here)

Schema-level design belongs to `design`/`architecture`; these are the shape-level choices:

1. **Where the plan lives** — one new field on the research record vs. derived from
   `research_strategies` history. (Analysis recommends one persisted ordered list; field names open.)
2. **How the synthesis round is requested** — is it always the last planned round, or a step the
   user can decline? (Analysis: always last when the plan length is ≥2; single-strategy cards are
   unchanged.)
3. **Whether the cap is 3 or configurable** — recommend fixed 3 for Lean appetite; a configurable
   cap is YAGNI until a user asks.
4. **Where the pre-filter's heuristics live** — reuse per-strategy `keywords`
   (`lib/research-strategies.mjs:10-24`) or a dedicated matcher. (Analysis: `lib/` + a node test,
   per the repo's standard.)
5. **Shadow calibration's home** — a seventh decision point, or a research-only recorder alongside
   the existing six.

---

## 7. Risks Shaping must carry

| Risk | Severity | Mitigation |
|---|---|---|
| Card completes after round 1 (plan ≠ recorded rounds) | **High** | F3, pinned by a test |
| Silent selection reads as the tool guessing | **High** | Editable attribution, shadow-first, honest keyless copy |
| A wrong dependency table mis-orders research | Medium | It is reviewable data with a test — a wrong table is a diff, not an incident |
| 8 s click on the create dialog | Medium | Pre-filter, named busy state, fallback with a reason |
| Index past readability at 3 composites | Medium | Cap 3; Summary owns the compound |
| Copy/prose drift | Medium | `FEATURES.md`, dialog copy, architecture doc in the same commit |
| Scope creep into the native path | Medium | Written trigger for revisiting |

**Falsifiers that would overturn the thesis:** users pick 2+ strategies and never read Summary
(then round files are the value, not the compound); a measured wall-time floor users complain about
at 2–3 strategies (then parallelism earns its writer cost); a shadow run agreeing with user picks
and rarely overridden (then C2 can become the default rather than a button).

---

## 8. Evidence and provenance

- **Primary input:** `strategic/context-analysis.md` (this run, `stelow-product-multi-method-market-analysis`,
  Variant 1 adapted in-domain; Variant 2 refused — no market and no news cycle exists for an
  internal board, so its sections would have been invented).
- **Orientation:** `runs/exec_1o0kpyyo/recon/setup.md` (read-only recon at `c8f23922`).
- **Independently re-verified for this synthesis** (not inherited): the `## Summary` contract and
  the append flavor (`server/runtime/track-prompts.ts:96-160`); the decision-point registry policy
  (`lib/decision-points.mjs:1-25`) and its six points + `preset-tier` shadow rule
  (`docs/decision-routing.md:1-20`); the create-dialog single-strategy copy
  (`components/creation/create-track-dialog.tsx:60-80`); readiness gating on recorded rounds
  (`server/runtime/research-track-sync.ts:230-258`); the respawn refusal
  (`server/workers-respawn-guard.ts:25-45`); the 14-strategy catalog with contracts and JTBD's 10
  substeps, and `mergeStrategyContracts` overriding only skill/contract/substeps
  (`lib/research-strategies.mjs:1-85`); and the **absence** of any strategy cap (`grep`: no matches).
- **External evidence:** exactly one fetched vendor document — Claude Code's dynamic-workflows page
  (`code.claude.com/docs/en/workflows`, 2026-12-06) — used only for the "runner is going commodity"
  direction signal. No market size, competitor, or statistic is asserted anywhere in this chain.
- **Not done:** no provider call was made (Decision API latency and answer quality are unmeasured;
  the 8 s timeout and one-Choice-per-call limit are read from code); the app was not run, so no
  measurement of the live picker exists. No `state.md`, gate, or completion file was read for
  mutation or written.
