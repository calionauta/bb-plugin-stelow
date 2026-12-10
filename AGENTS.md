# Plugin development

## Gates before commit

`lint` (oxlint) and `quality:shape` (file, function, line budgets) are a git hook:

```sh
git config core.hooksPath scripts/git-hooks   # once per clone
```

Run `typecheck` (~35s) and `npm test` (~3min) before pushing; never `--no-verify`.

## Commands

- `npm run build:reload` after every change and each `package.json#version` bump; `npm run reload` when the UI looks stale.
- `npm test` — full suite; green.
- `node scripts/sync-stelow-assets.mjs` — manual skill/data sync, then `npm run reload`.
- `grep dist/` — prove the change landed by a *string it emits*, never a filename; for synced content grep `dist/skills/<file>`.

## Edit discipline (agent tooling traps)

- One `edit` per file per parallel block; parallel edits to one file clobber.
- After a failed `edit`, check `wc -l` + `git diff --stat` — a failed match truncates.
- Never edit from memory: reproduce `oldString` from a fresh read.
- Before a pin, `grep -c` the pattern and anchor on track-specific identifiers.

## Source shape: LoC is a safety limit, never a formatting target

A file at 400 lines or a function at 50 is a red flag, not a quota. Split
behaviour, markup and data instead of compressing code; a line over 160 characters
fails review unless it is a URL, artifact or fixture. Inherited shape violations are
reported, not copied.

## Don'ts

- Never restart `bb-daemon.service` — it kills active threads.
- Never assume the checkout is yours: re-read branch and `git status` before commit, push, rebase.
- Commits already on `master` belong to another thread: branch, rebase, PR; never push it.
- Never `git reset` another thread's checkout; use `pull --ff-only` or a fresh worktree.
- Never `git push --force` to `master`; `--force-with-lease` only on your own ref.
- Never stop threads or delete data in `bb.onDispose` — it fires on every hot-reload.
- Never hand-edit `skills/` or `data/stelow` — both sync from upstream and are overwritten.
- Never tag or `gh release create` from a laptop; frozen 0.3 is the exception.
- Never merge the release PR unreviewed or widen a recorded range.
- Never write non-English code, comments, docs or UI copy; never ship a feature without its `FEATURES.md` entry.

## Stack

- Runtime: Node 22 (`.node-version`); dependencies from `package-lock.json`.
- React 19.2, TypeScript 5.7, zod 4.3 (pins in `package.json`); host engines `bb >=0.43`, `bbPluginSdk >=0.4.6`.
- Tests on better-sqlite3; lint oxlint; shape `quality:shape`.

## Owned vs vendored code

- `skills/` syncs from `calionauta/stelow` and is overwritten; fix methodology upstream.
- `data/stelow` is a synced copy of upstream `scripts/stelow`; port state-machine rules upstream.
- `lib/` + `tests/` are owned: state-machine logic lives in `lib/` with a node test.
- Manual syncs: `node scripts/sync-stelow-assets.mjs` (pinned commit, atomic swap), then `npm run reload`.

## Transitions are enforced in one place

Stage/mode rules live upstream (`scripts/stelow` `do_advance`, mirrored in
`transitions.md`). Every refusal names a redirect; verify guard changes with fixture
`state.md` files.

**A guard with no door is a trap.** Archiving is terminal to every automated path
and reversible by one human action, behind a confirmation, naming the returning
stage. Never a partial restore; the stage survives. A refused spawn is a rollback:
no card claims live work with no worker behind it.

## Commits

Conventional commits: `type: subject`, English, imperative. Only `feat`, `fix`,
`perf` and `BREAKING CHANGE:` bump the version and appear in release notes.

## Feature inventory

`FEATURES.md` lists every user-facing feature by job — one entry each: behaviour,
the refusal it names, owner path, and the test where one exists. A feature commit
updates it, the prose and the docs; docs in `docs/` are linked from README or
`FEATURES.md`.

