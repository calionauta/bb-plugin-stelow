# Interfaces — Settled decisions section

Readable rendering of the validated interface records. The JSON is the source of truth
(`alternatives.json`, `alternatives-verification.json`, `contrast.json`); this file is a view, and
it adds one thing the JSON cannot: each option's scope coverage in plain words.

Shape: `spec-product_v3` revision 3.1 · Scope map: `card-g89gtmwt-scope-map-v1` (approved).

## The question

How does a reader see the project's settled decisions on a build card, and what does the closed
state tell them before they open it?

## What every option had to satisfy

Closed by default (a decision set is history, so nothing earns `startsOpen()`), `SECTION_SURFACE`
plus one named disclosure family, refusals above the list and counted in the hint, at most 25 rows
and an "N more" line, every row carrying id, title, author, date, file and its commit, a subtitle
that says which commit was read and that uncommitted records are not shown, type from
`lib/design-tokens.ts`, `min-h-11` and `cursor-pointer` on every control, and a single mount on
build cards.

## The four directions

| | Direction | One-line idea | The trade it makes |
|---|---|---|---|
| **A** | The ledger | One row per decision: title, then a mono line with id, author, date, commit. | Densest; the rationale is never on screen. |
| **B** | Standing-truth board | Records grouped by month, newest first, with an age phrase per group. | Answers freshness first; spends scope on grouping. |
| **C** | The one-line answer | The closed state is a sentence; rows are title and owner; provenance behind a link. | The calmest read; hides the commit. |
| **H** | Hybrid | A's rows, B's freshness in the subtitle, C's per-row source for id and path. | The longest meta line; must wrap. |

Wireframes for all four are in `alternatives.md`; the hybrid's is the one the gate should look at.

## What the review would break on

The verification pass failed on its first run, and that is recorded rather than smoothed over: the
work-pattern block was written as prose instead of a numbered section, all three proposals were
under the 800-word floor (693 / 733 / 684), and the hybrid had no sections and no state table. All
four were rewritten to the contract and re-verified. `alternatives-verification.json` carries both
passes.

## Scope coverage in plain words

The map approved three scopes: `record-grammar` (the parser), `corpus-reader` (the strict read) and
`panel` (this surface).

- **All four options serve `panel` and nothing else.** None of them changes the parser or the read;
  every one of them is a projection of the rows and refusals the reader already returns.
- **A and H add nothing outside `panel`.** Their derived strings — the age span in H — are computed
  from the `date` field the record already carries.
- **B puts friction on `panel`**, because month grouping, three formatters and group-header states
  are panel-side work the map did not budget.
- **C puts friction on `panel`** too, for per-row open state and four hint sentences.
- **No option needs a map change**, so nothing here emits a scope-map challenge.

## Recommendation, and what it costs

The hybrid. The commit stays visible on every row — the one guarantee the spec will not trade — and
the freshness question is answered by a single phrase in the subtitle instead of a grouping the
25-row cap would eventually break. Its cost is honest: the longest meta line of the three, which
must wrap at narrow widths rather than truncate, because truncating would drop the commit.

A is the fallback if the row-level `source` link proves noisy in review. C should be declined: it
hides the field the surface exists to show. B buys a question the subtitle already answers.

## What is still missing

No human first reaction was captured before these were generated — the method wants it first, and
the host started no native interface run. The gate question is therefore the first reaction, and it
arrives after synthesis; that is stated in `contrast.json` rather than papered over.

No corpus size has been measured (zero records are committed today), so "reads well at 25 rows" is
a judged claim. No mobile viewport has been tested against the hybrid's meta line.

## Next

The pick belongs to the interface gate, then to the selection stage, which binds it host-side with
`bb stelow decide --selected … --rejected … --scopes panel`. This file records no pick.
