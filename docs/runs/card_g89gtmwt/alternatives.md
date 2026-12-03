# Interface alternatives — Settled decisions section

Three bounded directions for the one surface this slice ships: a closed section on a build card
that lists the project's settled decisions. Each is drawn against the same fixed constraints, and
each carries its own wireframe because the interface gate is a visual review — an option written
only as prose is an option nobody can look at.

Fixed constraints, identical for all three: closed by default (`startsOpen()` earns nothing here —
a decision set is history); `SECTION_SURFACE` and a named disclosure family, never a new border;
refusals render above the list, counted in the hint; at most 25 rows with an "N more" line; every
row carries id, title, author, date, file and its own commit; the subtitle states the commit read
and that uncommitted records are not shown; type from `lib/design-tokens.ts`; `min-h-11` and
`cursor-pointer` on every control; one mount, on build cards.

---

## Proposal A — The ledger

### 0. Work pattern

**Work Pattern:** Monitor
**Implication:** The reader is scanning a settled state to find the one decision that answers their
question, so the layout is a dense list with a fixed meta line per row — vertical rhythm does the
work, not decoration.
**Layout Choice:** One row per decision, two lines each: title in `text-sm` foreground, then a
mono meta line in `text-xs` muted. No grouping, no cards, because grouping is a sort the reader
did not ask for and a card around a single line is chrome pretending to be structure.

### 1. Philosophy and design guidelines

The ledger is the unglamorous answer and the one this repo already reaches for: `BuildArtifacts`
lists what a stage produced in exactly this shape, and the Scope X-ray lists nodes as
`id · title` in a `space-y-1.5` list. The philosophy is that a settled decision is a *fact with a
source*, and facts scan fastest when they line up in a column. The reader's feeling should be
boredom in the best sense — nothing to interpret, nothing to decode.

The interaction philosophy is "open, read, act elsewhere". The section is a readout, not an editor:
if the reader disagrees with a record, the door is the file, and the refusal row's copy says so. That
is a deliberate limit, not an omission. A record is a committed claim about the project, so the only
honest place to argue with it is the file that carries it, in a diff, under review — the same door
the refusal rows name. A panel that could edit a record would need an author, a commit identity, a
write path and a conflict story, and it would still be wrong to let a click outrank a merge.

The intended feeling is "this is a list of facts I can quote". Every row is quotable as it stands:
copy the two lines and you have the title, who settled it, when, and the commit it came from. That
is what makes the surface auditable by someone who was not in the room — they never need to open a
second screen to know whether the claim is current.

### 2. Breadboarding and interaction guidelines

Ingredients: the disclosure summary (title, hint, chevron), an optional refusal block, a row list,
and a trailing "N more" line when the cap is hit. Primary loop: open → scan titles → read a meta
line → copy the path from the refusal or open the file elsewhere. Navigation is one level deep; no
nested disclosure, because a nested disclosure inside a card inside a panel is three clicks to a
sentence.

