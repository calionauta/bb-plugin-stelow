---
stage: context
task: context-analysis
recipe: strategic-context
skill: stelow-product-multi-method-market-analysis
contract: stelow-multi-method-market-analysis-v1
workflow_id: card_r1u468bh
generated_at: 2026-12-06T13:05:00Z
workspace: /home/deploy/repos/bb-plugin-stelow
commit: c8f23922 (package.json 0.104.3)
variant: Variant 1 — General Deep Analysis, adapted in-domain
scope_note: >
  The card is a feature request about the Research board of one plugin. There is no
  external market to size and no seven-day news cycle, so Variant 2 (Weekly Intelligence
  Canvas) is inapplicable — its announcements/partnerships/regulatory sections would have
  to be invented. Variant 1's four methodologies and its three horizons are applied to the
  life of this capability: how research selection got its present single-strategy shape,
  what each of the four requested changes actually costs today, and where the next two
  cycles of host-level agent tooling take it. Every in-repo claim is a local `file:line` or
  a commit; the one external signal is a fetched vendor document, named as such. No market
  size, competitor, or statistic is asserted — a fabricated landscape would be worse than
  none.
---

# Context analysis — the research card that can hold several methods

Intent `feature` · Appetite `Lean` · Review `Auto` (no human gates) · productType `software` ·
uiScope `true` · Workspace `bb-plugin-stelow` at `c8f23922` (clean for this card's purposes;
nothing outside this artifact was written).

The request, verbatim:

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

## 0. The finding that reorganizes the question

The request reads as four features. Measured against this checkout, it is **one product
decision and one unowned surface**, and the four items sit at wildly different cost.

**(a) The card's most-read surface already promises a synthesis that nobody writes.**
The worker prompt specifies the index as:

```
## Summary
<concise cross-strategy synthesis, evidence limits, key decisions — keep it short>
```
(`server/runtime/track-prompts.ts:140-141`)

and the card renders that `## Summary` as its prose body
(`lib/research-index-sections.mjs:19-20`). The word *cross-strategy* is in the contract.
But the only instruction that ever touches the index afterwards is:

> "A previous strategy round already wrote to research-index.md. Load the playbook below and
> APPEND a new ### section for it — never rewrite, delete, or re-check existing items."
> (`server/runtime/track-prompts.ts:99-103`)

The template's own follow-up sentence names `## Opportunities` and `## Outputs` as
append-only and is silent about `## Summary` (`:150-156`). So on a three-strategy card the
headline prose is still round 1's, forever, and no round is told otherwise. **The
multi-strategy card's synthesis surface already exists; it has no owner.** Nothing in the
request asks for this, and it is the thing that decides whether a multi-strategy card is a
compound or three unrelated reports stapled together.

**(b) The four claims are not peers.** In cost classes, from this codebase:

| # | Claim | What it really is | Cost class |
|---|---|---|---|
| C1 | select several strategies | form control + a persisted ordered list + a round plan | **S** — the record already speaks plural: `research_strategies` is seeded as a one-element *history*, labels already join as `A + B` (`lib/detail-presentation.mjs:5-13`; recon §2) |
| C2 | "let Stelow decide" via the Decision API | **a new user-facing decision point** — the first one at a creation moment, the first whose output a user sees and may reject | **M** — one RPC, one registry entry, one affordance with a busy state and an honest failure exit |
| C3 | the API decides the *sequence* | **a scheduling model** (or, as this analysis argues, a data table) | **L** if done with the API; **S** if done with catalog data |
| C4 | the output shape | **an ownership contract** for `research-index.md` | **S** (append-serialized) → **XL** (parallel + merge skill + no research recipe) |

**(c) The expensive interpretation of C3 is the one the host is commoditizing.** The plugin
can already render a recipe into an inline bb workflow script and run dependency batches in
parallel (`server/bb-workflow-bridge.ts:301-340`), and it has **no research recipe** — 16
recipes, none for research (`data/stelow-recipe-catalog.json`). Meanwhile the harness layer
has started shipping exactly that capability generically: Claude Code documents "dynamic
workflows — a JavaScript script that orchestrates many subagents … Claude writes the script
for the task you describe" whose bundled example is `/deep-research` — "fans out web searches
on a question across several angles, fetches and cross-checks the sources it finds, and
synthesizes a cited report" (`code.claude.com/docs/en/workflows`, fetched 2026-12-06).

