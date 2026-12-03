# Gate receipt — `critique-gap-resolution` (critique, card `card_g89gtmwt`)

Answered on the card. Critique: `runs/exec_9jk0ttlx/critiques/critique-report.md` —
verdict **incomplete**, 30 findings (10 critical / 12 important / 2 minor), 23 of 30
re-measured as cited, **0 falsified**.

## Decisions

1. **Rework the spec now.** Route `reject → shape`, fix all 10 criticals and the important
   gaps, then re-critique. The spec as written ships a panel that can satisfy both DoD
   clauses while proving nothing.
2. **VQ1 — the agent consumption path is IN.** Add an AC and a DoD line. The parent
   request asked for decisions that are valuable "tanto pra LLM/stelow quanto pra humanos",
   and with the writer out of scope, an IN scope day one would ship a substrate nothing
   writes and nothing reads.
3. **VQ2 — a new strict sibling reader**, exported alongside `runGitIn`. Decided on
   reliability: `runGitIn`'s deps (`server/runtime/git-evidence.ts:353-359`) feed card
   staleness, the verify judges, the diff RPC, working-tree evidence and discard
   eligibility — five surfaces that all depend on the fail-soft contract. Changing it to
   strict would make one feature's correctness requirement rewrite behaviour everywhere
   else. A sibling cannot.
4. **VQ3 — HEAD only** (`git ls-tree -r HEAD`). Decided on reliability: the corpus must mean
   literally "git-committed". The union would read staged-but-uncommitted records and
   overstate what "committed" claims — a lie told to exactly the auditing audience this
   spec names as first-class. Per-row provenance becomes load-bearing as a result.
5. **VQ4 — OUT, regex shape only.** Decided on slice discipline. Widen the const shape so
   array consts stop passing silently (0 hits today, zero cost). The 17 pre-existing
   unowned declarations — including `RESOLUTION_REASONS` declared three times at
   `lib/inbox-events.mjs:13`, `server/inbox-contract.ts:12`, `server/inbox.ts:56` — are a
   repo-wide cleanup and are recorded in the spec so they are not rediscovered, not
   absorbed here. A slice absorbs repo-wide cleanup by accident, never on purpose.

## Consequences the spec must now carry

- **VQ1 contradicts the Lean appetite claim.** `appetite_fit` currently reads "fits" on a
  Lean budget while the agent path is IN. That argument is now false and must be restated
  honestly rather than quietly retained.
- **VQ1 puts a second reader in scope.** The panel is one phenotype; the agent path is
  the second consumer, which is revisit trigger 2 from `context/settled-decisions.md`
  arriving early. The record is now promoted toward a first-class artifact class, which
  makes the blueprint edit AGENTS.md requires genuinely owed rather than deferred.
- **VQ3 + CRIT-08 combine.** Per-row provenance (committed file + read commit) is no
  longer a nice-to-have affordance; it is what makes "committed" auditable.
- **The four important feasibility mispricings** (OWNERS is three edits, `decision-*` is
  49 paths across seven families, AC-10's kill criterion has no instrument, and
  `FEATURES.md` + blueprint entries are missing) must be corrected, not deferred, since
  VQ1 and VQ3 make two of them load-bearing.