# Product spec gate — approved without a human wait

review_mode : Auto  (state.md config.review_gates: [])
selected_by : llm
artifact    : plans/spec-product_v2.md
critique    : critiques/critique-report.md (verdict needs-revision, all 12 findings disposed in v2)

## assumptions_resolved

1. **The upsert path is part of the same trap.** Editing the currently designated
   generation preset to a provider that cannot host a disposable reproduces the
   state the assignment guard exists to prevent, so it refuses that one edit and
   leaves every other `pi` preset legal (a `pi` worker preset is legitimate).
2. **"No designated preset" is reported, never refused.** Absence is designed
   (`emptyLabel="Use band preset"`) and usually works; the named action appears
   on the failure path, in the same vocabulary as the RPC refusal.
3. **The named exit is unconditional on `spawn_failed`**, because the second state
   (a designation that can never host) must not ship with a cause and no door.
4. **Wanted item 3 is a deliverable, not prose.** The SDK's spawn request carries
   no tool allowlist, so `pi` stays unusable as a generation provider; the answer
   is recorded in `audit.md`, which the host publishes on the card.
5. **The refusal must be visible to be a protection.** The panel reads the
   resolved `{ ok, error }`; the decision lives in `lib/` with a node test.
6. **No schema, no migration, no RPC change.** `{ ok, error }` already exists and
   the refusal resolves.

## not changed

`docs/audits/2026-10-23-card-smoke-record.md` keeps its dated quote (historical
record). `FEATURES.md` follows the new wording in the same commit.