States and feedback: closed (count only), loading (one muted line), empty ("no record is
committed"), refused-only (refusal rows and no list), populated (refusal rows above the list),
unreadable (copy line, no number), capped (rows then "12 more"). Density is high by design; the
copy is flat and unexclamatory.

### 3. Main interface sketch

```
▸ Settled decisions · 3 · read at 68849b42
```

opened:

```
┌─ Settled decisions ─────────────────────────── 3 · read at 68849b42 ─┐
│                                                                      │
│  ⚠ 1 file could not be read                                          │
│     docs/settled/panel.md · status: "current"                        │
│     → use active | superseded | withdrawn, then commit               │
│                                                                      │
│  The panel reads committed records only                              │
│  panel-reads-committed-records · deploy · 2026-10-28 · 68849b42      │
│                                                                      │
│  Records live under docs/settled                                     │
│  docs-settled-location · deploy · 2026-10-21 · 4f2a91c0              │
│                                                                      │
│  Superseded records leave the list                                   │
│  status-decides · deploy · 2026-10-14 · 91bc2e77                     │
│                                                                      │
│  12 more in docs/settled                                             │
└──────────────────────────────────────────────────────────────────────┘
```

### 4. Interaction flow

```
card renders ──▶ section closed, hint "3"
                     │
                     ├─ reader opens ──▶ fetch (uncached) ──▶ populated
                     │                                        ├ refusals above
                     │                                        └ rows
                     ├─ reader opens ──▶ fetch ──▶ empty      ("no record is committed")
                     ├─ reader opens ──▶ fetch ──▶ refused    (files present, none usable)
                     └─ reader opens ──▶ fetch ──▶ unreadable (copy line, no number)
                                              │
                                              └─ close, reopen ──▶ re-read
```

### 5. Trade-off analysis

Pros: cheapest to build and to keep built; matches two live precedents; scans 25 rows without a
scroll; every fact has one home (title above, provenance below) so nothing competes.
Cons: a reader who does not already know the ids must open files to learn *why* a decision was
made — the rationale is one click away and never on screen. On a corpus of two or three records
that is a real loss: the section can answer "what is settled" but not "why did we settle it that
way", and the second question is the one a new reader actually arrives with. The mitigation is not
a bigger row; it is that the title is written to carry the decision, which is a writing rule the
template in `FEATURES.md` can state explicitly. Effort: lowest of the three (one list,
one meta line). Usability risk: low, and the failure mode is "terse", not "confusing". Scalability:
good to 25, then the cap hides the rest behind a line rather than a scroll trap. Maintainability:
best — no grouping logic, no age formatting, no per-row disclosure state.

### 6. Design smell audit

- ✅ Mystery meat — every row is text; no icon stands in for a word.
- ✅ Decorative chrome — no card around a row, no divider that is not structural.
- ✅ Infinite nesting — one disclosure level, hard stop.
- ⚠️ Wall of text — mitigated by the two-line rhythm and the mono meta line.
- ✅ Hidden state — the hint counts refusals; nothing is silently dropped.
- ⚠️ Redundant counter — mitigated by renaming the X-ray line to "Decision receipts".

### 7. State coverage

| Component | Type | Idle | Hov | Act | Foc | Dis | Ld | Emp | Err | Ovr | Coverage | vs Baseline |
|-----------|------|:----:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:--------:|:-----------:|
| Disclosure summary | Int | ✅ | ✅ | ✅ | ✅ | ➖ | ✅ | ✅ | ✅ | ➖ | 7/7 | same |
| Refusal row | Disp | ✅ | ➖ | ➖ | ➖ | ➖ | ➖ | ✅ | ✅ | ✅ | 4/4 | same |
| Decision row | Disp | ✅ | ➖ | ➖ | ➖ | ➖ | ✅ | ✅ | ➖ | ✅ | 4/4 | same |
| "N more" line | Disp | ✅ | ➖ | ➖ | ➖ | ➖ | ➖ | ➖ | ➖ | ✅ | 2/2 | same |

---

## Proposal B — The standing-truth board

### 0. Work pattern

**Work Pattern:** Decide
**Implication:** The reader is not looking up a record, they are asking "what does this project
currently hold to, and how fresh is it" — so recency is promoted from a meta field to the primary
axis, and the list is grouped by when the project last changed its mind.
**Layout Choice:** Groups by month with a count per group, newest first, and an age phrase ("settled
3 weeks ago") in each group header rather than in every row. Grouping is a consequence of the
question: "what is standing now" is answered by the newest group first.

### 1. Philosophy and design guidelines

A ledger answers "what was decided"; a board answers "what stands". The difference is tense. The
person this section exists for opens a card after a week away and wants the current state in one
glance, then the detail only for the thing that surprises them. So the surface leads with recency —
how long the current set has been stable — and treats the individual record as the second question.

The interaction philosophy is "orient, then drill". The group header carries the age signal; each
row carries the decision and its owner. Nothing is clickable except the section itself and the
file paths, because a monitor surface that invites editing becomes an editor nobody asked for.

### 2. Breadboarding and interaction guidelines

Ingredients: disclosure summary, refusal block, month groups with headers ("October · 3 decided"),
rows inside, optional "N more". Primary loop: open → read the newest group header → scan rows →
locate a surprising title → open its file. Navigation stays one level: grouping is not nesting.

Feedback: the closed hint carries the standing count and the age of the newest record ("3 · newest
6d"). Empty collapses the whole group structure and says one sentence. Unreadable replaces the
board with a copy line and no number, so the absence of a count is itself the signal. Copy is
reportorial: a group header states a month and a count and nothing else, and the age phrase is
coarse on purpose ("this week", "3 weeks ago", "last year") because a precise day count invites the
reader to treat a rounded phrase as a measurement.

### 3. Main interface sketch

```
▸ Settled decisions · 3 standing · newest 6d
```

opened:

```
┌─ Settled decisions ────────────────────── 3 standing · newest 6d ─┐
│  commit 68849b42 · uncommitted records are not shown              │
│                                                                   │
│  ⚠ 1 file could not be read                                       │
│     docs/settled/panel.md · status: "current"                     │
│     → use active | superseded | withdrawn, then commit            │
│                                                                   │
│  OCTOBER · 2 decided                                              │
│    The panel reads committed records only                         │
│    deploy · 2026-10-28 · panel-reads-committed-records            │
│                                                                   │
│    Records live under docs/settled                                │
│    deploy · 2026-10-21 · docs-settled-location                    │
│                                                                   │
│  SEPTEMBER · 1 decided                                            │
│    Superseded records leave the list                              │
│    deploy · 2026-09-30 · status-decides                           │
│                                                                   │
│  nothing older is standing                                        │
└───────────────────────────────────────────────────────────────────┘
```

### 4. Interaction flow

```
card renders ──▶ closed: "3 standing · newest 6d"
                     │
                     ├─ open ──▶ fetch ──▶ populated ──▶ groups by month
                     │                        └ newest group first, age in header
                     ├─ open ──▶ fetch ──▶ empty      ("nothing is settled yet")
                     ├─ open ──▶ fetch ──▶ refused    (⚠ block only, no groups)
                     └─ open ──▶ fetch ──▶ unreadable (cause + door, no count)
```

### 5. Trade-off analysis

Pros: answers the actual question ("what stands, and since when") without the reader doing date
arithmetic; the age header gives the freshness signal the spec otherwise leaves to the subtitle;
groups stay readable as the corpus grows past 25 without a flat wall.
Cons: an age phrase is a second thing to keep true — it drifts if the panel is left open across
midnight, and "newest 6d" needs a defined rounding rule or it reads as precision it does not have.
Grouping also quietly becomes a taxonomy the corpus never agreed to: months are a calendar artefact,
not a decision cadence, so two decisions made three days apart can land in different groups while two
made three months apart share a header if the year is not shown. A future reader may reasonably read
a group as a batch of decisions taken together, which is a claim the data does not support.
Grouping adds a sort key and an empty-group edge (a month where every record was retired
disappears, which can look like data loss). Effort: medium — grouping, age formatting, group
headers, and their tests. Usability risk: low-medium; the risk is a reader assuming the groups are
filters. Scalability: better than A at 25+ rows. Maintainability: worse than A — three new
formatters and a grouping function to keep honest.

### 6. Design smell audit

- ⚠️ Invented precision — "6d" implies a measurement; mitigated by a coarse phrase ("this week").
- ✅ Mystery meat — text headers, no badges.
- ⚠️ Decorative chrome — group headers are structural, but every header is a rule by another name.
- ✅ Hidden state — a vanished month is explained by "nothing older is standing".
- ✅ Infinite nesting — groups are not disclosures.
- ⚠️ Redundant counter — the hint's "standing" count and the per-group counts can disagree if the
  cap truncates; mitigated by stating the cap in the hint.

### 7. State coverage

| Component | Type | Idle | Hov | Act | Foc | Dis | Ld | Emp | Err | Ovr | Coverage | vs Baseline |
|-----------|------|:----:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:--------:|:-----------:|
| Disclosure summary | Int | ✅ | ✅ | ✅ | ✅ | ➖ | ✅ | ✅ | ✅ | ✅ | 8/8 | +1 (overflow) |
| Group header | Disp | ✅ | ➖ | ➖ | ➖ | ➖ | ✅ | ✅ | ➖ | ✅ | 4/4 | same |
| Refusal row | Disp | ✅ | ➖ | ➖ | ➖ | ➖ | ➖ | ✅ | ✅ | ✅ | 4/4 | same |
| Decision row | Disp | ✅ | ➖ | ➖ | ➖ | ➖ | ✅ | ✅ | ➖ | ✅ | 4/4 | same |

---

## Proposal C — The one-line answer

### 0. Work pattern

**Work Pattern:** Monitor
**Implication:** Most opens end with "nothing has changed", so the closed state must be able to
answer the whole question without expanding — and the opened state must not undo that economy with
chrome.
**Layout Choice:** The closed summary carries the answer ("3 settled · nothing new this week"),
and the opened body drops to the barest possible rows: title, then author and date; the id, path
and commit live behind a per-row "source" link. Detail is opt-in per row, not per section.

### 1. Philosophy and design guidelines

Radical simplicity, applied to a readout that is usually empty or unchanged. The section exists to
answer one question and then get out of the way; a reader who opens it and finds three rows they
already knew should feel they spent nothing. So the closed state is a sentence, not a count, and
the opened state hides provenance until asked — the same progressive-disclosure principle the card
already applies to itself, one level down.

The interaction philosophy is "answer first, evidence on demand". Provenance is not decoration: it
is what a skeptical reader reaches for, and reaching for it should cost one click, not zero. The
cost of that position is that a reader who never expands sees a decision without its commit — and
the spec's whole argument is that an unsourced claim is not a record. That is not a small
disagreement with the spec; it is a direct one, and it is the reason this proposal is worth
drawing even though it is unlikely to win. An option that trades away the spec's central
guarantee, drawn honestly, is what makes the other two legible as choices rather than as defaults.

The intended feeling is "nothing here is trying to impress me". The closed sentence is the whole
product for a reader whose answer is "no change since last week", and that reader is the majority
case. Everything the panel adds on open is for the minority who came with a doubt.

### 2. Breadboarding and interaction guidelines

Ingredients: disclosure summary with a sentence hint, optional refusal block, rows with a
`SUMMARY_LINK` "source" per row, and a per-row expanded meta line. Primary loop: open → read title
and owner → if skeptical, open the row's source. Navigation is two levels, which the card already
permits (`SUMMARY_LINK` exists for exactly this).

Feedback: closed = a sentence that is true in all four states ("nothing recorded", "3 settled", "1
could not be read", "could not read the record set"). Opened = rows; expanding a row reveals id,
path and commit. Empty and unreadable never render as the same sentence.

### 3. Main interface sketch

```
▸ 3 settled · nothing new this week
```

opened:

```
┌─ Settled decisions ─────────────────────────────────────────────┐
│  ⚠ 1 file could not be read                                     │
│     docs/settled/panel.md · status: "current"                   │
│     → use active | superseded | withdrawn, then commit          │
│                                                                 │
│  The panel reads committed records only                         │
│  deploy · 2026-10-28 · ▸ source                                 │
│                                                                 │
│  Records live under docs/settled                                │
│  deploy · 2026-10-21 · ▸ source                                 │
│                                                                 │
│  Superseded records leave the list                              │
│  deploy · 2026-09-30 · ▸ source                                 │
└─────────────────────────────────────────────────────────────────┘

  ...one "source" opened:
│  deploy · 2026-10-28 · ▾ source                                 │
│    panel-reads-committed-records                                │
│    docs/settled/panel-reads-committed-records.md · 68849b42     │
```

### 4. Interaction flow

```
card renders ──▶ closed sentence (one of four truths)
                     │
                     ├─ open ──▶ rows (title · author · date)
                     │             └─ ▸ source ──▶ id · path · commit
                     ├─ open ──▶ empty      ("nothing recorded")
                     └─ open ──▶ unreadable ("could not read the record set")
```

### 5. Trade-off analysis

Pros: the cheapest read for the common case; the closed state is honest in all four states instead
of showing a bare number; per-row provenance keeps skepticism one click away.
Cons: provenance is hidden by default, which cuts against the spec's own emphasis that a record
without a commit is not auditable — a reader who screenshots the open panel loses the commits. It
also introduces the only nested disclosure in the card, and `SUMMARY_LINK` rows inside a section
inside a card are exactly where "infinite nesting" smells start. Effort: medium (per-row state,
plus copy for four sentences). Usability risk: medium — hidden provenance is a quiet loss, and the
loss is silent: nothing on screen tells a reader that a commit exists behind the link, so a reader
who does not know the convention will never look for it. Accessibility: the per-row link is a real
`SUMMARY_LINK` control with a `min-h-11` target, so it passes the floor, but a screen reader
announces three identical "source" controls per list and needs the row's title in the label to be
distinguishable (`aria-label="source for <title>"`) — a detail that only exists because of this
proposal's shape.
Scalability: fine to 25. Maintainability: worse than A (per-row open state, four hint sentences).

### 6. Design smell audit

- ❌ Hidden provenance — the commit is behind a click; mitigated by keeping it in the copied text.
- ⚠️ Infinite nesting — section → row disclosure → file; two levels, at the ceiling.
- ✅ Wall of text — the smallest body of the three.
- ✅ Redundant counter — the sentence replaces the count.
- ✅ Mystery meat — every control is a word.
- ⚠️ Invented precision — "nothing new this week" needs a defined week.

### 7. State coverage

| Component | Type | Idle | Hov | Act | Foc | Dis | Ld | Emp | Err | Ovr | Coverage | vs Baseline |
|-----------|------|:----:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:--------:|:-----------:|
| Disclosure summary | Int | ✅ | ✅ | ✅ | ✅ | ➖ | ✅ | ✅ | ✅ | ✅ | 8/8 | +1 (overflow) |
| Row source link | Int | ✅ | ✅ | ✅ | ✅ | ➖ | ➖ | ➖ | ✅ | ➖ | 6/6 | same |
| Refusal row | Disp | ✅ | ➖ | ➖ | ➖ | ➖ | ➖ | ✅ | ✅ | ✅ | 4/4 | same |
| Decision row | Disp | ✅ | ➖ | ➖ | ➖ | ➖ | ✅ | ✅ | ➖ | ✅ | 4/4 | same |

---

## Hybrid — ledger rows, one age signal, source on the row

Composes **Proposal A — The ledger**, **Proposal B — The standing-truth board** and **Proposal C —
The one-line answer**. A's two-line row skeleton is kept whole; B's recency question is compressed
into the one subtitle slot the card already owns instead of into month groups; C's per-row `source`
link is kept so the full id and path stay reachable without widening the meta line.

### 0. Work pattern

**Work Pattern:** Monitor
**Implication:** The surface is read in two passes — a scan of titles, then a verification of one
row's provenance — so the layout must keep both passes cheap at the same time, rather than
optimising the scan and charging the verification a click.
**Layout Choice:** One row shape for every record, two lines: the decision in `text-sm`, then a
single mono meta line carrying author, date, short commit and the row's own `source` link. The
section subtitle carries the count, the age span and the commit read, so no group headers are
needed.

### 1. Philosophy and design guidelines

The hybrid exists because A and C disagree about the one thing this slice is *for*. A puts the
commit on every row and accepts a denser meta line; C hides it behind a link and gets the calmest
possible list. The spec settles the argument in advance: a record whose commit is not visible is a
claim without a source, and the whole point of the surface is auditability by someone who was not
present. So the commit stays visible — and the id and path, which are long and rarely needed, are
what the link reveals. That is a split by *frequency*, not by *importance*, which is the only
honest reason to hide anything.

From B it takes the question, not the mechanism. "How fresh is this set" is answered by a single
derived phrase in the subtitle ("settled over 6 weeks"), computed from the oldest and newest
`date` in the returned rows. That is one string and one formatter, against B's grouping plus three
formatters plus group-header states, and it survives the cap: the phrase describes the corpus
returned, and the hint says when the cap truncated it.

The intended feeling is "I can quote any line of this". Every visible line is complete enough to
paste into a PR comment or a review thread.

### 2. Breadboarding and interaction guidelines

Ingredients: the disclosure summary (title, hint, chevron), a subtitle line (count, age span,
commit read, omission statement, optional branch-view label), an optional refusal block, rows, a
per-row `source` disclosure, and a trailing "N more" line. The primary loop is: open → scan titles
→ take one row's meta line at face value → only if the reader needs the file, open `source`.

Navigation is two levels and hard-stops there: this row's source is the deepest thing in the
section, and it exists because the capped list otherwise contains rows whose file the reader
cannot reach. Density is A's. Feedback follows the four states exactly, and the closed hint is
never blank except in `unreadable`, where the absence of a number is the signal.

Copy tone: declarative and short. Titles are the decision, not the topic ("Superseded records
leave the list", not "Status handling"). The refusal row names the file, the field, the offending
value and the fix, in that order, because that is the order a reader can act on.

### 3. Main interface sketch

```
▸ Settled decisions · 3 · settled over 6 weeks · read at 68849b42
```

opened:

```
┌─ Settled decisions ── 3 · settled over 6 weeks · read at 68849b42 ─┐
│  uncommitted records are not shown                                 │
│                                                                    │
│  ⚠ 1 file could not be read                                        │
│     docs/settled/panel.md · status: "current"                      │
│     → use active | superseded | withdrawn, then commit             │
│                                                                    │
│  The panel reads committed records only                            │
│  deploy · 2026-10-28 · 68849b42 · ▸ source                         │
│                                                                    │
│  Records live under docs/settled                                   │
│  deploy · 2026-10-21 · 4f2a91c0 · ▸ source                         │
│                                                                    │
│  Superseded records leave the list                                 │
│  deploy · 2026-09-30 · 91bc2e77 · ▸ source                         │
│                                                                    │
│  12 more in docs/settled                                           │
└────────────────────────────────────────────────────────────────────┘
```

### 4. Interaction flow

```
card renders ──▶ closed: "3 · settled over 6 weeks"   (no fetch)
                     │
                     ├─ open ──▶ fetch (uncached) ──▶ populated
                     │                    ├ refusals above the rows
                     │                    ├ rows carry author · date · commit
                     │                    └ row ▸ source ──▶ id · path
                     ├─ open ──▶ empty      "no record is committed"
                     ├─ open ──▶ refused    warning block only, "nothing readable"
                     └─ open ──▶ unreadable cause + door, no number
                                    │
                                    └─ close, reopen ──▶ re-read
```

### 5. Trade-off analysis

Pros: the commit is visible without a click, which is the spec's guarantee; one row shape, so no
grouping logic, no group-header states and no month taxonomy; the age span answers B's question in
a slot that already exists; the row `source` keeps id and path reachable under the cap; the whole
surface is A's proven shape plus one interaction.
Cons: the meta line is longer than A's (author, date, commit, source), so at narrow widths it must
wrap to a second line rather than truncate — a truncation would drop the commit, which is the one
field that cannot be sacrificed. The age span is a derived string with a rounding rule to define,
and it can read oddly on a one-record corpus ("settled over 0 weeks"). The row `source` is a
disclosure inside a disclosure, which is the nesting ceiling and must not gain another level.
Effort: A's skeleton plus one formatter and one per-row state — call it between A and C. Usability
risk: low; the risk is cramped meta lines on mobile, mitigated by wrapping. Scalability: 25 rows
plus "N more", unchanged. Maintainability: two derived strings and one interaction to keep honest.

### 6. Design smell audit

- ✅ Hidden provenance — the commit is on every row; only id and path are behind `source`.
- ✅ Decorative chrome — no card per row; the refusal block is the only tone shift.
- ⚠️ Infinite nesting — section → row source → file; at the ceiling, and no further.
- ✅ Wall of text — the two-line rhythm holds; the meta line is mono and muted.
- ✅ Mystery meat — text everywhere, the chevron is the only icon and it is the family's.
- ⚠️ Redundant counter — mitigated by renaming the X-ray line to "Decision receipts" and stating
  in the subtitle that receipts are not counted here.
- ⚠️ Invented precision — the age span is coarse on purpose ("over 6 weeks"), never a day count.

### 7. State coverage

| Component | Type | Idle | Hov | Act | Foc | Dis | Ld | Emp | Err | Ovr | Coverage | vs Baseline |
|-----------|------|:----:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:--------:|:-----------:|
| Disclosure summary | Int | ✅ | ✅ | ✅ | ✅ | ➖ | ✅ | ✅ | ✅ | ✅ | 8/8 | +1 (overflow) |
| Row source link | Int | ✅ | ✅ | ✅ | ✅ | ➖ | ➖ | ➖ | ✅ | ✅ | 6/6 | +1 (overflow) |
| Refusal row | Disp | ✅ | ➖ | ➖ | ➖ | ➖ | ➖ | ✅ | ✅ | ✅ | 4/4 | same |
| Decision row | Disp | ✅ | ➖ | ➖ | ➖ | ➖ | ✅ | ✅ | ➖ | ✅ | 4/4 | same |

### Recommendation

Adopt the hybrid. It keeps the spec's one non-negotiable (a visible commit per record), keeps the
repo's proven list shape, and answers the freshness question with one derived phrase instead of a
grouping the cap would eventually break. A is the fallback if the row `source` proves noisy in
review; C should be declined because it hides the field the slice exists to show.
