---
gaps:
  - type: incomplete
    area: corpus-reader read cap
    description: The 100-path listing cap narrowed the corpus silently above 100 committed files
    impact: high
    effort: moderate
    resolution: escalate
    owner: execution rework
  - type: quality
    area: panel wire contract
    description: The populated schema dropped oldestDate so the capped span fell back to the page
    impact: high
    effort: trivial
    resolution: escalate
    owner: execution rework
  - type: quality
    area: record-grammar scalar list
    description: A supersedes scalar and a repeated list key were silently reshaped into an empty list
    impact: medium
    effort: trivial
    resolution: fixed
    owner: execution rework
  - type: quality
    area: corpus-reader cause classification
    description: A killed rev-parse was reported as unborn-head and an oversized buffer as a timeout
    impact: medium
    effort: trivial
    resolution: fixed
    owner: execution rework
  - type: missing-tests
    area: surface factory
    description: No test drove the card to repository choice or the recorded-commit fallback label
    impact: medium
    effort: moderate
    resolution: escalate
    owner: execution rework
  - type: missing-tests
    area: panel subtitles
    description: The receipts clause was pinned only in the live subtitle, not in branch or recorded
    impact: medium
    effort: trivial
    resolution: fixed
    owner: execution rework
  - type: debt
    area: interface receipt
    description: Two frozen panel criteria describe a row shape the approved interface overrides without a receipt note
    impact: low
    effort: trivial
    resolution: documented
    owner: receipt owner
    expires: 2027-01-15
  - type: debt
    area: test quality
    description: Several assertions are weaker than their titles claim including a filtered-away retirement case
    impact: low
    effort: moderate
    resolution: documented
    owner: test scope owners
    expires: 2027-01-15
  - type: debt
    area: verification receipts
    description: Three hand-mutation rows cite pre-rework commit or index values
    impact: low
    effort: trivial
    resolution: documented
    owner: verification stage
    expires: 2026-12-15
  - type: incomplete
    area: upstream blueprint
    description: The portable blueprint proposal is drafted but not landed upstream pending owner confirmation
    impact: low
    effort: significant
    resolution: documented
    owner: repo owner
    expires: 2027-01-31
stage: audit
task: requirement-audit
skill: stelow-workflow-execution-critique
card: sw-card_g89gtmwt
head: 91095706
lessons_learned:
  - A four-state read is only honest while the set it describes is complete
  - The schema is a second source of truth and it strips fields it was not told about
  - A guard nobody inverted is a guard nobody has tested
---

# Execution Critique Report

This is the machine registry for the audit findings; the long form with measurements is
`runs/exec_1sw6xv1v/audit/evidence.md`, and the per-requirement grading is
`runs/exec_1sw6xv1v/audit/requirements.md`.

## What the audit found, and what happened to it

| Gap | Finding | Disposition |
|---|---|---|
| G1 | the 100-path listing cap narrowed the corpus silently | fixed in `91095706`: the listing is counted in full, the fold receives it, a truncated read says "at least N settled" and names the cap |
| G2 | the populated schema dropped `oldestDate`, so the capped span fell back to the page | fixed: the member declares `oldestDate`, `truncated`, `listedPaths`, with a round-trip test |
| G3 | a `supersedes` scalar and a repeated list key were silently reshaped | fixed: both refused, one fixture each |
| G4 | a killed `rev-parse` was reported as `unborn-head` | fixed: timeouts classified at the head probe too |
| G5 | the card-to-repository factory had no test | fixed: four cases drive it, including the recorded fallback label |
| G6 | AC-24's clause was pinned only in the live subtitle | fixed: branch and recorded assert it too |
| G7 | two frozen panel criteria describe a row shape H overrides | documented (expires 2027-01-15) |
| G8 | several assertions are weaker than their titles claim | documented (expires 2027-01-15) |
| G9 | three mutation receipts cite pre-rework values | documented (expires 2026-12-15) |
| G10 | the upstream blueprint proposal is not landed | documented: needs the owner's confirmation to publish to another repository (expires 2027-01-31) |

## Red proofs added with the fixes

M16 truncation total, M17 schema round-trip, M18 scalar `supersedes`, M19 fallback label,
M20 repeated list key — each applied and reverted, each naming the test that went red. Recorded
in `verification/hand-mutations.md`.

## Summary

The audit graded 27 acceptance criteria, 4 DoD clauses and 15 planned tasks against the shipped
diff. The product promise held and was red-proofed, but two defects were invisible to a green
suite: a listing cap that let the read describe a corpus it had never opened, and a wire schema
that stripped the field the corpus-wide span depends on, so a capped hint reported the page as the
set. Six findings were fixed in `91095706`, each with a mutation that turns a named test red; four
are documented debt with owners and expiries.

## Gap Registry

| Gap | Area | Impact | Resolution | Outcome |
|---|---|---|---|---|
| G1 | read cap | high | escalate → scope-1 | fixed: listing counted in full, truncation surfaced as a floor |
| G2 | wire contract | high | escalate → scope-2 | fixed: `oldestDate`/`truncated`/`listedPaths` declared, round-trip test |
| G3 | record grammar | medium | fixed | scalar `supersedes` and repeated list keys refused |
| G4 | cause classification | medium | fixed | a killed head probe is a timeout, not "no commit yet" |
| G5 | missing tests | medium | escalate → scope-3 | fixed: four factory cases, including the recorded fallback label |
| G6 | missing tests | medium | fixed | AC-24 clause pinned in branch and recorded subtitles |
| G7 | interface receipt | low | documented (2027-01-15) | two frozen criteria describe a row shape H overrides |
| G8 | test quality | low | documented (2027-01-15) | several assertions weaker than their titles |
| G9 | receipts | low | documented (2026-12-15) | mutation rows cite pre-rework indices |
| G10 | upstream | low | documented (2027-01-31) | blueprint proposal needs owner confirmation |

Red proofs M16-M20 were captured by re-applying each defect to the fixed tree; the three rework
scopes closed with those proofs in their records.

## Lessons Learned

1. A four-state read is only honest while the set it describes is complete: a cap applied before
   the fold turns every downstream count into a claim about a prefix.
2. A pure function returning a field is not the same as the field reaching the reader — the wire
   schema is a second source of truth and it strips what it was not told about.
3. The parser refuses what it cannot read, except a list handed to it as a scalar; the one silent
   reshape is the one that leaves two live decisions contradicting each other.
4. Fixing a copy finding without pinning the other states is half a fix.
5. A guard nobody inverted is a guard nobody tested: two green guards were empty until a mutation
   proved them.

## Decision

Ship. The slice's promise is delivered and guarded: the active set renders from committed records
only, a superseded record is provably absent on the parsed corpus, and nothing outside
`docs/settled/` can appear. The remaining items are documented debt with owners, a human decision
(landing the upstream blueprint proposal) and the corpus-side kill criteria that decide whether the
section survives its own emptiness.
