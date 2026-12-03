---
stage: critique
pass: 4
plan_reviewed: plans/spec-product_v3.md (366 lines → 436 after this receipt)
source: runs/exec_gx5pen2c/critiques/critique-report.md
verdict_in: needs-revision (13 findings: 1 critical / 5 high / 4 medium / 3 low; 6 questions)
gap_verdict: gaps resolved
resolved_at: 2026-10-28
applied_to: plans/spec-product_v3.md revision 3.1
---

# Gap resolution — critique pass 4

The review was run on v3 (the rework written from the first nine card answers). It found 13
issues, six of them phrased as questions. Every one is a correction *inside* the shape v3 already
had — no new surface, no reopened decision. The resolutions below are applied in
`plans/spec-product_v3.md` revision 3.1, and the six that were put as questions carry the answer
that shipped.

## The six questions

**Q1 — is an absent `docs/settled/` `empty` or `unreadable`?**
**Resolved: `empty`.** The pathspec exits 0 with zero rows whether the directory is missing or
holds no file, and a repository that never used the convention is the normal first-run state, not
an error. No second probe is added: the distinction is invisible to a reader and costs a
subprocess on the first open of every install. `unreadable` keeps only the cases where the tree
genuinely could not be read. → AC-8, AC-9.

**Q2 — how do refusals carry the cases the ACs require?**
**Resolved: a defect-level table before the type.** Record-level (dangling `supersedes`, unknown
extra field) keeps the record — an evidence-only field cannot retire a decision. File-level
(missing required field, bad id, bad date, unknown status) drops the file. Corpus-level (same-id
disagreement) keeps one and names **both** paths. `Refusal.files` is an array so a corpus refusal
can carry two; the four states are made disjoint by written precedence. → Reader response, AC-4,
AC-5, AC-6.

**Q3 — where does the record template live, if nothing teaches the format?**
**Resolved: `FEATURES.md`, embedded verbatim.** `docs/README.md:5-7` says user documentation lives
upstream, so a `docs/settled/README.md` is not the home. The FEATURES entry carries the six-field
block as copy-paste plus one paragraph on when a record is worth writing. → AC-23, `panel` scope.

**Q4 — two decision counters on one card, or one rename?**
**Resolved: rename the existing line.** `components/detail/scope-xray.tsx:78` already prints
`Decisions: N` from the gitignored, edge-driven receipt store. This slice renames it to "Decision
receipts" in the same commit (one string, plus its `FEATURES.md:303` entry), and the new section's
subtitle says receipts are not counted there. Two counts answering different questions must not
read as one contradiction. → AC-24, `panel` scope, risk R8.

**Q5 — what happens to a record when the card's workspace is discarded?**
**Resolved: fall back to the recorded commit.** Discard runs `git worktree remove --force` and
`git branch -D` (`server/runtime/card-lifecycle.ts:284-303`), which would otherwise delete a record
committed on a card branch and leave the panel answering `unreadable` on exactly the cards this
feature is for. The reader falls back to the card's recorded `git_root` + `head_sha` and labels
itself accordingly. → AC-12, risk R7.

**Q6 — when two same-id records disagree on status, does a filename decide?**
**Resolved: status first, then date, then path.** `active` beats non-active, then newest `date`,
then `ls-tree` path order as the deterministic last resort. A filename can no longer retire a live
decision, and a fixture covers the case across the status boundary. → AC-5.

## The remaining findings

| finding | severity | resolution |
|---|---|---|
| CRIT-01 absent directory treated as failure | critical | Q1 — absent directory is `empty`; `unreadable` narrowed to five named causes |
| HIGH-01 refusal model cannot express the ACs | high | Q2 — defect-level table, `files[]`, written precedence |
| HIGH-02 nothing mints or teaches a record | high | Q3 — template embedded in `FEATURES.md` |
| HIGH-03 two decision counters with opposite rules | high | Q4 — X-ray line renamed to "Decision receipts" |
| HIGH-04 record dies with the workspace | high | Q5 — recorded-commit fallback, labelled |
| HIGH-05 same-id winner lets a filename override status | high | Q6 — status, then date, then path |
| MED-01 unbounded project-wide list | medium | Ordering `date` desc then `id`, cap 25 with an "N more" line — AC-20 |
| MED-02 `unreadable` has no door or copy table | medium | Five named causes with one copy line each; the door is closing and reopening the section, which re-reads uncached — Reader response, AC-9 |
| MED-03 fixture corpus cannot be the git boundary | medium | Repository path is an argument of the pure resolver; each corpus case builds its own temp repo (`tests/audit-trail-e2e.test.mjs:49-53`); `tests/fixtures/decisions/` is the parser's table only — AC-19 |
| MED-04 hint semantics unpinned | medium | Active count always, including `0`; refusal count appended in the refusal tone; `unreadable` shows no number — AC-15 |
| LOW-01 row provenance stops at the subtitle | low | `Row.head` added, so a row copied out of the panel still names its commit — AC-21 |
| LOW-02 silent truncation in title/date normalisation | low | A title over 140 characters or a non-calendar date is refused, never truncated or coerced — AC-22 |
| LOW-03 AC-18 names a blueprint file absent from this repo | low | Rewritten: the upstream blueprint proposal is a separate commit in the stelow checkout, named as such — AC-25 |

## What was not accepted

Nothing in the report was dismissed. Two recommendations were narrowed rather than taken
literally, and both are recorded above: no second git probe for directory absence (Q1), because a
reader cannot see the difference and it costs a subprocess on every first open; and the fixture
corpus is kept for the parser only rather than moved wholesale, because the reader is path-scoped
and could never read it (MED-03).

## Gate questions carried forward

None. The six questions are resolved here; the product gate reviews the spec as a whole, and the
three decisions already recorded in the spec's *Critical decisions for gate review* section stand
unchanged.
