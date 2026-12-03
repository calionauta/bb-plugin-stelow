---
task: planning-stack
stage: planning
card: card_g89gtmwt
slice: A — settled decisions view
generated_at: 2026-12-01T00:00:00+00:00
stack_source: "existing:node"
primary: "node 22 + typescript 5.7 + react 19 (bb plugin)"
database: "better-sqlite3 (existing card store; not touched by this slice)"
deployment: "bb plugin bundle (npm run build:reload)"
dependencies_added: none
inputs:
  - plans/spec-product_v3.md (rev 3.1)
  - architecture/selected-architecture.md (H — layered ranks, per-file settling)
  - interfaces/selected-interface.md (H)
  - decision-receipts.json (dec_dpprl8fv, selection, approved 2026-11-23)
  - package.json, .node-version, tsconfig.json (measured at planning time)
---

# Stack research — Slice A, settled decisions view

## 1. Question this artifact answers

Tech Planning starts with `tech:5 — Discover Stack`: before scopes are written,
name the stack the work will run on and the one or two places where a new
technology choice could enter. The slice (a read-only card section listing
committed settled decisions) is small, but it crosses four technical seams —
Markdown frontmatter parsing, git object reading, an RPC wire type, and a
disclosure section — so each seam gets an explicit "reuse or introduce" verdict
here instead of being decided silently inside an implementation task.

The skill's rule for an existing project is explicit: when a manifest is found,
the stack is inferred and no stack questions are asked. This repository has a
`package.json` and a `.node-version`, so this document records detection and
then spends its effort on the seams, not on a generic "best stack 2026" survey.

## 2. Detection (deterministic, measured at planning time)

| signal | measured value |
|---|---|
| package manifest | `package.json`, version `0.104.2` |
| runtime | `.node-version` → `22`; host engines `bb >=0.43`, `bbPluginSdk >=0.4.6` |
| language | TypeScript `^5.7.0`, `strict: true`, target `ES2022`, module `ESNext`, `moduleResolution: bundler` |
| UI | React `^19.2.0` + `react-dom`, `jsx: react-jsx`; Tailwind v4 class vocabulary; shared primitives in `components/ui/` (`button.tsx`, `card.tsx`, `dialog.tsx`, …) |
| state/data | `better-sqlite3 ^12` (server-side card store); no `react-query`, `swr`, `zustand` in dependencies |
| validation | `zod ^4.6.7` |
| styling helpers | `class-variance-authority`, `clsx`, `tailwind-merge`, `sonner` |
| tests | `node:test` / `node --test`, with `--experimental-strip-types` and register hooks; DOM via `happy-dom` + Testing Library; `axe-core` for a11y |
| lint / shape | `oxlint ^1.82`; `quality:shape` gate |
| build | `bb plugin build && node scripts/postbuild.mjs`; `npm run build:reload` |
| YAML / Markdown parser dependency | **none** — no `yaml`, `js-yaml`, `gray-matter` in dependencies or devDependencies |

`stack_source: existing:node`. No web research is required for the base stack;
the alternatives below are evaluated against this repository's own primitives.

## 3. What the slice actually asks of the stack

Pulled from `spec-product_v3.md`, not invented:

1. Parse a committed Markdown file's frontmatter block into typed fields, with
   explicit normalisation (trim, one pair of matching quotes stripped, list
   items by leading `-`), and refuse rather than coerce (AC-6, AC-7, AC-22).
2. List `docs/settled/**` at a commit and read each blob — `git ls-tree -r` plus
   `git show <sha>:<path>`, sequentially, capped (AC-12, AC-19, AC-21).
3. Return one discriminated union over one RPC: `unreadable | empty | refused |
   populated`, with a `Row` carrying its own `head` (AC-10, AC-15, AC-16).
4. Render a closed-by-default section using the shared surface and a named
   disclosure family, with `min-h-11` targets and named type steps (AC-17,
   AC-26).
5. Re-read on reopen with no cache (AC-14), which rules out a client cache
   library as a shortcut.
6. Prove corpus behaviour against temporary repositories created per test
   (AC-19).

## 4. Seam-by-seam evaluation

### 4.1 Frontmatter parsing

