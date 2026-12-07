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
revision: 2
supersedes: spec-product_1.md
approved: false
generated_by: "pi / opencode-go"
assumptions_resolved:
  - core_flow: "create a research card in the New research dialog, pick one or more strategies, start it; single-strategy flow unchanged"
  - target_user: "Stelow plugin users (single-operator boards)"
  - selection_cap: "hard cap of 3 strategies per card (auto-resolved default: review load, not file count)"
  - sequencing: "order is the pick order; no model call for ordering"
  - summary_owner: "the last planned strategy round rewrites ## Summary in the same pass; no extra worker, no new flavor"
  - keyword_prefilter: "reuses per-strategy keywords in lib/research-strategies.mjs"
  - plan_guard_location: "completion path only (researchSettled before completeCard); the shared readiness predicate is unchanged"
  - shadow_calibration: "the suggestion is recorded in the action log next to the finally submitted set"
critique_resolutions:
  - finding: synthesis-round-contract (critical)
    resolution: "dropped the extra worker round; the last planned strategy round writes its ### section AND rewrites ## Summary in the same turn. No new flavor, no history row for a non-strategy, no round numbering change."
  - finding: synthesis-diff-unbuildable (critical)
    resolution: "dropped the diff check (nothing persists a pre-synthesis index). The rule is pinned where it is deterministic: a node test on the prompt builder asserting the final planned round carries the cross-strategy Summary clause and the full strategy list."
  - finding: plan-guard-seam (high)
    resolution: "guard lives in researchSettled/completeCard only. isResearchReadyForReview, cli verify and cli done keep their meaning; a plan-pending card is never reported as 'index not reviewable'."
  - finding: picker-input-source (high)
    resolution: "the affordance reads the live draft through the composer handle (useComposer for the route draft, useComposers matched by draftKey 'stelow-research-create'), and is disabled with a stated reason while the draft is empty."
  - finding: suggestion-semantics (high)
    resolution: "replace (never merge) the current selection, truncate to the top 3 by rank, per-candidate threshold, and zero confident picks falls back to the ranked shortlist with the reason shown."
  - finding: competing-writers (high)
    resolution: "while a plan step is pending, 'Explore another strategy' is refused naming the remaining steps; reseed clears the plan (a clean restart by definition)."
  - finding: decision-point-default-mode (high)
    resolution: "the new point ships defaultMode 'api' because it is user-initiated, advisory and editable, never a gate or a stage transition; every failure falls back to rules and the result line names which path answered."
  - finding: chain-phantom-wait (medium)
    resolution: "bounded chaining: 3 attempts per step, then an inbox error naming the blocked step. A plan with no live worker and no error is impossible."
  - finding: question-shape-vs-providers (medium)
    resolution: "one decision call carrying 3-6 noul questions, one 8s budget, jev-schema only; labels-only providers fall straight to the deterministic shortlist."
  - finding: fanout-provenance (medium)
    resolution: "out of scope, documented: fanned-out build cards keep attributing the primary strategy."
  - finding: rpc-strict-change (medium)
    resolution: "dual-accept: exactly one of strategy|strategies per call; research_strategy keeps the first pick."
  - finding: cap-evidence (low)
    resolution: "cap justification corrected: worst case ~12 files, not 30; the cap is about review load."
  - finding: multiselect-states (low)
    resolution: "picker states named: 4th disabled with the cap as its reason, order chips carry an aria-label, research uses a checkbox group and Explore keeps its radio group."
  - finding: extra-worker-vs-last-round (low)
    resolution: "adopted: the last round does both, so no extra worker turn exists."
---

# Multi-strategy research cards (v2)

## 1. 🤔 Unanswered questions and unexplored issues

1. **Resuming after a failed step.** A step whose files never validate is already named in
   the inbox and the card parks. This revision keeps the plan and resumes from it when the
   human restarts the round — clearing it would silently shorten what the user asked for.
2. **How much signal the suggestion log gives.** One action-log line per suggestion and one
   per submitted set. Whether that is enough to promote the point from advisory to a
   default is left to real traffic (the `preset-tier` precedent).
3. **Plan display depth.** Minimum: one status line in the research detail body naming the
   running step and what remains, plus the existing rounds list. A per-step row list is the
   richer option and is not in this cycle.
