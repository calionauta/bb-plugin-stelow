---
stage: gate
gate: spec
answered_at: 2026-10-28
answer: "Approve the spec"
artifact: plans/spec-product_v3.md (revision 3.1, 27 acceptance criteria, 3 scopes)
source: card question "Do you approve this spec? It is the document the build is held to."
verdict: approved
---

# Product gate — spec approved

The product gate was put to the card with the spec and the pass-4 resolution receipt attached, and
came back **"Approve the spec"**. The panel was offered as a cut and was not taken, so the slice
ships all three scopes.

## What is now locked

- The record: a committed Markdown file under `docs/settled/` with `id`, `title`, `status`,
  `author`, `date` and optional `supersedes`; identity is the declared id, status alone decides
  what is in force.
- The read: `HEAD` only, scoped to `docs/settled/`, from the card's workspace repository with a
  fallback to the commit the card recorded when its workspace was discarded; the resolved commit
  travels with the response.
- The response: one disjoint state — `unreadable | empty | refused | populated` — with sibling
  details, and defect level decides whether a record survives.
- The surface: a closed *Settled decisions* section on the card with its own RPC, refusals as rows
  above the list, a pinned hint, and the existing `Decisions:` meta line renamed to "Decision
  receipts" so the two counters cannot be read as one.
- The corpus: forward-only. No writer change ships; a record exists when someone commits one, and
  the offline case is a stated empty state rather than a failure.

## What is explicitly not in it

The agent-facing transport, the receipts writer, a committed mirror of the gitignored store,
reading `docs/runs/` or specs as decision sources, editing records from the UI, backfill,
migration, permissions, per-project settings and cross-card aggregation.

## What this approval does not cover

The interface gate and the scope gate, both still ahead in this review mode. The spec also names
its own cut candidate (the panel) and its kill criteria; either can still be invoked at scoping
without reopening this approval.
