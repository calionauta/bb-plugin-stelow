# Iteration state — scope-2

## Record

### Files touched (auto from git diff)
- lib/settled-decisions-corpus.mjs
- server/runtime/settled-decisions-read.ts
- server/runtime/settled-decisions-surface.ts
- server/settled-decisions-contract.ts
- components/detail/settled-decisions-section.tsx
- tests/settled-decisions-read.test.mjs
- tests/settled-decisions-surface.test.mjs

### Commands run (manual, log every verify command)
- `npm run test:settled-read` → exit 0 (15)
- `npm run test:settled-section` → exit 0 (31)
- `npm run typecheck` → exit 0

### Baseline (pre-change verify results)
- `npm run test:settled-read` → exit 0
- `npm run test:settled-section` → exit 0
- `npm run typecheck` → exit 0

### Red-proof (observed FAIL before the fix)
- failed_command: remove truncated/listedPaths from the populated schema member, then npm run test:settled-read
- exit_code: 1
- output_excerpt: "not ok 11 - the populated member keeps the fields the capped hint needs through the schema"

### Freeze (pinned acceptance text)
- freeze_sha: 91095706

### Verification checklist
- [x] acceptance criteria met
- [x] no scope overlap introduced
- [x] no new TODO/FIXME introduced
- [x] suggested commit: `fix: stop the settled read claiming a corpus it did not open`

### Limitations / non-claims
- The defects were fixed before the scopes were created, so the red proof was captured by
  re-applying the defect to the fixed tree, not by watching it on the pre-fix tree.
