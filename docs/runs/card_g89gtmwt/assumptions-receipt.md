---
stage: shape
version: 3
answered_at: 2026-10-28
source: card answers (qexp_9ckma1fs, qexp_h43v7j9v, qexp_yg7d055d, qexp_xu0iay5c, qexp_93jfmly2)
verdict: all five confirmed as written
---

# Assumptions receipt — shape v3

Re-entering shape invalidated the v2 receipt, so the five assumptions were put to the
card again for this stage entry. All five came back **"Holds as written"** — no
correction, no override. They are carried verbatim into `plans/spec-product_v3.md`
frontmatter under `assumptions_resolved` and are what the acceptance criteria rest on.

| # | Assumption | Answer | What it fixes in the spec |
|---|-----------|--------|---------------------------|
| 1 | **Core flow** — on demand from the card, closed until asked, fetched by its own call so the git read costs nothing until someone asks | Holds as written | AC-13 (no cache), AC-14 (own RPC, four registration points), AC-15 (starts closed) |
| 2 | **Target user** — one operator here; because the card merges into a shared repo, also people who were not present when the decision was made | Holds as written | The record carries `author` and `date`; no permissions, teams or per-project settings in this slice |
| 3 | **Business rules** — a committed file with a declared id, where its own status decides whether it is in force | Holds as written | AC-1/2/3 (status decides), AC-5 (same-id winner), AC-6 (field refusals); the edge is evidence, not the mechanism |
| 4 | **Risk domain** — absence proven by what the committed files say, never by what the screen shows | Holds as written | AC-11 (the read states its commit and omits uncommitted work); the absence assertion runs on the parsed corpus |
| 5 | **Tech hints** — one shared strict helper with a flag, leaving the existing forgiving helper untouched | Holds as written | AC-16; the five fail-soft consumers of `runGitIn` keep working |

## Carried forward from v2 and still true

The two corrections v2 introduced survive unchanged: the record is read by people who were
not in the room (Q2 of the first pass), and the strict read does not modify the fail-soft
one (VQ2). Neither was reopened here, and neither is contradicted by the substrate that
landed after v2.

## What changed since the v2 receipt, and why it is not a new assumption

The record's *source* moved from `docs/runs/<card>/` plus specs to `docs/settled/` (card
answer 8), and the corpus is now read as committed Markdown rather than as bundle
manifests. That is a corpus-location decision taken on the card, not an assumption about
the flow: assumption 3 ("a committed file with a declared id") is exactly what the new
location serves, and the reason it moved is measured — the two originally named sources
resolve to 0 parseable rows and 0 instances.