Reading those two facts together is the strategic core of this card: **per-card workflow
generation is becoming a host capability, and what a host cannot have is the domain knowledge
of which of Stelow's 14 product playbooks compose, in what order, and what a joint output must
contain** (`lib/research-strategies.mjs:10-24`: 14 strategies, contracts `single` / `variant` /
`composite`, JTBD alone carrying 10 substeps). Build the catalog and the owning synthesis;
do not build the generator.

**Thesis this analysis hands to Shape:** ship C1 with C4 in its serialized append shape plus a
synthesis step that owns `## Summary`; make C2 a visible, overridable *suggestion* over a
deterministic pre-filter, never a silent selection; answer C3 with `sequence` data in the
strategy catalog rather than a model call; do not build the per-card native workflow.

---

## 1. Method and adaptation

Variant 1 of `stelow-product-multi-method-market-analysis` (General Deep Analysis) is applied
here with its four lenses — PESTLE, Foresight, Delphi, Wardley — reassigned from a *market* to
a *capability inside a product*: the constraints that govern this affordance's life are policy,
cost, user mental model, execution machinery, and written contracts, not competitors. Variant 2
is refused, see frontmatter. Horizons are the skill's three, rescaled to the repository's own
clock: the past year of this capability, the present (Today → 1 year), and the next two cycles.

Evidence policy: in-repo claims are `file:line` at `c8f23922`, spot-verified for this document
rather than inherited from recon (the recon `runs/exec_1o0kpyyo/recon/setup.md` is the map;
the checks below were re-run). One external document was fetched and is named where used. No
external market fact is asserted, so the shared web-research contract is engaged only for that
single vendor doc.

---

## 2. PESTLE — the six constraint families that actually bind

| Lens | Constraint in this capability | Evidence | What it forbids |
|---|---|---|---|
| **Political** (ownership, policy) | Strategy *contracts* (skill, single/variant/composite, substeps) are merged from upstream `product-strategies.json`; local presentation fields always win | `lib/research-strategies.mjs:66-80` | A composition table invented only here: it must be shaped so it survives the merge, and proposed upstream |
| | Decision-routing policy: six points, and **"no point sits at a stage transition"**; **"No point ships executing until its judgments are calibrated on real traffic"** | `docs/decision-routing.md:13-14`; `lib/decision-points.mjs:13-16` | C2 shipping as an authoritative chooser. It is the first point at a *creation* moment — the policy says shadow first |
| | `skills/` is synced and overwritten; `FEATURES.md` + prose must move in the same commit as behaviour | repo `AGENTS.md` "Feature inventory" | Changing the shape without rewriting the quoted decision at `FEATURES.md:3068-3078` |
| **Economic** (provider turns, wall time) | Every round is a whole worker thread; research fan-out spawns children (JTBD: 10 substeps) | `server/runtime/research-strategy-rounds.ts:33-77`; `lib/research-strategies.mjs:14` | Letting 14 strategies be selectable with no cap — **no maximum exists today** (`grep` for `maxStrateg*`, `MAX_STRATEG*`, cap: no matches) |
| | Native-run overhead is real and only amortizes with width: width 1 = 63 s / 1 artifact; width 2 (3 tasks) = 147 s / 3 artifacts — "pure overhead at width 1" | `docs/native-workflows.md:14-19` | Justifying a per-card native run for a *single* strategy, and calling it free |
| | One Decision API call may burn 8 000 ms; state capped at 8 000 chars | `lib/decision-api.mjs:14-15,154` | A blocking click with no busy state, and any design that packs 14 strategy criteria into one prompt |
| **Social** (user mental model) | Creation copy teaches the current model verbatim: *"One strategy per round — run more rounds from the card to compound perspectives."* | `components/creation/create-track-dialog.tsx:66-67` | Leaving that sentence in place while shipping checkboxes — the copy is the last single-strategy artifact in the flow |
| | The record already reads plural (`A + B` pills) | `lib/detail-presentation.mjs:5-13` | Treating multi-strategy as a new mental model; it is the *documented* one, only unreachable at creation |
| | Repo product principle: an automated choice that the user cannot see or undo reads as the tool guessing | `AGENTS.md` "State honesty"; `docs/decision-routing.md:15-16` (`preset-tier` is shadow-only for this reason) | "Click → it selects" without naming what it picked or why |
| **Technological** (machinery) | One worker per card; a second respawn is **refused**, not queued; the round is recorded only once the new worker is live | `server/workers-respawn-guard.ts:31-37`; `server/runtime/research-strategy-rounds.ts:53-57` | Two live research workers on one card; pre-recording planned rounds before their worker exists |
| | The index is single-writer by design; append mode may not rewrite existing items | `server/runtime/track-prompts.ts:99-103` | Parallel rounds writing one index without a merge owner |
| | Done is keyed on *recorded* rounds being valid | `server/runtime/research-track-sync.ts:235-254` | A plan of 3 with 1 recorded round — the card would complete early and invisibly |
| | Question kinds are `choice` / `score` / `noul`; a labels provider answers **one** Choice question per call, ≥2 labels | `lib/decision-api.mjs:163-190, 207-216` | "Select all that apply" as one question, and a 14-question payload on a classifier provider |
| **Legal/contractual** | The index + round-file shape is a written contract; `FEATURES.md` quotes "one round at a time … never parallel batches to merge" | `FEATURES.md:3068-3078`; `docs/research-architecture-implementation-plan.md:11-40` | Retiring the serialized decision silently — it is a documented commitment, so reversing it is a decision to be argued, not a detail |
| **Environmental** (resource envelope) | The research prelude deliberately takes **no arguments** so the provider prefix cache reaches the steps | `server/runtime/track-prompts.ts:108-118` | Growing per-card prompt text before the card-values block; it is the exact regression that file warns about |
| | Decision state is a hard 8 000 chars *including* the strategy criteria | `lib/decision-api.mjs:15,154` | Criteria for 14 strategies (~1–2 KB) plus the user's text — it fits, but only just, and only once |