4. **Whether the cap should ever be configurable.** Fixed 3 for now; a knob is YAGNI until
   someone asks and brings a measured complaint.

## 2. 🧭 Strategic shaping alternatives

**Direction A — ordered plan, chained, Summary written by the last round (chosen).**
Creation stores an ordered plan. Round 1 starts as today. When a recorded round's artifacts
are ready, the server starts the next planned step through the same append respawn that
"Explore another strategy" already uses. The **last planned strategy round** writes its
`###` section *and* rewrites `## Summary` in the same turn, because its worker is the one
that already owns the index for that turn. One writer, one worker, no new flavor, no extra
turn.

**Direction B — parallel rounds with one merge writer.** Each strategy runs on its own
worker (or child card) and a final pass merges. This is what "could be parallelized"
literally asks for. It costs: `research-index.md` stops being single-writer, readiness must
learn round states with no card worker behind them, the respawn guard and the
one-active-native-run-per-card rule must be relaxed for research. It buys wall time only;
the compound is still produced by the same final step.

**Direction C — a generated per-card BB workflow.** Render a native workflow per card, one
task per strategy in parallel phases, plus a merge task. The plugin can already render
recipe tasks into an inline script with dependency batches, but there is **no research
recipe**, task prompts carry no per-task parameters, the research write protocol (index
append, substep registration, `verify`) is not the workflow's, and a card may own only one
active native run.

**Hybrid synthesis (chosen):** A's execution, B's honesty about what parallelism would cost,
C deferred with a written trigger — plus the piece A alone omits: **the plan guard**, without
which a three-strategy card declares Done after round 1. A also survives the review's
sharpest counter-proposal (an extra synthesis worker): that worker would need a strategy id
the catalog does not have, a history row whose round file would never validate, a new prompt
flavor, and a pre-synthesis snapshot nothing persists. Writing the Summary in the last
strategy round removes all four costs.

## 3. 📝 Structured shape up proposal

### 🎯 Problem

Research creation is single-choice — one strategy per card — while the card's record is
plural (`research_strategies` is a one-element *history*; pills already join `A + B`), and
the index template has always specified `## Summary` as a "concise **cross-strategy**
synthesis". A multi-strategy card is therefore the documented model, made unreachable at
creation; and when rounds do accumulate through "Explore another strategy", the headline
prose stays round 1's forever, because the only later instruction that touches the index
says *append, never rewrite*.

A user who does not know the 14 playbooks also has no way in: the picker demands a choice
with no default and offers only a text search over titles.

### 💡 Solution

1. **Multi-select, research only.** `StrategyPicker` gains a multi mode: checkbox cards,
   numbered order chips (each with an accessible label, not a bare numeral), and a cap of
   three. The fourth option is disabled with the cap as its stated reason — not silently
   ignored, not a toast after the fact. Explore keeps its radio group untouched.
2. **An ordered round plan on the card.** `createResearchCard` accepts exactly one of
   `strategy` (string, legacy) or `strategies` (1..3, ordered); the card's
   `research_strategy` keeps the first pick so every existing reader still resolves a
   primary. The remaining steps are persisted in a new `research_plan` column and are the
   single source of truth for what still has to run.
3. **Bounded automatic chaining.** When a recorded round's artifacts are ready and the plan
   is non-empty, the server starts the next planned step through the existing append
   respawn — only when the card has no live worker, never overlapping. A refusal is retried
   on the next sweep, up to three attempts per step, after which an inbox error names the
   blocked step: a pending plan with nothing running and no error is unreachable.
4. **The last planned round owns `## Summary`.** Its prompt carries the full strategy list
   and instructs it to write its own `###` section *and* rewrite `## Summary` as the
   cross-strategy synthesis, touching no other section. Nothing else changes: no new
   flavor, no extra worker, no history row the round-file validator would reject. The rule
   is pinned deterministically — a node test on the prompt builder — because nothing in the
   repo persists a pre-synthesis index to diff against.
5. **The plan guard lives in the completion path only.** `researchSettled` chains before it
   ever considers completion, and the research completion path refuses while the plan is
   non-empty. The shared readiness predicate (`isResearchReadyForReview`), `bb stelow
   verify` and `bb stelow done` keep their current meaning: a worker's own verify still
   measures the index, so no plan-pending card is ever reported as "index not reviewable"
   and no worker is pushed into a verify-fail livelock.