| option | verdict | reason |
|---|---|---|
| Add `gray-matter` / `js-yaml` | **rejected** | Two rules in the spec are *not* YAML semantics: unknown extra fields must be tolerated silently, and a malformed date or an unknown `status` must be a file-level refusal with a named field, not a thrown parse error. A YAML parser would also make it possible for a quoted scalar to mean something different from the pinned normalisation, and would add a dependency to a repo that currently ships none of these. |
| Re-implement block extraction | **rejected** | `frontmatterBlock(text)` already exists at `lib/gap-registry.mjs:36-45` and returns the block between the first `---` and the next `---`/`...`. Re-implementing it is the duplicate the spec explicitly forbids. |
| Reuse `frontmatterBlock` + a small field reader | **chosen** | Matches the spec (line 163-164: "`frontmatterBlock` is reused from `lib/gap-registry.mjs:36-45`, not re-implemented"). Note for the implementer: `yamlScalar` in the same file is **not exported** (`lib/gap-registry.mjs:139`), so the settled-record normaliser is new code in `lib/settled-decisions.mjs`, not an import. That keeps the refusal semantics (field + value + door) in one place. |

Consequence: no dependency, one shared block extractor, and the parser's table
is unit-testable without a subprocess or a temp repo.

### 4.2 Reading git

| option | verdict | reason |
|---|---|---|
| `isomorphic-git` / `simple-git` | **rejected** | A new dependency to perform four git verbs the repo already shells out to; also a second way to reach a repository, against AC-18's "one shared strict runner". |
| `git cat-file --batch` | **rejected** by the selected architecture | It is the efficient primitive, but it needs a second runner and a protocol reader; the architecture names it as deliberately unused. |
| Existing `runGitIn` (`server/runtime/git-evidence.ts:62`) with `{ strict: true }` | **chosen** | The repo's `execFile` wrapper already sets `timeout: 15_000` and `maxBuffer: 1024 * 1024` (`git-evidence.ts:64-71`). The slice uses one `ls-tree` plus N sequential `show` reads, capped at 100 paths, so the buffer ceiling stays far away (paths measured at 34.81 B, ~30k fit). The strictness flag is the one addition; the five fail-soft consumers stay untouched (AC-18). |

Consequence: the only real performance unknown is up to 101 sequential
subprocesses per fetch. That is a named risk in the architecture, not a reason
to add a library; the panel is closed by default and fetches once per open.

### 4.3 Wire contract and server plumbing

| option | verdict | reason |
|---|---|---|
| New schema runtime (another zod schema end-to-end) | **rejected for the wire** | The repo's RPC wire types are TypeScript unions registered as fragments (`server/rpc-contract.ts:16`, `card-detail-rpc-contract.ts`); `SettledDecisionsRead` is a four-member discriminated union, not external input. zod is used for validating input elsewhere, not for describing an internal response. |
| Own contract fragment | **chosen** | `card-detail-rpc-contract.ts` is at 396/400 lines, so the union registers in its own fragment (architecture correction 3) and is added to `RPC_FRAGMENTS` (`server/rpc-contract.ts:16`). Four registration points: contract, factory, `wiring/gate-surfaces.ts`, `wiring/rpc-surfaces.ts` (AC-16). |
| Query/cache layer (react-query, SWR) | **rejected** | AC-14 requires an uncached re-read on reopen; a cache is the behaviour the acceptance criterion forbids. Adding one to save a fetch would be a stack decision against the spec. |

### 4.4 UI section

| option | verdict | reason |
|---|---|---|
| New component/primitive package | **rejected** | `components/ui/` already ships the primitives; the design rules are enforced by tests (`card-surface-consistency`, `card-design-tokens`). |
| `SECTION_SURFACE` + `DisclosureSection` + `SUMMARY_ROW` | **chosen** | AC-17 requires the new file in `SECTION_FILES` and in the unearned-section list; AC-26 requires named type steps from `lib/design-tokens.ts` (`TYPE_SCALE`, `TEXT_META`, …). The section mounts at `components/detail/build-detail-content.tsx:67-111`, between `BuildArtifacts` and `CardConversation`. |
| Row layout | **chosen pattern** | Ledger rows with one age phrase in the subtitle, per-row id and path (decision receipt `dec_dpprl8fv`). No card grid, no editor, no drag — the receipt's selection is binding for this scope (`scopeIds: ["panel"]`). |

