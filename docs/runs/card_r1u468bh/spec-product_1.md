---
name: multi-strategy-research-cards
product_type: software
quality: production
exploration_count: 2
exploration_hybrid: true
review_mode: Auto
appetite_fit: fits
interface: standard
created_at: 2026-12-06
approved: false
generated_by: "pi / opencode-go"
assumptions_resolved:
  - core_flow: "create a research card in the New research dialog, pick a strategy, start it (default flows unchanged)"
  - target_user: "Stelow plugin users (single-operator boards; no multi-tenant, no billing)"
  - selection_cap: "hard cap of 3 strategies per card (auto-resolved default: readability + the 10-substep JTBD playbook)"
  - sequencing: "order is the pick order; no model call for ordering (auto-resolved: n-1 pairwise calls at up to 8s each, and a confidence is not a schedule)"
  - synthesis_owner: "the last planned step owns ## Summary; every other step stays append-only"
  - keyword_prefilter: "reuses per-strategy keywords already in lib/research-strategies.mjs"
  - shadow_calibration: "the suggestion is recorded next to the user's final pick in the action log; it overrides nothing"
---

# Multi-strategy research cards

## 1. 🤔 Unanswered questions and unexplored issues

1. **How the plan is stored.** A new `research_plan` column (ordered remaining steps) vs.
   deriving a plan from `research_strategies` history plus a count. The spec commits to the
   column because history only ever contains *recorded* rounds, and readiness must answer
   "what still has to run" — a derived answer cannot distinguish "2 of 3 done" from
   "2 of 2 done".
2. **Whether chaining survives a failed round.** A round whose files never validate is
   already named in the inbox and the card parks. Open: does the plan resume when the
   human restarts the round, or is the plan cleared? This spec keeps the plan and resumes
   from it on restart, because clearing it would silently shorten what the user asked for.
3. **Where the "let Stelow choose" result is attributed.** This spec writes one action-log
   line per suggestion and one per final submit. Whether that is enough signal to promote
   the point from advisory to default is deliberately left to real traffic (the
   `preset-tier` precedent).
