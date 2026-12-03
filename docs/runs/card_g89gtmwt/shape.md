---
name: slice-a-active-decisions-view
product_type: software
intent: feature
quality: production
appetite: Lean
supervisor: high
exploration_count: 3
exploration_hybrid: true
review_mode: Product Spec + Interface + Scopes
appetite_fit: fits
stage: shape
created_at: 2026-10-11
approved: false
assumptions_resolved:
  - core_flow: "confirmed — the card reports a missing capability (two separated needs bundled as one request), not a bug in an existing one. The two DoD clauses are one feature: a view whose value is its filter, not its rows."
  - target_user: "the single operator authoring and reviewing Stelow cards in this repository; audience of one, no team, no tenancy, no invites"
  - business_rules: "none — no payment, no multi-tenancy, no roles. The only rule is identity: one declared id is one decision, and 'current' means 'not superseded'."
  - risk_domain: "low-medium — nothing regulated and nothing personal. The real risk is a check that cannot fail, which this repo has already ruled on: 'a check that cannot fail is worse than no check' (plannedTaskGhosts, lib/spec-scope-reader.mjs:235-262)."
  - tech_hints: "TypeScript/React inside the existing plugin surface; one new lib/ module + node test, one separate RPC (sharedCheckoutExposure is the precedent), one DisclosureSection. No new dependency, no migration, no storage change."
---

# Shape — Slice A: Active decisions view

**Stage:** `shape` (recipe `shape-recon`, task `shape-evidence`)
**Inputs read:** `runs/exec_89wrnsyu/recon/setup.md` (repository recon) · `runs/exec_ni3y84vj/strategic/context.md` (synthesis) ·
`context/settled-decisions.md` (7 binding findings) · `strategic-insights.md`
**Workspace:** `/home/deploy/repos/bb-plugin-stelow` @ `master`, `8f514e1e`, clean tree.

This document is **evidence for shaping**, not the proposal. The coordinator retains the
product decisions; what follows is the bounded material needed to make them, plus the
measurement record that says which of them are still open and which are now closed.

---

## 0. Intent classification (done first, per the card)

