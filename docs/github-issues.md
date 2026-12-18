# GitHub issues: server automation and card links

User documentation (canonical):
https://calionauta.github.io/stelow/docs/plugin/github-issues/

Operator summary: the server keeps the GitHub link and automation seams, while
the card detail renders the read-only linked-issue discussion and human-approved
comment control. The separate import/automation dialog cluster was removed with
the Build board; its RPC handlers remain for clients but have no dedicated UI.
Parked drafts are the default, auto-start writes into isolated worktrees
(fail-closed), and scheduling is bounded per rule per tick.

Maintainer notes below (module map, removal contract, background).

## Module map

- `server/github-issues.ts` builds the client, warn-once registry, handler map,
  and the two schedulers. The slices are `github-automation-context.ts`,
  `github-client.ts`, `github-migrations.ts`, `github-issue-flow.ts`,
  `github-automation-rules.ts`, `github-rule-rpcs.ts`, `github-comments.ts`,
  `github-status.ts`, and `github-rpc-contract.ts`.
- `server/rpc-contract.ts` composes the wire shapes; `server/core-migrations.ts`
  calls `runGithubMigrations`; `server/runtime/wiring/host-surfaces.ts` spreads
  the handlers and registers the `stelow-automation-rules` schedule.
- Behavior tests over the database and RPC seam against a fake `github` plugin
  live in `tests/server-github-automation.test.mjs`,
  `tests/server-github-issue-flow.test.mjs`, and
  `tests/server-github-discussion.test.mjs`, on `tests/helpers/github-harness.mjs`.
- `components/github/github-linked-discussion.tsx` is mounted by Research and
  Explore card detail bodies. The pure core is `lib/automation-rules.mjs`,
  `lib/github-intent.mjs`, `lib/github-automation-gate.mjs`, and
  `lib/github-issue-comments.mjs`.
- Tables: `github_imports` (dedupe, write-back stamp), `automation_rules`,
  `automation_rule_fires` (audit and outcome), `automation_rule_seen` (backlog
  guard), and `github_issue_comments` (discussion mirror).

## Removal (decoupling contract)

Delete `server/github-*.ts`, the `lib/github-*` modules and tests, and
`components/github/github-linked-discussion.tsx`; remove `githubRpcContract`
from `server/rpc-contract.ts`, `runGithubMigrations` from
`server/core-migrations.ts`, the GitHub wiring from
`server/runtime/wiring/host-surfaces.ts`, the mount points in the Research and
Explore detail bodies, and drop `github_imports`, `github_issue_comments`, and
`automation_*` with one migration. `STELOW_GITHUB_ISSUES=0` already disables
the automation and RPCs without removing code.

## Background

The scheduler is host-owned and runs only outside the kill switch. Fail-soft
reads degrade to the unavailable status value; confirmed writes and human-gated
comment posting stay explicit. `runGithubMigrations` owns the tables and the
label backfill. The `github` host plugin supplies all issue, label, comment, and
repository reads.