### 4.5 Tests

`node --test` with `--experimental-strip-types` is already the house runner, and
`tests/audit-trail-e2e.test.mjs:20` already builds a temp repository with
`mkdtempSync` — the exact pattern AC-19 mandates. No test framework change.
Parser cases belong in a `tests/fixtures/decisions/` table (AC-19); corpus cases
build their own repos. `axe-core`/DOM checks are available if the section needs
an a11y assertion, but the enforced UI suites are the primary gate.

## 5. Recommendation

**Adopt the existing stack unchanged; add zero dependencies.**

```
tech_stack:
  primary:    "node 22 + typescript 5.7 + react 19 (bb plugin)"
  database:   "better-sqlite3 (existing; only a read of verification_runs)"
  parsing:    "frontmatterBlock (lib/gap-registry.mjs) + new lib/ normaliser"
  git:        "execFile via runGitIn, strict flag, ls-tree + show"
  wire:       "TypeScript discriminated union in an RPC fragment"
  ui:         "SECTION_SURFACE / DisclosureSection / SUMMARY_ROW, design tokens"
  tests:      "node:test + strip-types + temp repos (mkdtemp + git init)"
  deployment: "npm run build:reload (hot-reload, no daemon restart)"
  stack_source: "existing:node"
```

This is the "no new technology" answer, and it is the right one here because
every seam the slice needs already has a house primitive with a test around it.
The cost of the alternative (a YAML library) is not bundle size; it is a second
set of parse semantics next to the pinned refusal rules, which is exactly the
drift the spec's defect table exists to prevent.

## 6. Constraints planning scopes must carry

- **No `.stelow/` reads.** The corpus is `docs/settled/` at a commit; `.stelow/`
  is gitignored and is explicitly out. A stack choice that reached into it
  (e.g. "just read the plans directory") would violate the product's core
  distinction.
- **One new strict runner consumer, not a runner.** `runGitIn` gains a
  strictness flag; the five existing fail-soft callers are not edited (AC-18).
- **No writer, no store, no migration.** `verification_runs` is read only
  (`git_root`, `head_sha`) for the recorded-commit fallback; the receipts store
  and `bb stelow decide` are out of scope.
- **No cache.** Reopen re-fetches. Anything that memoises the corpus across
  mounts contradicts AC-14.
- **Contract budget.** The new union gets its own fragment because
  `card-detail-rpc-contract.ts` is already at 396/400 lines.
- **Bundle discipline.** `lib/*.mjs` files pair with hand-written `.d.mts`
  declarations (architecture risk); a new `.mjs` must ship its declaration or
  the TypeScript ranks will not see the types.

## 7. Risks and unknowns

| risk | evidence | mitigation |
|---|---|---|
| 101 sequential git subprocesses per fetch is unbenchmarked | architecture risk, argued from `maxBuffer` arithmetic | cap named (100 paths + 1 `ls-tree`), section closed by default, one fetch per open; measure once during execution and record it |
| recorded-commit fallback may point at a deleted object store | `card-lifecycle.ts:284-303` removes the worktree and branch | answer `no-workspace` honestly with a door (reopen); do not invent a second resolver |
| `.d.mts` drift for the new `lib/` modules | repo convention, architecture risk | one declaration file per module, checked by `typecheck` |
| YAML edge cases leak through the hand parser | spec normalisation rules are deliberately narrower than YAML | fixed corpus fixtures covering quotes, indented lists, mixed indentation, extra fields; refusal table is part of the plan |

## 8. Hand-off to scope generation

Planning can now sequence the work without open stack questions:

- `record-grammar` — pure parser in `lib/settled-decisions.mjs` (+ `.d.mts`), no dependencies.
- `corpus-reader` — pure fold in `lib/settled-decisions-corpus.mjs`, plus the strict git read and the recorded-commit reader.
- `panel` — contract fragment, factory, wiring, `settled-decisions-section.tsx`, `FEATURES.md` entry, X-ray rename (AC-24).

The only decision this document could have changed — "do we add a parser
library?" — is answered no, with the reason recorded above rather than left to
the implementer.