---

## 3. Foresight — signals and what each one implies here

| Signal | Strength | Implication for this card |
|---|---|---|
| Harnesses ship *generated orchestration* as a product primitive: a script the model writes, phases, parallel phases, adversarial cross-check, resumable runs, one synthesized report (Claude Code "dynamic workflows", fetched 2026-12-06) | **Strong (external)** | "Several methods, one answer" stops being a differentiator at the harness layer. What remains defensible is *which* methods, *how they compose*, and *what the joint output must contain* — i.e. the catalog and the index contract, not the runner |
| The same primitive already exists in-house: `renderInlineWorkflowScript` + dependency batches, 16 recipes, none for research (`server/bb-workflow-bridge.ts:301-340`; `data/stelow-recipe-catalog.json`) | **Strong (in-repo)** | C3-as-generator is *feasible* — which is precisely why it must be argued on value, not on capability. Its own evidence says width-1 native runs are pure overhead |
| The Decision API's *default* provider is keyless and deterministic (`simplejev`), with model-backed providers opt-in per point (`docs/decision-routing.md:5-6`) | **Weak** | The product's own stated bet is "rules first, model second". A sequencing call is exactly the judgment that bet declines to spend a model on |
| `preset-tier` ships shadow-only: it records hint agreement and never overrides | **Weak, but load-bearing** | A shipped template for C2's calibration: record "what Stelow would have picked" next to what the user picked, before the button is trusted |
| Counter-signal: a create dialog gains 13 more targets, a possibly-8 s button, and a silent failure mode | **Strong** | The affordance must sit *first*, own its busy state with a named activity, and fail into a pickable list with a reason — never into an unchanged list |
| Counter-signal: multi-select without a plan makes Done truthful about the wrong thing | **Strong** | Not a forecast — a defect the request introduces unless readiness learns "planned rounds still to run" |

---

## 4. Delphi — where the practitioners in this repository already agree, and where they do not

The "panel" available to a plugin-internal analysis is its own written decisions plus the
users' observed request pattern. Stated as assertions with a falsifier each, so Shape can
attack the ones that matter rather than the ones that are easy.