6. **No competing writers.** While a step is pending, "Explore another strategy" is refused
   with the remaining steps named — the plan is the schedule. A reseed clears the plan,
   because a reseed is a clean restart of the card by definition. Both rules are stated in
   the same commit that introduces the plan.
7. **"Let Stelow choose" — a suggestion, never a decision.** One button in the create
   dialog, enabled only when there is text to read: it reads the live draft through the
   composer handle (`useComposer()` for the route draft; `useComposers()` matched by the
   dialog's `draftKey` when the dialog owns its own), and is disabled with that reason
   while the draft is empty. It then runs the deterministic keyword shortlist (3–6
   candidates, `lib/` + node test) and asks the configured Decision API **one call** with
   one binary question per candidate. The picks land in the same editable state, in
   rank order, truncated to the cap:
   - **replace**, never merge — an explicit click is an explicit replacement, and every
     pick stays editable afterwards;
   - **per-candidate threshold**: confident candidates are picked, unconfident ones are not;
   - **zero confident picks** → the ranked shortlist, with the reason on screen;
   - **any failure** (no route, timeout, labels-only provider, malformed answer) → the same
     fallback, and the result line names which path answered ("Stelow picked 3 — edit any
     of them" vs "Used its built-in rules: …").
   The suggestion is recorded in the action log next to the finally submitted set; it is
   never submitted on the user's behalf.
8. **The new decision point ships as `api`.** It is user-initiated, advisory, editable and
   sits at no stage transition, so the registry's "no point executes until calibrated" rule
   is honoured by recording the suggestion against the real pick instead of by defaulting to
   rules. Installs with no route, or a labels-only provider, fall back to the shortlist and
   say so. The point's id, question kinds (noul) and `routeAt` are registered in
   `lib/decision-points.mjs` and documented in `docs/decision-routing.md`.
9. **Prose and contract move together.** `FEATURES.md`'s quoted "one strategy per round …
   never parallel batches to merge" entry is rewritten to the new sentence (append,
   serialized, Summary owned by the last round), the dialog copy stops teaching "One
   strategy per round", and the picker's cap and order are documented.

### ⚠️ Dangers and uncertainties

- **Early Done (highest).** Trigger: a three-strategy card whose round 1 validates while the
  plan still holds two steps, with readiness answering only from recorded rounds.
  Mitigation: the guard sits in the completion path and ships with a node test that fails
  without it.
- **Chaining race.** Trigger: readiness flips while the previous worker is still live, so the
  respawn is refused. Mitigation: chain only when no worker is live; bounded retries; then
  an inbox error naming the step.
- **A stale Summary.** Trigger: the last round's worker appends its section and ignores the
  synthesis clause. Mitigation: the clause is in the final round's prompt and pinned by a
  test; the card renders Summary as prose, so a stale one is visible at review, and the
  review command reports it.
- **A blocking button.** Trigger: a provider using the full 8 s budget. Mitigation: a
  prefiltered payload (3–6 questions, one call), a busy state naming the activity, and a
  fallback that reports which path answered.
- **Suggestion seen as a decision.** Trigger: a click that fills three checkboxes with no
  attribution. Mitigation: attributed result line, editable state, suggestion recorded
  separately from the submitted set.
- **Prompt-cache regression.** Trigger: per-card text growing ahead of the shared block.
  Mitigation: the strategy list and plan live in the card-values block, after everything two
  cards share.
- **"Explore another strategy" dead-ends.** Trigger: a user who wants a fourth strategy
  during a pending plan. Mitigation: the refusal names the remaining steps and the card's
  status line shows them; the action returns to normal when the plan drains.

### 🚫 Out of scope

- A generated per-card native BB workflow, a research recipe, or parallel phases. Revisit
  trigger: a raised cap, or measured wall-time complaints at 2–3 strategies — and then as a
  *recipe* reusing the existing renderer, not a per-card generator.
- Parallel rounds, a second live worker per card, or child cards per strategy.
- Model-decided sequencing (pairwise Choice calls) and passing one round's output as the
  next round's input as a main-chain handoff: the last round's Summary is the compound.
- A configurable cap; editing or cancelling a running plan; Explore multi-select; any second
  decision point; fan-out provenance changes (fanned-out build cards keep attributing the
  primary strategy).

### 📋 Scope Table (OUT/IN)

Everything in the IN scope column ships in this cycle. Everything in the OUT scope column
is deliberately deferred, with the trigger that would reopen it recorded above.

| OUT | IN |
|-----|-----|
| Generated BB workflow per card / research recipe | Multi-select picker (research only), cap 3, ordered chips, disabled 4th with reason |
| Parallel rounds; a second live worker per card | `strategies[]` on `createResearchCard` with `strategy` kept as a dual-accept legacy field |
| Child cards per strategy | `research_plan` column + bounded automatic chaining (3 attempts, then an inbox error) |
| Model-decided sequencing calls | Last planned round writes its section and owns `## Summary`; prompt-builder node test |
| Passing one round's output as the next round's input | Completion-path plan guard (researchSettled / completeCard); readiness predicate untouched |
| Configurable cap; editing/cancelling a running plan | Refusal of "Explore another strategy" while a step is pending; reseed clears the plan |
| Explore multi-select | "Let Stelow choose": draft-reading button, keyword shortlist, one Decision-API call, replace-and-attribute semantics |
| Plan UI beyond one status line | New advisory decision point registered + `docs/decision-routing.md` entry |
| Fan-out provenance | FEATURES.md prose, dialog copy, picker docs in the same commit |
| | Node tests: shortlist, plan chaining/guard, prompt-builder clause; one picker UI rule test |

## 4. Definition of Done (Product)

- [ ] A user creates a research card with up to three strategies and they run in order,
      without touching the card between rounds.
- [ ] The card never reports Done while a planned strategy has not run, and it never claims
      the index is unreadable when it is only waiting for its plan.
- [ ] On a multi-strategy card, `## Summary` is written by the last round and covers every
      strategy; the prompt that asks for it is covered by a test.
- [ ] "Let Stelow choose" fills the selection from the live draft, names what it picked and
      why, and stays editable; any failure still yields a usable selection with a stated
      reason.
- [ ] Explore creation, single-strategy research, follow-up rounds and fan-out behave
      exactly as before.

## 5. Acceptance Criteria

1. **Given** the New research dialog, **when** the picker is opened, **then** up to three
   strategies can be selected in order, and the fourth is disabled with the cap named.
2. **Given** a card created with three strategies, **when** round 1's artifacts are ready,
   **then** round 2 starts from the plan with no new user action, and the card body names
   the remaining steps.
3. **Given** a card whose plan still holds two steps, **when** the idle sweep evaluates the
   card, **then** it is not completed, and its own round-level verify output is unchanged
   from today.
4. **Given** a two-strategy card reaching its last planned strategy, **when** that round's
   prompt is built, **then** it names every strategy and requires the `## Summary` rewrite
   (asserted by a node test), and the round's own `###` section is appended as usual.
5. **Given** the Decision API configured and a prompt mentioning pricing and launch,
   **when** the user clicks "Let Stelow choose", **then** the matching strategies replace
   the selection in rank order (max 3) and a line states they came from Stelow and can be
   edited.
6. **Given** no route, a timeout, or a labels-only provider, **when** the same button is
   clicked, **then** the ranked shortlist is selected and the line names the fallback.
7. **Given** the draft is empty, **when** the dialog opens, **then** the button is disabled
   with that reason.
8. **Given** a plan step still pending, **when** the user opens "Explore another strategy",
   **then** the action is refused with the remaining steps named.
9. **Given** Explore creation, **when** the picker is used there, **then** it remains
   single-select.

## 6. Risks and rabbit holes

| Risk | Trigger to watch | Mitigation |
|---|---|---|
| Early Done | plan non-empty, readiness true | completion-path guard + node test |
| Chaining refusal loop | plan step pending, respawn refused | idle-only chaining, 3 attempts, then inbox error |
| Stale Summary | last round ignores the clause | prompt clause + prompt-builder test + review surface |
| Provider latency click | 8 s budget consumed | prefiltered single call, busy copy, named fallback |
| Prompt cache regression | per-card text before the shared block | plan and strategy list in the card-values block |
| Copy drift | FEATURES.md still says "one strategy per round" | same-commit prose change |
| Scope creep into native workflows | "while we're here" | OUT row + written revisit trigger |
