# Repository recon — `setup` stage

**Card intent:** `feature` — "Slice A — Active decisions view: deduplicated active-decision view sourced only from git-committed artifacts (`docs/runs/<card>/` + specs), never gitignored `.stelow/`."
**Stage:** `setup` (`repository-recon`, recipe `setup-recon`)
**Workspace:** `/home/deploy/repos/bb-plugin-stelow` (git, branch `master`, clean working tree at `8f514e1e`)
**Recon receipt:** `context/recon-receipt.json` — contract `stelow-recon-v2`, kind `feature-recon`, method `cymbal`, `missing: []` (cymbal, ripwire, sem, ast-grep all on PATH). No tool fallback was needed or used.

This is reconnaissance only. Nothing was built, no state was touched, and no
claim below is a design. Each is a located fact plus the reading it supports.
Two facts in §2 and §5 were **executed** against this checkout rather than
read, and are marked as such.

The card names three load-bearing words: *committed*, *deduplicated*, and
*superseded*. In this repository each of the three has a narrower meaning than
the card's phrasing implies, and two of the three have no machine-readable
form at all. That is what this recon establishes.

---

## 1. "Committed" is a boolean here, never a source

`server/runtime/cli/cli-bundle-writer.ts:220-233` is the only place in the
plugin that asks whether a bundle is committed, and it asks for a *boolean*:

```ts
const status = await deps.runGitIn(workspacePath, ["status", "--porcelain", "--", targetRel]).catch(() => null);
return status && status.ok ? status.stdout.trim().length === 0 : null;
```

Three consequences, all load-bearing for this card:

- The predicate is **working-tree cleanliness of the bundle dir**, so a
  committed-clean `docs/runs/` is the same read as an untracked-but-present
  one only by accident of `--porcelain` reporting untracked files too. It is
  never used as a filter on what may be read.
- The check is scoped to `targetRel` — **one card's bundle dir**. A view that
  aggregates across cards has no existing predicate to reuse.
- `null` is a real third answer (no manifest yet, or no git repo), and callers
  already have to carry it.

Git itself runs in-process via `execFile` (`server/runtime/git-evidence.ts:61-79`,
`timeout: 15_000`, exported at `:348` as `git.runGitIn`). There is **no**
`git show`, **no** `git ls-files`, **no** `git cat-file`, **no** git notes
anywhere in production code — the closest to history reading is
`git log --name-only --pretty=format:` at `server/runtime/git-evidence.ts:236-241`,
which returns *paths touched* for ask-staleness and never reads file content.

**What this supports:** "sourced only from git-committed artifacts" is
net-new infrastructure, not a read that exists and can be pointed at a new
directory. The SDK does have an unused capability that fits —
`host.read_file` accepts a `ref`
(`node_modules/@get-bb/plugin-sdk/bundled-types/bb-plugin-sdk.d.ts:18109`) —
but nothing in this plugin has ever used it, so it would be net-new **and**
untested. §10 names the decision as a shape-stage question rather than
resolving it here.

## 2. The committed corpus is empty — measured, not inferred

`docs/runs/` holds **11 card directories**. Counting the committed files that
are not `manifest.md`:

```console
$ find docs/runs -type f ! -name manifest.md | wc -l
1
```

That one file, `docs/runs/card_1fgz8lge/audit/interface-contrast-visual-representation.md`,
is not written by the renderer at all — its manifest row is hand-authored
(an em-dash in the SHA column, prose in the Source column).

So this ran over the real manifest corpus:

```console
$ for d in docs/runs/*/; do node -e 'parseBundleManifest(...)'; done
card_1fgz8lge -> parsed rows: 0
card_48uuhus1 -> parsed rows: 0
… (all 11)
```

**All eleven committed manifests parse to zero rows.** The parser requires 8
hex chars or `????????` in the SHA column (`lib/run-bundle.mjs:41`), and no
committed manifest has a machine-written row. The `Files` tables are empty
because `done` exports what the card *registered*, and most cards registered
nothing importable — `docs/runs/card_48uuhus1/manifest.md` lists all 17 of its
artifacts under `## Missing (registered but unreadable at export)` instead.

**What this supports:** the card's Done condition — *"the current decision set
is visible"* — **cannot be met from `docs/runs/` as committed today.** A view
built on the committed bundles alone renders empty for every card in this
repository. That is a fact about the corpus, not an objection to the feature:
either the corpus is backfilled/exported more often, or the view reads a
second committed source. Both are product decisions, and both belong to the
shape stage (§10.1).

## 3. A bundle row points back into the gitignored tree

The renderer's row shape (`lib/artifact-manifest.mjs:169-175`) is
`| File | Stage | \`sha8\` | Source |`, and the fourth column is the path the
card registered — which for a build card is a `.stelow/` path. The committed
`card_48uuhus1/manifest.md` shows exactly that:

```
- .stelow/2026-10-01/sw-card_48uuhus1/plans/spec-tech.md
- runs/exec_5tigif9w/recon/setup.md
```

`lib/bundle-source-path.mjs:39-48` exists precisely because that column is
ambiguous: the same artifact is recorded against two roots depending on where
`stelow advance` ran, and the resolver retries the project root and then the
state dir. The retry order is commented as *"the base a committed bundle has
to stay relative to"* — and the second candidate is a `.stelow/` path.

**What this supports:** following the `Source` column is exactly what this
card forbids. A compliant reader must resolve decisions from the **bundled
copy's content under `docs/runs/`**, and must treat the `Source` column as an
untrusted display string rather than a lookup key. The path guard to reuse is
`resolveArtifactPath` (`lib/artifact-manifest.mjs:10-23`, refuses absolute and
`..` paths) plus `safeResolve` (`lib/bundle-source-path.mjs:57-69`), which
duplicates those refusals on purpose.

## 4. The duplication mechanism, executed

`assignBundleNames` (`lib/run-bundle.mjs:14-31`) is the only thing standing
between a re-run stage and a silently overwritten bundle row, and its comment
names the intent: *"a repeated basename gets a stage prefix, then a numeric
suffix — never a silent overwrite."*

Run against three executions of the same stage from the same real card
(`.stelow/2026-10-01/sw-card_48uuhus1`, three `verification/report.md`):

```console
[ { name: "report.md",              sourcePath: "runs/exec_o0im19lq/verification/report.md" },
  { name: "verification-report.md",  sourcePath: "runs/exec_jv0t2nhu/verification/report.md" },
  { name: "verification-report.md-2",sourcePath: "runs/exec_6iwk4do8/verification/report.md" } ]
```

**Every re-execution of a stage lands in the committed bundle as a separate,
differently-named file, and nothing removes the earlier one.** `done` re-exports
on completion (`server/runtime/cli/cli-done.ts:101,178`;
`cli-done-build.ts:165`), and `export --check` drift detection
(`cli-bundle-writer.ts:186-218`) compares SHAs per *source path* — three
distinct source paths are three distinct rows, never stale. This is the
concrete duplication the card's "deduplicated" is aimed at, and it is a
*writer-side* property, not a reader-side artifact of rendering.

## 5. There is no machine-readable supersede — and the one rule that exists is broken at 10

The repository does record supersession, but only as an **agent-written
front-matter convention** inside `.stelow` artifacts:

```
supersedes: runs/exec_jv0t2nhu/verification/report.md
```

(present on 8 files under `.stelow/2026-10-01/sw-card_48uuhus1/runs/`).
Grepping the synced upstream skills and the vendored helper for it returns
**nothing** — `data/stelow:1272` uses the key for an unrelated purpose
(re-housing a superseded rework scope inside tracking JSON). So the convention
is not a contract, is not enforced, and would not survive into a bundle as
structured data: `parseBundleManifest` reads only the Files table
(`lib/run-bundle.mjs:38-44`) and has no column for it.

The **one** machine-readable version rule in the repo is in the spec reader,
`latestSpecTech` (`server/scopes.ts:143-159`):

```ts
const files = readdirSync(plans).filter(isSpecTechFile).sort();
const file = files.at(-1);   // latest wins by sort
```

with `isSpecTechFile` documented as *"latest wins by sort"*
(`lib/tracking-paths.mjs:51`). That ordering breaks at version 10, verified:

```console
['spec-tech_1.md','spec-tech_10.md','spec-tech_11.md','spec-tech_2.md','spec-tech_9.md']
// last: spec-tech_9.md  — the 10th revision is invisible, the 9th wins
```

And there are two naming dialects for the same concept — `spec-tech_{v}.md`
(`skills/stelow-workflow-tech-planning/SKILL.md:78`) and `spec-tech_v{N}.md`
(same file `:225`) — both of which match `isSpecTechFile`, and which sort into
a *stable but arbitrary* order against each other (`'1' < 'v'`).

**What this supports:** "a superseded decision is provably absent" is the
card's hardest clause and it has no substrate to stand on. Today a superseded
revision of a spec is (a) unparseable from a bundle, and (b) selected by a
string sort that returns the wrong answer past version 9. A dedup rule that
cannot *prove* absence needs to define what makes a decision the same decision
— and the two precedents in this repo for reducing two spellings to one are
`canonicalTaskId` (`lib/spec-scope-reader.mjs:216-233`) and the union-by-id-**and**-name
merge at `:184-208`.

## 6. Existing dedup is by path only — and the honest check already exists

Every dedup on the card surface keys on a **resolved absolute path**, never on
content or decision identity:

- `server/runtime/card-detail-artifacts.ts:50` — `const seen = new Set<string>()`, filled at `:72` with `full` (the resolved path), reused for the unregistered sweep at `:118`.
- `lib/artifact-manifest.mjs:66-74` — `unregisteredArtifactPaths` dedupes by path string with the same `seen` set.

That is correct for a file inventory and useless for a decision view: three
committed copies of the same decision at three paths dedupe to three rows.

The **precedent worth copying** is `plannedTaskGhosts`
(`lib/spec-scope-reader.mjs:235-262`), and its doc comment is the argument for
this card in one paragraph: *"Planned rows the worker never claimed: work
nobody did, wearing a task's name… The claimed set is read from TRACKING,
never from the merged list. Reading it from the merge compares each planned row
against a list that already contains it, so the answer was always 'none' — a
check that cannot fail is worse than no check, because it reports safety it
does not provide."*

That module also records the shipped defect this card's DoD is shaped around:
a spec whose tasks were declared under a `#` column and seeded by a worker
under a different id scheme rendered *"33 done beside 19 phantom pendings,
under a '12/12 scopes complete' heading"*. **A decisions panel that cannot
prove absence reproduces exactly that failure one level up.**

## 7. `decision-*` in this repository already means something else

This is a naming collision that will cost real time if it is not settled in
the spec.

| what exists | what "decision" means there |
|---|---|
| `lib/decision-points.mjs` (325 L), `lib/decision-api.mjs` (336 L), `docs/decision-routing.md`, `components/settings/decision-api*.tsx`, `server/decision-*.ts` | **model-backed routing** — six registry points (`triage-intent`, `artifact-criteria`, `auto-continue`, `inbox-severity`, `retry-transient`, `preset-tier`) that decide *whether to ask, retry, resume, or promote* |
| `lib/retry-decision.mjs` | retry classification |
| this card | **product decisions** — choices a human or a worker *made*, and their current standing |

`docs/decision-routing.md` states the boundary explicitly: *"no point sits at a
stage transition or artifact acceptance."* The decisions this card visualises
live exactly where that policy says the router is not. Any new module,
component, RPC, or FEATURES entry named `decision-*` will collide with an
established vocabulary, and `tests/vocabulary-one-owner.test.mjs` exists
precisely to police one-owner naming.

## 8. Where a section would live, and the three rules it must satisfy

The open build card composes its sections in
`components/detail/build-detail-content.tsx:67-111`, in order:
`InboxEventBanner` → `BuildReviewHero` → `BuildReviewTools` (when completed)
→ `CatchUpSection` → `BuildWorkspace` → `BuildProgressSection` →
`StageSection` → `BuildArtifacts` → `BuildReviewTools` → `CardConversation`.

The enforced rules for anything that draws a section
(`tests/card-surface-consistency.test.mjs:1-40`, doc comments quoted in the
tests themselves):

1. **ONE SHAPE** — every section surface must match `SECTION_SURFACE`
   (`components/disclosure.tsx:22`), asserted at
   `tests/card-surface-consistency.test.mjs:55-62`. What differs between
   sections is *tone*, never a new border.
2. **CLOSED UNLESS EARNED** — two exemptions only: something happening now,
   or something the reader is blocked on. A settled decisions list is neither,
   so it starts closed.
3. **A section is a `DisclosureSection`** (`components/disclosure.tsx:109`,
   `className` at `:130`), never a hand-rolled `<details>`.

Plus, from `tests/card-information-hierarchy.test.mjs:1-33` (doc comment): a
fact stated above a section must not be repeated by that section — *"a
disclosure's hint counts as 'when opened', because a hint is visible with the
section closed."* That constrains any count badge on a Decisions heading: the
number of active decisions would have to be owned *by* the section, and must
agree with whatever it renders when opened.

And `AGENTS.md` requires every user-facing feature to land with a
`FEATURES.md` entry in the same commit, plus the upstream blueprint entry
(`docs/host-plugin-blueprint.md` in the upstream checkout) — plus a
`card-information-hierarchy` test update if the new fact's home is registered
in `FACT_HOMES` (`tests/card-information-hierarchy.test.mjs:35+`).

## 9. A subprocess on the card path is a standing cost decision

`server/card-detail-rpc-contract.ts:21-34` records the rule as prose, from a
card that shipped:

> A SEPARATE call, and the reason is cost. Answering it needs a
> `bb thread list --json` (~0.6s) and a `git status` of the checkout, and a
> card's spawn environment is `project-default` … folding this into
> `cardDetail` would put a subprocess on the open-card path for a section that
> starts closed and that most readers never open. **Asked when the reader asks.**

A decisions view sourced from git is exactly that shape. Whether it is a
separate RPC (`sharedCheckoutExposure` is the precedent to copy), or a
`bb.sdk.files.read` of the working-tree copies with no git call at all
(§1 shows that is the cheaper option and the one with a weaker
"committed" guarantee), is a shape-stage call.

