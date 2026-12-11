# Execution: cut the sinks, not the files (card_b2kw5cjf)

### scope-4: delete the four dead RFCs
- [x] Delete `docs/rfc-ask-dispatcher.md`, `docs/rfc-bb-orchestration-leverage.md`, `docs/rfc-model-tier-hint.md`, `docs/rfc-review-gates-multiselect.md`
- [x] `test:source-shape` still green (rfc-*.md is a declared glob)

### scope-2: architecture register
- [x] Create `ARCHITECTURE.md` — 12 decisions, each naming its symbol
- [x] `scripts/check-architecture-symbols.mjs` — resolves paths and identifiers, exits 1 naming dead ones
- [x] `tests/architecture-symbols.test.mjs` — live tree passes, planted dead path and identifier both reported
- [x] Root set in `tests/docs-index.test.mjs` gains ARCHITECTURE.md; README links it
- [x] Wired into `test:source-shape` and the pre-commit hook

### scope-1: agents trim
- [x] Incident narratives replaced by one line plus `docs/release-incidents.md`
- [x] Rules compressed; UI table, the two live counts and the pinned sentences kept
- [x] `scripts/agents-budget.json` lowered to the measured 151 lines / 1,200 words
- [x] `tests/agents-budget.test.mjs` pins the ceiling at or below 1,200 (red-proved)

### scope-3: features inventory
- [ ] Rewrite each of the 9 job sections: behaviour, refusal, owner, one entry per feature
- [ ] Reassemble `FEATURES.md`
- [ ] Four pinning bands green unmodified: `test:presets`, `test:settled-section`, `test:kanban-layout`, `test:source-shape`
- [ ] Refusal ledger for removed clauses
- [ ] `wc -l -w` before/after for the PR body