Decisions live in `ARCHITECTURE.md`, one line each, naming the symbol that expires
it; `scripts/check-architecture-symbols.mjs` reports a dead one, and it is deleted.

## Upstream blueprint

This plugin is the reference implementation of `docs/host-plugin-blueprint.md`: a
user-facing pattern, lifecycle rule or portable `lib/` change proposes the matching
blueprint edit upstream.

## Code standards

Quality rules live in the coding-standards skill (`/skill:stelow-workflow-coding-standards`);
if missing, `npx skills add calionauta/stelow@stelow-workflow-coding-standards`.

### UI vocabulary: a design rule with no test is not a rule

| Rule | Enforced by |
|------|-------------|
| Sections use the `SECTION_SURFACE`/`DisclosureSection` family, never a new border | `card-surface-consistency` |
| Disclosures use `SUMMARY_ROW`/`SUMMARY_LINK`, never a re-spelled `<summary>` | `card-design-tokens` |
| Shared names are imported, never redefined | `card-design-tokens` |
| Type sizes are named `lib/design-tokens.ts` steps or declared exceptions | `card-design-tokens` |
| Sections start closed unless `live` or `blocking` | `card-surface-consistency` |
| Every fact has one home | `card-information-hierarchy` |
| About lists an optional tool only if the methodology names it, or a ledger says why | `host-tool-consumers` |
| An installable tool declares how it installs; the pin is enforced | `runtime-platform` |
| A row's controls follow its text, which keeps a measure | `inbox-row-layout` |
| `line-clamp-*` never shares a class list with `block` | `card-design-tokens` |

A new UI rule ships its test in the same commit, or it is a preference; reasoning
lives there, never in a second design doc.

**Known debt:** `text-[11px]` still appears in 92 places the scale names; the test
ratchets it (measured across `components/` + `lib/`; a `components/`-only grep reads
87). `min-h-11` is stated, not tested, and 81 raw `<button>` elements are the evidence.

## Test value (no bullshit tests)

- Every test must fail if its behavior breaks; verify by inverting it.
- Logic that matters lives in `lib/` with a node test; `server.ts` pins only for unwired glue.
- Pins constrain topology, counts or refusals and name the regression; copy/CSS/existence pins are banned.
- The agent that wrote the code does not write its only test.
- No agent-written test for its own change, no mandated TDD cycle (ProgramBench 2026, DeepSWE 2026).
- `npm test` is a CI gate; run the impact subset locally.

## State honesty (product principles, not preferences)

- A user-facing wait needs a live question; phantom waits are bugs.
- Inbox resolution is per event kind; the badge counts unresolved action items.
- One primary action per card state; destructive actions sit behind confirms.
- Every destructive or background operation leaves an openable record naming outcome and evidence, never a toast.
- Touch targets are `min-h-11`; every clickable gets `cursor-pointer`; text fields keep the text cursor.
- A disabled control is not a protection: enforce the refusal at the save boundary and assert its shape (precedent: the preset environment).

## Releases

Release-please: a push to `master` refreshes the release PR; merging cuts the tag — never tag or `gh release create`.

- **The release PR accumulates.** Land by branch → PR → squash-merge; merge to cut.
- **Never push to `master` directly.** A batch of `fix:` carrying a `feat:` ships as a patch with the feature missing, and no review.
- **Title the PR for the highest change type on the branch**; `pr-title` fails untyped PRs. Recover with a revert plus a titled re-PR.
- **The last commit on a feature branch is `feat:`**; a feature never shares a branch with unrelated fixes.

Runbook: `docs/release-runbook.md`. Incidents: `docs/release-incidents.md`.

## Frozen 0.3 migration line

Tags `v0.3.80`–`v0.3.88` are one-shot migration releases: never move, delete or
retag them. Protocol and range rule: `docs/release-runbook.md`.