| Claim | Asserted by | Confidence | Falsifier |
|---|---|---|---|
| Selection is not a layout change; only the actions appear | `lib/bulk-bar-placement.mjs` precedent (recon §0 of a sibling card) | High | — (not contested by this request) |
| Rounds append; there are never parallel batches to merge | `FEATURES.md:3068-3078`, `track-prompts.ts:99-103`, respawn guard | High | A merge step that is the index's only writer *and* validates like the worker does |
| A card's visible prose should be the compound result | The template says "cross-strategy synthesis" (`track-prompts.ts:140`) and the card renders it as prose (`research-index-sections.mjs:19-20`) | High — this is the panel's stated intent, contradicted by its own append rule | Any artifact proving users read round files instead of Summary; none found |
| A model-backed choice at creation is acceptable if it is visible and overridable | Policy doc's calibration rule (`decision-points.mjs:13-16`) + state-honesty principle | Medium | A shadow run showing low agreement with user picks |
| Strategy order is a property of the methods, not of the user's wording | Domain reading of the catalog: PESTLE and JTBD do not feed each other; discovery → opportunity-mapping plainly does | Medium — a domain judgment, reviewable as data | Two users ordering the same pair oppositely *and* correctly for their prompts |
| Parallelism is worth its index-ownership cost | Nobody in this repo asserts it; the only supporting evidence is external productization | Low | A measured wall-time floor users actually complain about |
| 14 selectable strategies with no cap is acceptable | Nobody asserts it; no cap exists (absent by omission, not decision) | Low | A card that ran 6 composite rounds |

The dissensus is narrow and useful: **H1 (compound prose) is the panel's own intent, blocked by
its own append rule; and the only claim with no in-repo support is parallelism.** Those two
facts point the same way — owner the synthesis, defer the fan-out.

---

## 5. Wardley — where "compose several methods over one request" is heading

```
                   Genesis        Custom-built         Product          Commodity
                   ───────        ─────────────        ───────          ─────────
user's work      │ pick one,   │ pick several,      │ catalog states │ host renders
                 │ run more    │ plan per card,     │ composition +  │ phases, parallel
                 │ rounds by   │ API picks / orders │ synthesis task │ cross-check,
                 │ hand        │ per click          │ ships as data  │ one report
                 └─────────────┴────────────────────┴────────────────┴──────────────
                   today ──────────────────────────────────────────────► 2026 harnesses
                          ↑ C1+C4   ↑ C2 (suggestion)   ↑ the moat        ↑ already here
                          cheap      medium, gated        domain only      not yours
```

Reading: everything on this axis is moving right, and the **left-to-right transit is not where a
plugin wins** — the runner is being commoditized by hosts (and, in this repo, by bb itself). The
element that stays *custom-built/product* for Stelow is the middle column: the composition table
of 14 product playbooks and the contract of the joint output. A per-card workflow generator
builds the commodity column a second time and leaves the moat unbuilt.

---

## 6. Three horizons

**Recent past — why it is single-select (the constraint was earned).**
The picker is one radio-card component shared by research creation and "Explore another
strategy" (`components/creation/strategy-picker.tsx:66-67`, `:76`; callers in
`components/creation/create-track-dialog.tsx` and
`components/detail/research-detail-dialogs.tsx`). Single-select is correct for the *second*
caller — a build-style stage has one method — and the research track inherited it. The
execution model then hardened around one strategy per worker: replacements spawn-before-retire
with a refusal on overlap (`server/workers-respawn-guard.ts:31-37`), a round is recorded only
after its worker is live (`server/runtime/research-strategy-rounds.ts:53-57`), and Done is keyed
on every *recorded* round validating (`server/runtime/research-track-sync.ts:235-254`). The
"one round at a time, never parallel batches" sentence in `FEATURES.md:3068-3078` is the
written form of that model. Multi-strategy was never forbidden by UX; it was costly at the
execution layer and unnecessary while rounds were hand-driven.

**Present → 1 year — the request is the pressure that model cannot absorb.**
Users already compound strategies by hand ("Explore another strategy" is a shipped loop, and
history pills already join `A + B`). What the manual loop cannot give them is a *plan* (which
methods, in what order, before spending anything) and a *compound* (a Summary that reads across
all rounds). The first is C1+C3, the second is C4's real content. Meanwhile the cheap door is
open: the record is plural, the append protocol is per-round, the artifacts group by round
(recon §2/§3.6). What is *not* cheap: honouring C2's spirit (a user-facing automated choice) and
C3's expensive reading (generated native workflows), whose gaps are named and real — no research
recipe, no per-task instruction field, a second write protocol, and one-run-per-card
(recon §6). The one-year shape that survives contact: **multi-select → ordered plan → serialized
append rounds → one synthesis round owns Summary → Decision API suggests among a pre-filtered
shortlist, in shadow until calibrated.**