4. **Card display of the plan.** A single line in the research detail body ("Round 2 of 3 ·
   pricing → opportunity mapping") is the minimum; a per-row list with per-step state is
   the richer option. This spec takes the minimum line plus the existing rounds list.

## 2. 🧭 Strategic shaping alternatives

**Direction A — Serial plan, chained, synthesis last (chosen, with B's exit hatch).**
The card stores an ordered plan. Round 1 starts as today. When round 1's artifacts are
ready, the server starts round 2 from the plan via the existing append respawn, and so on;
the last planned step is a *synthesis* round that re-reads every `###` section and rewrites
only `## Summary`. One writer, one worker, one index — the documented "one round at a time,
never parallel batches to merge" rule survives and finally gets the synthesis the index
template has always promised.

**Direction B — Parallel rounds, one writer at the end.** Each strategy runs as its own
worker or child card, and a final synthesis pass merges them. This is what the user's
"could be parallelized" bullet literally asks for. It costs: the index must stop being
single-writer, readiness must learn round states that exist without a card worker, and the
respawn guard / one-run-per-card rule has to be relaxed for research. It buys wall time
only — the compound the user wants is still produced by the same synthesis step.

**Direction C — generated per-card BB workflow.** Render a native workflow per card, one
task per strategy in parallel phases, plus a merge task. The plugin can already render
recipe tasks into an inline script with dependency batches, but there is **no research
recipe**, task prompts carry no per-task parameters, the research write protocol (index
append, substep registration, `verify`) is not the workflow's, and one card may own only
one active native run.

**Hybrid synthesis (chosen):** A's execution, B's honesty about what parallelism would
cost, C explicitly deferred with a trigger — plus the piece neither A nor B names:
the **plan guard**. Multi-select without a plan-aware readiness rule ships a card that
declares Done after round 1, which is the one defect this feature would otherwise
introduce.

Why A wins on every commitment: zero new writers to `research-index.md`, no new worker
model, no new artifact protocol, and it strengthens rather than reverses a written
decision (`FEATURES.md`, "one round at a time"). C is feasible, which is exactly why it
must be argued on value: the runner is becoming a host commodity (generated orchestration
with a research example already documented by another harness), while the catalog of 14
Stelow playbooks and the shape of a joint output are not.

## 3. 📝 Structured shape up proposal

### 🎯 Problem

Research creation is single-choice — one strategy per card, forever — while the card's
record is plural (`research_strategies` is a one-element *history*, pills already join
`A + B`), and the index template has always specified `## Summary` as a "concise
**cross-strategy** synthesis". So a multi-strategy card is the documented model, made
unreachable at creation, and when several rounds do accumulate through "Explore another
strategy" the headline prose stays round 1's, forever: the only later instruction that
touches the index says *append, never rewrite*.

A user who does not know the 14 playbooks also has no way in: the picker demands a choice
with no default and offers only a text search over titles.

### 💡 Solution

1. **Multi-select, research only.** The strategy picker gains a multi mode (checkbox
   cards, numbered selection chips, cap 3). Explore keeps the radio — a single technique
   is what it means. The New research dialog's copy stops teaching "One strategy per round".
2. **An ordered round plan on the card.** Creation accepts `strategies: string[]`
   (1..3). Round 1 is the first pick, exactly as today. The rest is persisted as the card's
   plan and is the single source of truth for what still has to run.
3. **Automatic chaining.** When a recorded round's artifacts are ready, the server starts
   the next planned step through the same append respawn that "Explore another strategy"
   already uses. Pending plan ⇒ a worker is running, never a phantom wait.
4. **A synthesis round owns `## Summary`.** When the plan has 2+ strategies the last step
   is a synthesis pass: read every `###` section, rewrite `## Summary` only, append
   nothing. A verify check asserts the index diff touches no other section.
5. **Plan-aware readiness.** The card is not Done while the plan is non-empty; the detail
   body states "Round 2 of 3" and names what remains.
6. **"Let Stelow choose" — a suggestion, not a decision.** One button in the create
   dialog: a deterministic keyword shortlist (3-6 candidates, `lib/` + node test) is
   judged by the configured Decision API as one binary question per candidate; the picks
   land in the same editable multi-select, in the API's rank order, attributed ("Stelow
   picked 3 — edit any of them"). Busy copy names the activity. Every failure — no
   provider, timeout, low confidence, labels-only provider — falls back to the ranked
   shortlist and says so. The suggestion is recorded for shadow comparison; it is never
   submitted for the user.
7. **Contract and prose move in the same commit.** `FEATURES.md`'s quoted "one strategy
   per round / never parallel batches" entry is rewritten to the new sentence (append,
   serialized, synthesis-owned Summary), the dialog copy changes, and the new decision
   point is added to `docs/decision-routing.md`.

### ⚠️ Dangers and uncertainties

- **Early Done (highest).** Trigger: a 3-strategy card whose round 1 validates while the
  plan still holds 2 steps, and readiness only counts recorded rounds. Mitigation: the
  plan guard ships in the same change, pinned by a node test that fails without it.
- **Double-spend race.** Trigger: readiness flips while the previous worker is still live,
  so chaining asks for a respawn the guard refuses. Mitigation: chain only when the card
  has no live worker, and treat a refusal as "try again on the next sweep", never as a
  lost plan step.
- **Synthesis rewriting more than Summary.** Trigger: a worker "tidying" the Outputs
  table. Mitigation: the prompt states the single permitted edit, and verify compares
  section heads before/after and fails on any other change.
- **A blocking button.** Trigger: a provider that takes the full 8 s timeout, or none
  configured. Mitigation: named busy state, prefiltered payload (3-6 questions, not 14),
  and a fallback that reports which path answered.
- **Silent selection.** Trigger: "click → it selects" without naming the outcome.
  Mitigation: attributed result line, editable state, suggestion recorded separately from
  the submitted set.
- **Prompt-cache regression.** Trigger: per-card text growing in the research prelude.
  Mitigation: the plan lives in the card values block, after everything two cards share.
- **Readability at the cap.** Trigger: three composite strategies (JTBD alone is 10
  substeps) = ~30 substep files. Mitigation: cap 3, stated in the picker and dialog.

### 🚫 Out of scope

- A generated per-card native BB workflow, and a research recipe (revisit when the cap is
  raised or users complain about wall time measured at 2-3 strategies — then it becomes a
  *recipe* reusing the existing renderer, not a per-card generator).
- Parallel rounds, a second worker per card, or child cards per strategy.
- Model-decided ordering/sequencing calls, and passing one strategy's output as another's
  input as a main-chain handoff (the synthesis round reads all sections, which is the
  compound the user actually asked for).
- A configurable cap, editing a plan mid-run, cancel-remaining controls, Explore
  multi-select, and any new decision point beyond the one advisory pick.

### 📋 Scope Table (OUT/IN)

Everything in the IN scope column ships in this cycle. Everything in the OUT scope
column is deliberately deferred, with the trigger that would reopen it recorded above.

| OUT | IN |
|-----|-----|
| Generated BB workflow per card / research recipe | Multi-select picker (research only) with cap 3 and ordered selection |
| Parallel rounds; a second live worker per card | `strategies[]` on `createResearchCard`, ordered plan persisted on the card |
| Child cards per strategy | Automatic chaining of planned rounds via the existing append respawn |
| Model-decided sequencing (pairwise Choice calls) | Plan-aware readiness: no Done while planned steps remain |
| Passing one round's output as the next round's input | Synthesis round after the last planned strategy; owns `## Summary` only |
| Configurable cap; editing/cancelling a running plan | "Let Stelow choose": keyword shortlist → advisory decision point → editable, attributed, ranked picks |
| Explore multi-select | New advisory decision point + docs/decision-routing.md entry |
| Plan UI beyond one status line | FEATURES.md prose + dialog copy rewritten in the same commit |
| | Node tests for shortlist, plan chaining, readiness guard; one UI rule test |

## 4. Definition of Done (Product)

- [ ] A user creates a research card with up to three strategies and sees them run in order
      without touching the card between rounds.
- [ ] The card never reports Done while a planned strategy has not run.
- [ ] On a multi-strategy card, `## Summary` reflects every strategy, and no other index
      section is rewritten by the synthesis round.
- [ ] "Let Stelow choose" fills the selection, names what it picked, and remains fully
      editable; a failed or unavailable decision provider still yields a usable selection
      with a stated reason.
- [ ] Explore creation, single-strategy research, follow-up rounds and fan-out behave
      exactly as before.

## 5. Acceptance Criteria

1. **Given** the New research dialog, **when** the user opens the strategy picker,
   **then** up to three strategies can be selected, the selection shows its order, and a
   fourth is refused with the cap named.
2. **Given** a card created with three strategies, **when** round 1's artifacts are ready,
   **then** round 2 starts from the plan without a new user action, and the card body names
   the remaining steps.
3. **Given** a card whose plan still holds two steps, **when** the idle sweep evaluates
   readiness, **then** the card is not completed.
4. **Given** a two-strategy card finishing its last planned strategy, **when** the
   synthesis round completes, **then** `## Summary` covers both strategies and every other
   section is byte-identical to before it ran.
5. **Given** a configured Decision API and a prompt mentioning pricing and launch,
   **when** the user clicks "Let Stelow choose", **then** the matching strategies are
   selected in rank order, with a line stating they came from Stelow and can be edited.
6. **Given** no Decision API route or a timeout, **when** the user clicks the same button,
   **then** the deterministic shortlist is selected and the result line names the fallback.
7. **Given** Explore creation, **when** the picker is used there, **then** it remains
   single-select.

## 6. Risks and rabbit holes

| Risk | Trigger to watch | Mitigation |
|---|---|---|
| Early Done | plan non-empty, readiness true | plan guard + node test |
| Respawn refusal loop | chaining while a worker is live | chain only when idle; retry next sweep |
| Synthesis damages the index | any section head changed | verify diff check |
| Provider latency click | 8 s timeout path | prefilter, busy copy, fallback |
| Prompt cache regression | per-card text before shared block | plan in card-values block |
| Copy drift | FEATURES.md still says "one strategy per round" | same-commit prose change |
| Scope creep into native workflows | "while we're here" | OUT row + written revisit trigger |