**Intent is `feature`.** The card describes a capability that does not exist, not a
defect in one that does. Two independent reads confirm it: the recon found no
machine-readable decision concept anywhere in the committed tree, and the context
synthesis found the reader's only legal source (`docs/runs/`) parses to zero rows.
There is nothing to repair — there is something to build. The card also says so
(`intent: feature` in both the parent triage notes and this card's state), and this
run's config carries `product_type: software`, `review_mode: Product Spec + Interface
+ Scopes`, `quality: production`, `appetite: Lean`.

Because intent is `feature`, the shape stage takes the full path: no reduced ask, no
triage-default shortcuts.

---

## 1. Assumption Check (shape:15) — auto-resolved, defaults named

`review_mode: Product Spec + Interface + Scopes` would normally put the **top-5**
assumptions to the human. This task runs with `humanBoundary: none`, so the five are
resolved here with the applied default named in each — the frontmatter above is the
receipt, and each entry below states *what the default is* so a reviewer can invert it.

| # | Category | Assumption taken | Default applied | If wrong |
|---|---|---|---|---|
| 1 | 🎯 Core flow | The trigger is *opening a card and wanting to know what was decided*, not an advance-time gate. | Reader-initiated, closed-by-default section. Consistent with `server/card-detail-rpc-contract.ts:21-34` ("Asked when the reader asks") and with the UI rule that a section starts closed unless `live` or `blocking`. | If the real need is a gate at the decision point, the writer moves IN and the panel becomes a receipt dump. That is a different product; say so rather than half-build it. |
| 2 | 🧑 Target user | One operator, this repository, no team. | No permissions, no scoping, no per-project settings. | Multi-user would require an owner field on every record. Not budgeted. |
| 3 | 💰 Business rules | None financial. The one rule is identity: declared `id` is the dedup key. | Author-declared `id`, per settled decision 3. Content-hash and path-keying rejected. | Path-keying dedupes correctly and cheaply, and yields 3 rows for 3 copies — which is the bug the card names. |
| 4 | ⚠️ Risk domain | No compliance surface. The failure mode is epistemic: a view that reports safety it does not provide. | Absence is proven from the supersede edge (settled decision 4), never from the merged list. | Reading the filtered list to prove the filter worked reproduces `plannedTaskGhosts`' documented defect: the answer is always "none". |
| 5 | 🛠 Tech hints | Brownfield, plugin-native, one repo. | New `lib/` module + node test, one separate RPC, one `DisclosureSection`. No new dependency; `git ls-files` rides the existing `runGitIn` runner. | If a subprocess on the card path proves unacceptable, the read falls back to working-tree copies and loses the "committed" guarantee — recorded as a stated weakening, not silently. |

**Not resolved here, by design:** the definition of a decision, the corpus/scope
boundary, and the naming axis. Those are product calls (§5) and the coordinator owns
them.

---

## 2. Hill chart — the decisions still standing, cheapest first

The context stage (`context.md` §5) set the order. Each step below is one decision,
with the evidence that closes it cheapest and the default that holds if the coordinator
does not choose otherwise.

**H1 — Make the record committed before making it visible.**
The DoD's first clause ("the current decision set is visible") is unsatisfiable from
the committed corpus today. This is step one because no reader design recovers it, and
because it is the only step that makes H2–H5 worth building.
*Evidence:* §3.2. *Default if unchosen:* the record is not part of this cycle's
commitment, and the spec says so in the acceptance criteria rather than promising a
panel that renders empty for every card in this repo.

**H2 — What is a decision?**
Nothing in the committed corpus is *labelled* a decision. Candidates that already carry
a machine-recognizable status: `approved: true` spec frontmatter, a
selected-interface / selected-architecture receipt (`data/stelow-stage-catalog.json:784,863`,
glob-matched in `lib/advance-contracts.mjs:8-12`), gate approval receipts. Each has a
different owner and a different lifetime, so picking one late is how "two schemes for
one concept" happens — `mergePlannedTasks`' doc comment (`lib/spec-scope-reader.mjs:184`)
names that as the defect.
*Default if unchosen:* a decision is an artifact with an explicit declared `id` and an
explicit `status`, and the first population is a **fixture**, not a derived guess.

**H3 — Identity for dedup.**
*Closed by settled decision 3:* declared `id`. The in-repo precedent for reducing two
spellings of one thing is `canonicalTaskId` (`lib/spec-scope-reader.mjs:216-233`), which
maps `1.1` and `scope-1-t1` onto one key. This step is **resolved**; what remains is
enforcement, which is H4.

**H4 — What proves absence?**
Not an implicit latest-by-sort. `latestSpecTech` (`server/scopes.ts:143-159`) is
lexicographic and returns the wrong answer past version 9 — re-verified below — and
`isSpecTechFile` (`lib/tracking-paths.mjs:53`) does not even admit today's unversioned
`spec-tech.md`. The shape of the answer is settled (explicit supersede edge, MADR/beads
lineage); the mechanism (a frontmatter column in the manifest vs. a decision graph) is
still the coordinator's.
*Default if unchosen:* a `supersedes:` edge in the record's own frontmatter, read from
the record set and never from the rendered rows.

**H5 — Name it something that is not `decision-*`.**
`decision-*` already means model-backed routing in this repo (`lib/decision-points.mjs`,
`lib/decision-api.mjs`, `docs/decision-routing.md`), and that document states the
boundary at line 14: *"no point sits at a stage transition or artifact acceptance"* —
which is exactly where these decisions live. `superseded` also has an owner
(`lib/inbox-events.mjs:13`, `RESOLUTION_REASONS`). Settled decision 6 requires extending
`OWNERS` in `tests/vocabulary-one-owner.test.mjs` **first**, so naming stays reversible —
and the caveat matters: that test's regex is
`/^\s*(?:export\s+)?const\s+([A-Z_]*(?:LABELS|MAP))\s*(?::[^=]+)?=\s*\{/gm` (line 47),
so a `DECISION_STATUSES` **array** would pass silently. The axis must be extended
deliberately.
*Default if unchosen:* a name outside the `decision-*` family, with the status axis
registered in `OWNERS` before the first identifier is written.

**H6 — The reader itself.**
A closed `DisclosureSection` over the substrate, in the composition order at
`components/detail/build-detail-content.tsx:67-111`, using `SECTION_SURFACE`
(`components/disclosure.tsx:22`). Lowest information, lowest risk — which is why it is
last, and why settled decision 7 makes it cuttable: *"if the panel ships and is never
opened, delete it."*

---

## 3. Measurement record — re-executed, not inherited

The recon closed by flagging its own facts as perishable ("re-run the zero-rows
measurement before committing to a plan"). Every load-bearing claim below was executed
against this checkout at `8f514e1e`, on 2026-10-11.

### 3.1 All measurements reproduce

| claim | command | result |
|---|---|---|
| committed card dirs = 11 | `ls -d docs/runs/*/ \| wc -l` | **11** — reproduces |
| non-manifest committed files = 1 | `find docs/runs -type f ! -name manifest.md` | **1** (`card_1fgz8lge/audit/interface-contrast-visual-representation.md`) — reproduces |
| all manifests parse to 0 rows | `parseBundleManifest` over all 11 | **0 × 11** — reproduces |
| `.stelow/` is gitignored | `git check-ignore -v .stelow/` | `.gitignore:10:.stelow/` — reproduces |
| lexicographic sort breaks at 10 | sort `spec-tech_1..11.md`, take last | **`spec-tech_9.md`** — reproduces |
| `supersedes:` occurrences | `grep -rn` under `card_48uuhus1/runs/` | **9 files / 9 occurrences** — reproduces the context correction (recon said 8) |

No correction to the inherited record was needed. The chain recon → context → shape is
consistent at this commit.

### 3.2 Two measurements that make the DoD *unfalsifiable* today

**(a) The corpus parses to zero rows, and its only populated row is unreadable.**
`docs/runs/card_1fgz8lge/manifest.md` does have a table row:

```
| `audit/interface-contrast-visual-representation.md` | audit | — | written from the card's audit analysis |
```

The SHA cell is `—`. `parseBundleManifest`'s regex
(`lib/run-bundle.mjs:41`) requires a backticked `` `[0-9a-f]{8}` `` or `` `????????" ``,
so this row reads as absent. The renderer emits the correct form
(`lib/artifact-manifest.mjs:171`), which confirms the row is a hand-edit, not a
rendering. **The corpus is not merely empty — its single populated row is invisible to
the parser.** A view built on committed bundles alone renders nothing, for every card
in this repository.

**(b) The convention that would carry supersession is not parse-stable.**
`supersedes:` appears on 9 files under `card_48uuhus1/runs/`. It is agent-written, absent
from the synced skills and the vendored helper, absent from `parseBundleManifest`'s
column set, and — re-checked — **not even single-line-stable**:
`runs/exec_ckn7uyxl/audit/evidence.md` writes it as a multi-line YAML list:

```yaml
supersedes:
  - runs/exec_qfvr4khg/audit/evidence.md
  - runs/exec_o0im19lq/audit/evidence.md
```

A `grep` for `supersedes:` counts both forms; a `key: value` parser catches only the
first. Whatever reader this cycle builds, this file is the fixture that breaks it — and
breaking on it is the point.

### 3.3 Duplication is writer-side, and measured

`assignBundleNames` (`lib/run-bundle.mjs:14-31`) is the mechanism, and its comment names
the intent: *"a repeated basename gets a stage prefix, then a numeric suffix — never a
silent overwrite."* Re-run against three real executions of one stage, it yields:

```
report.md · verification-report.md · verification-report.md-2
```

Nothing removes the earlier two. `export --check` drift
(`server/runtime/cli/cli-bundle-writer.ts:186-218`) compares SHAs **per source path**, so
three distinct source paths are three rows, never stale. **"Deduplicated" is therefore a
requirement on the identity rule, not a rendering nicety** — a reader-side filter over
writer-side duplication is a filter on a symptom.

### 3.4 "Committed" has no reader in this plugin

`bundleCommitted` (`server/runtime/cli/cli-bundle-writer.ts:220-233`) asks git for a
boolean about **one card's bundle directory** and is never used as a filter on what may
be read; `null` is a real third answer (no manifest, or no repo) that callers already
carry. `git ls-files` returns **zero hits** across `server/`, `lib/` and `components/`
(re-verified) — so it is a two-word argv on an existing runner
(`runGitIn`, `server/runtime/git-evidence.ts:61-79`, `timeout: 15_000`, exported at
`:348`), not a new dependency. The nearest thing to a history read is
`git log --name-only --pretty=format:` at `:236-241`, which returns paths touched for
ask-staleness and never reads content. There is also `host.read_file`'s unused `ref`
parameter in the SDK — net-new *and* never exercised.

---

## 4. Rabbit holes (timeboxed, must not become scope)

- **R1 — Corpus population.** Can the 11 cards' bundles be exported into parseable rows
  in one bounded pass, or does every row point back into `.stelow/`?
  *Timebox:* one spike. If the answer is "pointers only", that is the finding, and it
  forces H1 to the fixture path.
- **R2 — Definition of decision.** Which single existing receipt shape is promoted, if
  any? *Timebox:* one spike over `data/stelow-stage-catalog.json` + `lib/advance-contracts.mjs`.
  Default if unresolved: the fixture path, with the promotion deferred.
- **R3 — Absence mechanism.** Frontmatter column in the manifest vs. a decision graph.
  *Timebox:* one spike. Default: frontmatter column, because it survives `export`
  round-trips and needs no new parser.
- **R4 — Naming.** Non-`decision-*` name + `OWNERS` axis extension, including the array
  gap the regex does not catch. *Timebox:* mechanical, same commit, no spike.
- **R5 — Subprocess cost.** Whether the read rides the card-detail path or its own RPC.
  *Default:* own RPC (`sharedCheckoutExposure`, `server/card-detail-rpc-contract.ts:35`,
  is the precedent, with the reason written down at `:21-34`).

---

## 5. What this evidence does **not** decide

Stated so they are not mistaken for settled by this artifact:

1. **The corpus/scope boundary (H1).** Backfill the bundles, read a second committed
   source, or ship the forward-only "true on day one" claim. Settled decision 5 makes
   the fallback acceptable; the choice of *which* is not made here.
2. **The definition of a decision (H2).** Cannot be deferred.
3. **The absence mechanism's concrete shape (H4).** Answer *kind* is settled; form is not.
4. **Committed vs. present.** Left to interface/architecture with the cost named, per
   `context.md` §5.6.
5. **The disconfirming argument is live.** `bb stelow export` + `grep` serves the same
   job at a fraction of the cost, and `AGENTS.md` prizes YAGNI. It has not been retired,
   and this artifact does not retire it.

---

## 6. appetite_fit — preliminary mechanical check

`appetite: Lean`. `grep -c '^### '` against the eventual spec is the mechanical check and
is reported, not enforced. On the evidence above the hill chart is **six decisions**
(H1–H6), of which one (H3) is already resolved and two (H5, and the identity half of H4)
are mechanical. Lean asks for a narrow, complete cycle; the shape here is narrow (one
substrate, one falsifier, one cuttable panel) and the risk is concentrated in H1 and H2,
not spread thin.

Per the bias-correction rules in the skill: **no cut is proposed on complexity grounds.**
The one cut that stands — the panel (settled decision 7) — is proposed because it is a
*phenotype* of the durable primitive and carries a named kill criterion, not because it
looks expensive. `appetite_fit` here means *fits, with H1 and H2 as the named risk
concentration*; the Plan Critique validates it with a fresh-context feasibility reviewer
and `cuts_needed`/`reshape` is its call, not this artifact's.

---

## 7. Evidence hygiene

- Every code fact carries `path:line`.
- Every measurement in §3 was **executed against this checkout** (`8f514e1e`,
  2026-10-11), not inherited from recon or context. No correction was required.
- **Perishability, restated:** §3.1's zero-rows result is the most perishable fact in this
  chain and the one most likely to be wrong later. Re-run it before committing to a plan.
- **External evidence** (Fowler ADR, MADR, log4brains issue #107, beads) is inherited from
  the context synthesis and is **not** re-cited as independently verified here.
- **Not surveyed:** community/practitioner sentiment on decisions-panel UX. No source in
  this document is a claim about that absence.
- **No fabrication.** Where the question is open (§5), this document says it is open.

---

```
stage          : shape
description    : Shape stage. Define run knobs, hill chart, rabbit holes.
status         : done
artifacts      : runs/exec_74q5kemf/recon/shape.md
inputs         : runs/exec_89wrnsyu/recon/setup.md, runs/exec_ni3y84vj/strategic/context.md,
                 context/settled-decisions.md, strategic-insights.md
next-candidate : critique
gate           : none
rework-on      : shape
```