**Next two cycles — the runner leaves the plugin.**
Hosts are absorbing generated orchestration. When a host can fan out phases and synthesize, a
plugin's value is: (i) the domain catalog, including which methods are dependent; (ii) the
output contract that makes a joint result reviewable (Summary + Outputs + Opportunities, with
artifact registration); (iii) the trust surface that says *who chose this method and why*.
Those three are portable across hosts; a bespoke per-card generator is not. The strategic
risk of building C3 now is therefore not cost — it is that it ages into a private copy of a
public capability while the catalog stays a flat list.

---

## 7. Assessing the four claims

| Claim | Strategic value | Risk if built naively | Verdict |
|---|---|---|---|
| **C1 multi-select** | High — it is the door to the compound, and it costs S because the record is already plural | A card that claims 3 strategies while only round 1 is planned ⇒ early Done (`research-track-sync.ts:235-254`) | **Ship**, with the plan in the same change |
| **C2 "let Stelow decide"** | High for a user who does not know the catalog; it is also the card's only trust-critical surface | Silent selection; 8 s dead spinner; a keyless deployment that guesses | **Ship as a suggestion**, deterministic pre-filter first, API second, visible and editable, shadow-calibrated |
| **C3 API decides the sequence** | Low as an *API* call; high as *knowledge* | `n−1` pairwise Choices at up to 8 s each = 16–24 s of click latency, and a "schedule" the API returns with a confidence, not a schedule; plus an uncalibrated point at creation | **Reframe**: dependency is catalog data, ordered deterministically; the API is consulted only for *which* strategies fit |
| **C4 output shape** | Highest — this is where the compound becomes visible or does not | Parallel strategies sharing one index = a lost update; a merge step that does not exist | **Ship A (append, serialized)**, plus an owner for `## Summary` |

### 7.1 The output-shape decision, argued on the criteria that decide it

| Criterion | **A. Append, serialized** | B. Parallel round files + one synthesis | C. Native workflow per card |
|---|---|---|---|
| Does the card show a compound? | Yes, **once Summary has an owner** (today: no) | Yes — the synthesis step is the compound | Yes — merge task is the compound |
| Writers to `research-index.md` | One (the worker), unchanged | Two (workers, then synthesis) — needs a new rule | One (merge task) — needs a new protocol |
| New artifact contract | **None** | Index stops being worker-owned | Index moves to the workflow runtime |
| Readiness correctness | Needs "planned rounds remain" (small, testable) | Needs the same + synthesis state | Needs the same + run-ledger coupling |
| Cost | One respawn per strategy; wall time = serial (honest, predictable) | Parallel wall time; needs a synthesis turn anyway | + native run overhead; the plugin's own doc says width-1 native is pure overhead, so it pays only from 2 strategies |
| Machinery gaps | none | synthesis skill (does not exist in `RESEARCH_STRATEGIES`) | **four**: no research recipe, no per-task prompt field, a second write protocol, one-run-per-card (recon §6) |
| Host dependency | none | none | coupled to `bb workflows run` and the inline-script renderer |
| Reverses a written decision? | No — it *strengthens* it by giving the append model a synthesis | Yes (`FEATURES.md:3068-3078`) | Yes, and moves the decision into a generated script |

A wins on every criterion that is a commitment, and it is the only option whose remaining defect
(the unowned Summary) is **the same defect regardless of shape** — B and C do not remove it,
they relocate it. So the shape question and the Summary question are one question, and the
answer is: keep one writer, keep serial order, and make the *last* planned step a synthesis
whose only permitted rewrite is `## Summary`.

The mechanism is small and already inside the existing vocabulary: rounds carry a `flavor`
(`"restart" | "append"`, `server/workers-types.ts:92`), and the append text is one line in
`researchFlavorLine` (`server/runtime/track-prompts.ts:96-107`). A third flavor — *synthesis:
re-read every `###` section, rewrite `## Summary` only, append nothing else* — is the whole
output contract. It keeps `bb stelow verify`, the round-file rule, the substep validation, and
the fan-out parser untouched, because `## Opportunities` is still append-only and
`parseResearchIndex` never looks at Summary (`lib/research-index.mjs:26-40`).

