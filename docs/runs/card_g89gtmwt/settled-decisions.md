# Settled decisions — context stage, carried into Shape Up as binding

Card `card_g89gtmwt` · answered on the card at `context` · **all seven findings selected**, so
every item below is binding input to Shape Up, not optional background.

Source analyses: [strategic-insights.md](strategic-insights.md),
[strategic/evolutionary-principles-analysis.md](strategic/evolutionary-principles-analysis.md),
[strategic/opportunity-mapping-analysis.md](strategic/opportunity-mapping-analysis.md).

## Settled

1. **Substrate + falsifier; writer explicitly out of scope.** Build the decision record
   primitive and its absence test. The writer at the decision point is **out of scope and
   stated, not implied** — its location is genuinely unknown, and pretending otherwise is the
   premature convergence the evolutionary lens exists to catch.
2. **Seed the population.** Commit a fixture corpus containing at least one **superseded**
   decision, so the absence claim is falsifiable from the first commit. Without this, both Done
   clauses pass vacuously on an empty corpus.
3. **Declared id is the dedup identity.** An author-declared `id` beats content-hash (merges
   only byte-identical text) and beats path-keying (3 copies = 3 rows,
   `card-detail-artifacts.ts:50`).
4. **Absence is proven on the corpus, not the UI.** Assert the superseded id appears in zero
   rows of the committed corpus, read from the supersede edge — never from the merged list the
   UI happened to render. This is `plannedTaskGhosts` (`lib/spec-scope-reader.mjs:235`) applied
   at component level: a check that cannot fail is worse than no check.
5. **The forward-only fallback is acceptable.** If no writer is found, ship "a decision
   recorded now is visible, a superseded one is provably absent" — a claim that is *true on day
   one* — rather than a backfilled view that looks populated and is wrong within a sprint.
   Declaring this acceptable in advance is what keeps option 5 free.
6. **Extend `OWNERS` before naming the vocabulary.** Add the decision/resolution status axis to
   `tests/vocabulary-one-owner.test.mjs` **first**, so naming stays reversible. Note the test
   only catches `*LABELS|*MAP` consts — a `DECISION_STATUSES` array would pass silently, so the
   axis must be extended deliberately, not assumed covered. Two live collisions: `decision-*`
   already means model routing (`lib/decision-points.mjs`), and `superseded` already has an
   owner (`lib/inbox-events.mjs:13`).
7. **The panel may be cut; the record is the durable artifact.** The record is the enabling
   primitive; the panel is one phenotype of it. Named kill criterion: **if the panel ships and
   is never opened, delete it.**

## Carried as constraints, not as decisions

- Do **not** inherit `latestSpecTech`'s lexicographic max (`server/scopes.ts:143`) — verified to
  return `spec-tech_9.md` for revisions 1–11, losing revision 10 to 9. **CORRECTION (2026-10-12,
  shape rework):** this file previously said `isSpecTechFile` (`lib/tracking-paths.mjs:53`)
  "returns `null` for the unversioned `spec-tech.md`". That is wrong — `isSpecTechFile` returns
  a **boolean**; only `latestSpecTech` returns `null`. A literal reading of the old text writes
  a `=== null` guard where a falsy guard is required. The ban on both symbols stands; the
  reason was misstated.
- Do **not** adopt `bd` or any external tracker. Not installed, and it would be gene flow
  backwards — importing a competing ecosystem for two alleles the repo already owns. Adopt its
  invariant only ("current = not superseded; the link is fragile"), which three independent
  lineages (Fowler ADR, MADR, beads) agree on.
- `git ls-files` is **not** a new dependency: runner, timeouts, buffer caps and fail-soft
  contract all ship at `server/runtime/git-evidence.ts:61`.
- AGENTS.md: `FEATURES.md` entry in the same commit; state-machine logic in `lib/` with a node
  test; a refusal must name a valid redirect; never hand-edit `skills/` or `data/stelow`.
- UI rules are test-enforced: `card-surface-consistency`, `card-design-tokens`,
  `card-information-hierarchy`. A section starts closed unless `live` or `blocking`.

## Revisit triggers (observable events, not dates)

1. ≥3 committed decision records with ≥1 supersede edge, and `parseBundleManifest` over
   `docs/runs/` still returns 0 rows → retire the bundle read path for good.
2. A second consumer appears (ADR export, blueprint sync, decision→commit join) → promote the
   record to a documented artifact class and add the blueprint edit AGENTS.md requires.
3. The manifest starts parsing → re-open "no new artifact class"; the record may be unnecessary.
4. `bd` is actually adopted by this team → identity becomes a fact, not a guess.
5. **Negative trigger — kill the substrate.** Four weeks with zero hand-written decision
   records: no writer exists at any decision point, the contract is unwritten, and an unwritten
   contract is a check that cannot fail. Take the forward-only option and let the record go.

## Disconfirming evidence, still unresolved

- A reader may be unnecessary: `stelow export` + `grep` serves the same job at a fraction of
  the cost, and AGENTS.md prizes YAGNI. This is a live argument, not a settled one.
- Four of the six evolutionary forces have **no referent** here; manufacturing a second option
  for an audience of one would be theater.

## Evidence hygiene

The corpus measurement is the most perishable fact this card rests on — re-run
`parseBundleManifest` over `docs/runs/` before committing to a plan.