## 10. Files in the blast radius

| File | Why it is in scope |
|---|---|
| `server/runtime/cli/cli-bundle-writer.ts` (356 L) | sole writer of `docs/runs/<card>/` `:108`, `:268-334`; the only reader of its manifest `:236-244`; `bundleCommitted` `:220-233` |
| `lib/run-bundle.mjs` (86 L) | `assignBundleNames` `:14` (the duplication mechanism, §4), `parseBundleManifest` `:38` (which parses **zero** rows today, §2), `staleBundleEntries` `:55`, `unbundledSources` `:77` |
| `lib/artifact-manifest.mjs` (199 L) | `resolveArtifactPath` `:10-23` (the path guard), `unregisteredArtifactPaths` `:66`, `renderBundleManifest` `:169` (the row shape a new reader would parse) |
| `lib/bundle-source-path.mjs` | `resolveBundleSource` `:39-48`, `safeResolve` `:57-69` — the two-root resolution whose second candidate is `.stelow/` |
| `server/scopes.ts` | `latestSpecTech` `:143-159` — the only spec resolver, `.stelow`-only, lexicographic "latest wins" |
| `lib/tracking-paths.mjs` | `isSpecTechFile` `:52` — the version matcher that admits both naming dialects |
| `lib/spec-scope-reader.mjs` (262 L) | `mergePlannedTasks` `:184`, `canonicalTaskId` `:216`, `plannedTaskGhosts` `:235` — the dedup-and-prove precedent (§6) |
| `server/runtime/card-detail-artifacts.ts` | `seen` path-only dedup `:50,72`; the artifact entry shape a Decisions section would sit beside |
| `server/card-detail-rpc-contract.ts` | the separate-RPC cost rule `:21-34` (§9) |
| `components/detail/build-detail-content.tsx` | section composition order `:67-111` (§8) |
| `components/disclosure.tsx` | `SECTION_SURFACE` `:22`, `DisclosureSection` `:109` — the only legal section shape |
| `tests/card-surface-consistency.test.mjs`, `tests/card-information-hierarchy.test.mjs`, `tests/vocabulary-one-owner.test.mjs` | the three tests a new section/naming trips |
| `FEATURES.md` (§1892 documents the run bundle), `docs/decision-routing.md`, `docs/native-workflows.md` | the prose that must change in the same commit |

## 11. Open questions the shape stage must resolve (not answered here)

1. **The corpus is empty (§2).** Does the feature ship a backfill/one-shot
   export so committed bundles exist at all, or does it read a second committed
   source? Without one of these, "Done when the current decision set is
   visible" has nothing to show for every card in this repository.
2. **What is a decision?** Nothing in the committed corpus is *labelled* a
   decision. Candidates with existing machine-recognizable shapes:
   selected-interface / selected-architecture receipts (catalogued at
   `data/stelow-stage-catalog.json:784,863` and matched by glob in
   `lib/advance-contracts.mjs:8-12`), `approved: true` spec frontmatter, scope
   IN/OUT, gate approval receipts. Each has a different owner and a different
   lifetime. This is the scope decision, and it cannot be deferred.
3. **Identity for dedup (§4, §5).** Two bundle rows from two executions of
   one stage are the same decision; two *genuinely different* specs with the
   same title are not. Content hash, source path, or normalized decision title?
   `canonicalTaskId` (`lib/spec-scope-reader.mjs:216`) is the in-repo precedent
   for reducing two spellings to one, and the doc comment above
   `mergePlannedTasks` is the cautionary tale: *"Two schemes for one concept is
   the defect."*
4. **What proves absence?** Lexicographic sort (`server/scopes.ts:153`) returns
   the wrong latest revision past version 9, and the `supersedes:` convention
   is agent-written and unparsed. The DoD's second clause needs a rule that is
   **checked**, in the spirit of `plannedTaskGhosts` — a check that cannot fail
   is worse than none.
5. **Committed, or just present? (§1).** A git-ref read (`host.read_file`'s
   unused `ref`, or `git show`, which is zero-hit in production) versus reading
   the working-tree copies and accepting that `bundleCommitted` is only a
   report. The first is honest about the word in the card and costs a
   subprocess; the second is free and slightly lies.
6. **Naming (§7).** Product decisions need a vocabulary that does not collide
   with `decision-routing`. `tests/vocabulary-one-owner.test.mjs` will settle
   it mechanically once chosen.

---

**Evidence hygiene.** Every code fact above carries a file and line. §2, §4 and
§5 were produced by executing the real modules against this checkout, not by
reading them, and the commands are shown inline so the shape stage can re-run
them. §2's measurement — 11 bundles, 1 non-manifest file, 0 parsed rows — is
the finding most likely to change the shape, and it is the one most likely to
be wrong later: re-measure it before committing to a plan.