### 7.2 Where the sequencing knowledge belongs

Two options were weighed; the third is the recommendation.

1. **API decides order** — `n−1` pairwise Choice questions ("does B use A's output?"), or one
   Choice over an enumerated set of orders. Both run against the 8 000-char state cap with
   14 strategies' criteria, both cost up to 8 s each, and both produce an answer that must
   still be overridden when it is wrong. It also makes a *judgment about domain knowledge*
   depend on a key: keyless (`simplejev`) it is deterministic and cannot judge; keyed it is a
   guess until calibrated.
2. **Rules only** — catalog order, all serial. Cheap, but discards the one real fact the
   catalog knows: some methods genuinely feed others.
3. **Recommended — composition as catalog data.** Each strategy may declare what it needs
   (`needs: [...]`) or what it enriches, e.g. discovery → opportunity-mapping,
   market-analysis → pricing. Order = topological sort with ties broken by pick order;
   independence = parallel-safe *in principle*, serial *in practice* under A. Consequences:
   zero API latency for ordering; the knowledge is reviewable in a diff and testable in a node
   test (the repo's own standard: logic in `lib/`, pinned by a test); it survives the upstream
   merge because `mergeStrategyContracts` copies local fields and only overrides
   skill/contract/substeps (`lib/research-strategies.mjs:66-80`) — so the table can live here
   now and be proposed upstream later without blocking. And the Decision API keeps the *one*
   question only language understanding can answer: **which strategies fit this request.**

That split is the same policy the product already says out loud — *deterministic rules first,
then the configured Decision API* (`docs/decision-routing.md:3-6`).

### 7.3 The affordance (C2): copy, trust, and the pre-filter

- **Copy, short and plain:** **"Let Stelow choose"** as the affordance, with the result line
  naming what happened: *"Stelow picked 3 strategies — edit any of them."* The word "choose" is
  the user's own verb, and it is honest: the button chooses, the user still holds the list.
  Rejected alternatives: "Auto-select" (implies the user's pick is being replaced), "AI suggest"
  (names the mechanism, not the outcome), "Recommend strategies" (a recommendation is advisory —
  but the button *does* fill the field, so the label must describe the stronger act).
- **The button is a suggestion, structurally.** It writes into the same multi-select state the
  user can edit, and its output is attributed. No hidden mode flag, no "Stelow decided" badge that
  survives an edit — the repo's rule that a selection is a *decision*, not a mode
  (`lib/bulk-bar-placement.mjs` precedent) applies by analogy.
- **Deterministic pre-filter first.** Narrow 14 → 3–6 candidates from the prompt (keyword and
  contract heuristics already exist as `keywords` per strategy, `lib/research-strategies.mjs:10-24`),
  then ask the API only among those. This keeps the state payload far under 8 000 chars, keeps
  the labels-provider path viable (Choice-only points are labels-servable,
  `lib/decision-points.mjs:57-63`), and makes a keyless deployment *degrade honestly*: rules
  produce a shortlist, and the UI says "Stelow used its built-in rules (no Decision API key)".
- **Busy state must say what it is doing** — "Reading your request…" over the picker, never a
  bare spinner — and the failure exit is the picker with its lists, plus one line of reason.
  An 8 s timeout (`lib/decision-api.mjs:14`) is acceptable only because the user is being told
  what is happening; a silent 8 s is not.
- **Calibrate in shadow first.** A `research-strategy-fit` point whose `routeAt` starts high and
  whose disagreements are recorded (the `preset-tier` precedent, `docs/decision-routing.md:15-16`)
  turns the button into a measured feature instead of a claim. This also satisfies
  `lib/decision-points.mjs:13-16`: the first point at a creation moment is exactly the one that
  should ship shadowed.

### 7.4 One number the request does not name: the cap

No maximum exists (`grep` for cap/limit in `lib/research-strategies.mjs`, `lib/research-rounds.mjs`:
none). With JTBD at 10 substeps (`lib/research-strategies.mjs:14`), three composite strategies is
30 substep files plus three round files plus one index — for one card. **Recommend a hard cap of
3** (Lean appetite, review load, index readability), stated in the picker and in the dialog copy,
with "Stelow choose" never returning more than 3. Strategic reason rather than cost alone: a card
nobody can read is a card whose Summary nobody reads, which defeats the compound this card exists
to create.

---

## 8. Recommendation

**Product thesis.** Multi-strategy research is not "more research"; it is *one compound answer
from several methods*. Everything that serves the compound is cheap here (the record is plural,
round files are per-round, artifacts group by round). Everything that serves mere quantity is
expensive (parallel writers, generated workflows, uncalibrated scheduling). So build the compound:

1. **C1 + C4 →** multi-select (research-only; Explore keeps single) → an ordered **round plan**
   persisted with the card → rounds run one respawn at a time in plan order → **a final synthesis
   round whose only rewrite is `## Summary`**. Readiness must count planned-but-unrun rounds, or
   the card declares Done early (`server/runtime/research-track-sync.ts:235-254`). Update the
   creation copy that currently promises "One strategy per round" (`create-track-dialog.tsx:66-67`)
   and the quoted decision in `FEATURES.md:3068-3078` in the same commit.
2. **C2 →** a research-only "Let Stelow choose" affordance: deterministic shortlist, Decision API
   among it, result visible and editable, attributed, shadow-calibrated, honest when keyless.
3. **C3 →** composition as catalog data (`needs`/`enriches` → topological order with pick-order
   ties), not an API call and not a per-card workflow. Record the trigger that would change this:
   a raised cap or a measured wall-time complaint, at which point the native path becomes a
   *recipe* (reusing `renderInlineWorkflowScript`) rather than a per-card generator.
4. **Explicitly not built now:** a per-card native workflow, a research recipe, a merge/synthesis
   skill, parallel rounds. Each is defensible later and none is defensible at Lean appetite given
   four verified machinery gaps.

**What makes this reversible:** every piece above is additive — a plan field, a flavor, a catalog
column, a decision point. If the compound turns out not to matter, the plan runs to length 1 and
the card behaves exactly as today.

---

## 9. Risks, and what would change this recommendation

| Risk | Severity | Why | Mitigation named above |
|---|---|---|---|
| Card completes after round 1 | **High** | Done is keyed on recorded rounds; a plan is not recorded state | Readiness learns planned rounds; test pins it |
| Silent selection reads as the tool guessing | **High** | Contradicts the repo's state-honesty principle and the calibration policy | Suggestion into an editable list + attribution line |
| A wrong dependency table mis-orders research | Medium | Domain judgment encoded as data | It is *reviewable data with a test*, not a model answer — a wrong table is a diff, not an incident |
| 8 s click on a create dialog | Medium | Measured timeout, unmeasured provider | Pre-filter, busy copy, honest fallback |
| Index grows past readability at 3 composites | Medium | 30 substeps + 3 rounds + index | Cap 3; Summary owns the compound |
| Copy/feature prose drifts from behaviour | Medium | The repo enforces the same-commit rule | `FEATURES.md`, dialog copy, `docs/research-architecture-implementation-plan.md` |
| Scope creep into the native path | Medium | It is *feasible* and it is the request's own sketch | Written trigger for when it becomes justified |

Falsifiers that would overturn the thesis: usage showing users pick 2+ strategies and never read
Summary (then the compound is not the value — the round files are); a measured wall-time floor
users complain about at 2–3 strategies (then parallelism earns its writer cost); a shadow run of
the decision point agreeing with user picks at high confidence *and* the users overriding it
rarely (then C2 can become the default rather than a button).

---

## 10. What this analysis did not do

No provider call was made, so the configured Decision API's latency and answer quality are
unmeasured; the 8 s timeout and the one-Choice-per-call limit are read from code, not observed.
The app was not run, so nothing here is a measurement of the current picker under a real project.
No upstream catalog edit and no `state.md`, gate, or completion file was touched. External
evidence is limited to one fetched vendor document (the harness's dynamic-workflows page), used
only for the commodity-direction signal; no market size, competitor, or statistic is claimed.
Schema-level design of the round plan and the synthesis flavor belongs to `design`/`architecture`,
not to this stage — this artifact argues *which shape* and *why*, and leaves the field names open.
