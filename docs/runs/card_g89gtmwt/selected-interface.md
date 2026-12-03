---
stage: selection
decision: interface
selected: H
selected_title: Ledger rows, one age signal, source on the row
selected_by: human
rejected: [A, B, C]
scopes: [panel]
answered_at: 2026-11-23
source: card question "Which of these four should the Settled decisions section be?"
breadboard: interfaces/breadboard.json
---

# Selected interface — Hybrid (H)

The pick is the person's, not the worker's: the card answer on 2026-11-23 was **Hybrid
(recommended)**. This file is the receipt and the commentary; `interfaces/breadboard.json` is the
source of truth for the shape, and the diagram is a view of it.

## What was chosen

One closed *Settled decisions* disclosure on a build card:

- The summary carries the count, "settled over N weeks", and the commit the set was read at.
- Each row is two lines: **the title (the decision)**, then a mono line with author, date and
  commit. The commit is never behind a click — that was the spec's one non-negotiable.
- A per-row `source` reveals the declared id and the relative path. Section → row source → file is
  the nesting ceiling; it does not gain a fourth level.
- Refusals sit above the list, each naming file, field, value and door, and are counted in the
  hint. The digest hint is pinned by test.
- Cap at 25 rows with an "N more in docs/settled" line.

## What was rejected, and why

| | Direction | Why not |
|---|---|---|
| **A** | The ledger | Its rows are densest and the commit is already visible, but nothing answers "how fresh is this set" without reading every date. Kept as the documented fallback if the row `source` proves noisy. |
| **B** | The standing-truth board | Month grouping, three formatters and group-header states are panel-side work the scope map did not budget, to answer a question one subtitle phrase answers. |
| **C** | The one-line answer | It hides the commit behind a per-row link, which is the field this slice exists to show. Declined on the spec's own terms, not on taste. |

## Scope coverage

`panel` only. The parser (`record-grammar`) and the strict read (`corpus-reader`) are untouched by
the pick: every option was a projection of the rows and refusals the reader already returns. The
age span is derived from the `date` the record carries, so no new field and no scope-map challenge.

## One reconciliation, stated rather than smoothed over

The hybrid's wireframe flow notes the closed state as "(no fetch)". The spec's **AC-15** requires
the closed hint to show the active count (including `0`), the refusal count when there are
refusals, and no number at all when the read is unreadable. A closed summary cannot show counts it
never fetched.

Resolution: the section fetches once at mount for the hint, and **reopening re-reads with no
cache** (AC-14). The visual shape under review is unchanged — the gate approved the same summary,
the same rows, the same ceiling. The note in `alternatives.md` describing the closed state as
fetch-free was a wireframe shorthand and is superseded by AC-15; this receipt is the place that
says so. The breadboard models it: `U1` wires to the RPC, and the read state feeds the summary.

## What the map wires

- `P1` — the section, one place, because it never blocks the card behind it.
- `P2` — the backend: `readSettledDecisions` → `readCommittedRecordFiles` → `parseSettledRecords`,
  with `cardWorkspaceGitEvidence` supplying the workspace path and the card's recorded commit.
- Read state (`S2`) lives in `P1` where it is read, and feeds the summary, the refusal rows, the
  decision rows, the source detail, the remainder line, the subtitle and the state copy — so no
  display is fed by a second source.

`bb stelow check breadboard` on this map: 17 ids, 14 referenced, 0 dangling, 0 error, 0 gap.

## What remains unverified

- No viewport was tested against the four-field meta line; "wrap, never truncate" is a constraint
  the build must honour, not a measurement.
- Zero records are committed in this repo, so the populated state is judged from the fixture
  corpus, not observed.
- The first human reaction arrived after synthesis rather than before it, as `contrast.json` and
  `int-gate-approved.md` both record.

## Philosophy

The section answers one question — *what is still settled?* — and it answers it without asking
the reader to trust it. Every fact on a row came from a committed file at a named commit; the
commit is printed on the row rather than hidden behind a click, because a decision quoted into a
review without the commit that proved it is a rumour. The section never blocks the card behind it,
which is why it is a disclosure and not a dialog: a reader who does not care walks past it.

The honesty rules are part of the interaction, not decoration. A failed read shows no number at
all rather than a zero that reads as a clean corpus. An empty corpus says nothing is committed,
which is a different sentence from "the records were refused". A refusal names file, field, value
and the action that clears it, so a defect is never a dead end with a good error message.

## Work Pattern

1. The card renders; the section is closed and states the count it fetched for the hint.
2. The reader opens it; the section re-reads with no cache and shows refusals first, then rows.
3. The reader opens one row's source; the declared id and the path appear in place.
4. The reader closes it; nothing is remembered. Reopening is the only refresh.

### ASCII flow

```
  closed summary ── count · span · commit
        │ open
        ▼
  refusals (file · field · value · door)
  rows: title
        author · date · commit
        [ Source ⇢ id · path ]
  N more in docs/settled
```

## Trade-Off

The count is fetched at mount even while closed, because a closed section that cannot state a
number cannot warn anyone. That costs one read on a card nobody opened, and it buys the one number
that makes the section worth noticing.

The nesting is capped at three levels — section, row source, file — because a fourth would be a
drill-down nobody performs. The commit is repeated on every row rather than stated once, because a
row is what gets copied out.

## State Coverage

| State | Summary | Body |
|---|---|---|
| populated | `N settled over W weeks · showing M` | refusals, rows, remainder |
| refused | `0 settled · R refused` in the refusal tone | refusal rows and the fix |
| empty | `0 settled` | "no settled decision is committed" |
| unreadable | no number at all | the cause's sentence and the reopen door |
| branch view | both commits named | the same rows, labelled as a snapshot |
| recorded commit | "Recorded commit … checkout is gone" | the same rows, from the card's own commit |
