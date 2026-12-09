---
source: stelow-workflow-plan-critique
stage: critique
spec: plans/spec-product_v1.md
review_mode: Auto
verified_by: critiques/critique-verification.json
verdict: has gaps
verdict_note: "needs-revision — 2 critical, 6 important, 6 minor; all verified against code"
gaps:
  - severity: critical
    tag: system
    id: upsert-guard-hole
    title: "S3 guards the assign path only; upsertPreset rewrites the provider of the designated preset"
    description: "`writePreset` runs `UPDATE presets SET name = ?, provider_id = ? ...` (server/preset-handler-crud.ts:214-224), guarded only by `assertProviderHonoursReasoningLevel` (:154). `savePayload` returns `id: form.id` for an existing row and the Edit button is unconditional for every preset (components/settings/preset-manager-preset-row.tsx:102-112). Editing the designated Generation preset to `pi` leaves `generation_preset` untouched and reproduces the exact state S3 exists to prevent."
    recommendation: "Decide and state: does the guard extend to an `upsertPreset` whose `id` is the designated generation preset (refusing only the provider retarget, so a `pi` worker preset stays legal per shape alternative D), or is the hole accepted with a recorded revisit trigger? Silence is not an option — the hole is reachable from the same settings screen S4 protects."
    resolved: false
  - severity: critical
    tag: state
    id: exit-only-on-band-fallback
    title: "The named exit fires only for the band fallback, not for a designated-but-dead preset"
    description: "`resolveGenerationPreset` sets `source: \"board\"` whenever a designation resolves (server/drafting.ts:126-135), so a legacy, imported or upsert-created `pi` designation is a board preset. S1 appends the exit sentence only 'when the preset that ran was the band fallback', so the ticket's second state ('designation that can never host a disposable') ships with the host message and no way out."
    recommendation: "Key the exit sentence on the failure, not on `presetSource`: every `spawn_failed` whose reason is a permission-mode refusal (or, more simply, every `spawn_failed`) carries a named next action. Add 'designated-but-dead preset' to acceptance 1 as a second case."
    resolved: false
  - severity: important
    tag: data
    id: availability-unfiltered
    title: "The refusal can recommend a declared-but-unavailable provider"
    description: "`providerInfoSchema.available` is a real column (`bb-plugin-sdk.d.ts:4046`) that shape §2.4 reads, but S3's roster extension carries only `capabilities.permissionModes`, and S2 builds `workingProviderIds` with no filter. A `codex` that is declared but not installed/signed in would be named as the fix. Latent on this host (all seven rows are `available: true`), but the recommendation is the whole value of the refusal."
    recommendation: "Extend `readProviderRoster` to carry `available` and filter `workingProviderIds` on it; when filtering empties the list, fall through to the empty-candidate copy (below). One line in S3, one assertion in the roster fixture."
    resolved: false
  - severity: important
    tag: feasibility
    id: panel-branch-and-test-home
    title: "S4's branch stays inline while S5 cites a test that cannot reach it"
    description: "`assignDelegatedPreset` is module-private in a 361-line component (components/settings/preset-manager-band-routing.tsx:244-276); `tests/preset-ui.test.mjs` imports only lib/preset-assignment.mjs, so it cannot observe the branch. `runPresetAssignment` in that module is the picker/card-override flow, not the singleton write the panel makes, so it is not automatically the right home."
    recommendation: "Pick one explicitly: extract the ok/error decision into lib/ (e.g. a `refusalMessage(result)` helper) with a node test, or name `tests/preset-level-support-ui.test.mjs`-style component rendering as the test home in S5. What S5 cannot do is leave the branch inline and cite a file that cannot see it."
    resolved: false
  - severity: important
    tag: system
    id: blueprint-commit-missing
    title: "No task owns the upstream blueprint commit the repo requires"
    description: "S2 adds a portable lib/ module and S1 changes a lifecycle message the card receives. AGENTS.md ('Upstream blueprint') requires a matching blueprint edit in the stelow checkout as a separate commit, yet S5's scope is 'tests + prose' with FEATURES.md only, and no Definition of Done item names it."
    recommendation: "Add the blueprint commit to S5's scope (or a sixth scope) and one line to the Definition of Done: 'upstream blueprint updated in the stelow checkout for the refusal+exit pattern and the portable lib module'."
    resolved: false
  - severity: important
    tag: feasibility
    id: wanted-item-3-unowned
    title: "The answer to wanted item 3 is stated but no scope produces it"
    description: "The spec correctly answers item 3 (no tool-allowlist key in the 23-key createThreadRequestSchema; disallowedTools exists only in provider declaration schemas) and parks it in 'Out of scope' as 'Recorded on the card as the answer to wanted-item 3'. No scope S1-S5, acceptance criterion or Definition of Done item writes that record."
    recommendation: "Name the deliverable: either a card comment produced during execution (with its wording) or a docs/ note referenced from FEATURES.md, and give it an owner in S5. The one deliverable that answers a card requirement must not be the only one with no owner."
    resolved: false
  - severity: important
    tag: affordance
    id: exit-copy-contradiction
    title: "S1 asks the comment to use 'the same words the RPC refusal uses', which the renderer cannot have"
    description: "S3's refusal names providers ('Pick a preset on one of: ...'); the comment renderer is pure and roster-free — shape §4-A and §7 Q4 say so explicitly ('deliberately provider-agnostic: the comment has no roster'). As written, an executor either hardcodes provider ids into lib/title-outcome.mjs or silently drops the sentence."
    recommendation: "Delete the 'same words' clause from S1 and state the literal comment copy, provider-agnostic: 'Designate a generation preset on Settings → Presets whose provider can host a read-only burst (accept-edits or auto).' Naming providers stays the refusal's job, where the roster is in hand."
    resolved: false
  - severity: important
    tag: feasibility
    id: roster-stub-not-extended
    title: "S5's refusal test would pass without exercising the guard"
    description: "The only roster fixture the assignment tests use is tests/server-presets.test.mjs:16-23 (`{ id, reasoningLevels }`, no capabilities; `assignGenerationPreset` appears only on the positive path at :296). A guard copying the reasoning-level degrade rule reads `capabilities.permissionModes` as undefined and allows, so the test passes vacuously — the trap AGENTS.md · Test value and shape §2.7 both name."
    recommendation: "S5 must state the stub change (`pi → [\"full\"]`, `acp-opencode → [\"accept-edits\",\"full\"]`) and assert that the refusal actually fires (ok:false + error names a working provider + the previous designation survives)."
    resolved: false
  - severity: minor
    tag: state
    id: empty-candidate
    title: "No copy defined when no provider declares accept-edits/auto"
    description: "`undesignatableMessage(providerId, workingProviderIds)` names 'at least one provider that works' (acceptance 3), but an empty `workingProviderIds` renders 'Pick a preset on one of: '. Verification downgraded this from the review's medium: the whole roster is read, six of seven providers declare accept-edits, so the empty case needs a host whose entire roster is full-only (a fresh install with only pi)."
    recommendation: "Define the empty case in S2 and test it: 'This host has no provider that can host a read-only burst; install one that declares accept-edits or auto.' — the burst is unavailable rather than misconfigured, and the copy must say so."
    resolved: true
  - severity: minor
    tag: composition
    id: helper-home-swap
    title: "S2 takes shape alternative F without recording the file-count change"
    description: "Shape §6-F sanctions the swap and §10 records 'New files 0'; S2 adds lib/preset-provider-modes.mjs + .d.mts without saying so, so the gate approves a scope table whose count differs from the evidence behind it."
    recommendation: "One sentence in S2: 'shape §6-F swap, +2 files against the 0 in §10'."
    resolved: true
  - severity: minor
    tag: data
    id: reason-unbounded
    title: "The verbatim reason has no normalisation, bound or empty fallback"
    description: "S1 appends the thrown message verbatim, `spawnThread` rethrows the SDK error unchanged (server/runtime/disposable-spawn.ts:26-35), and lib/title-outcome.mjs documents a single-line contract (spawn_failed, :114). A multi-line JSON/SDK error breaks it; `Error(\"\")` renders 'the spawn was refused: .'"
    recommendation: "State in S1: collapse newlines to spaces, truncate at ~200 chars with an ellipsis, and fall back to 'no message from the host' when the string is empty. One helper, three assertions."
    resolved: true
  - severity: minor
    tag: affordance
    id: exit-copy-ambiguous-referent
    title: "Shape's exit copy says 'this one cannot' after a clause that reads 'generation preset unset'"
    description: "The quoted sentence lives in shape §4-A (shape.md:463-464), not in S1; S1 delegates the wording. The ambiguity is real for any implementation that adopts the shape copy after lib/title-outcome.mjs:97-100's '<bandName> (generation preset unset)' clause."
    recommendation: "Fold into the exit-copy fix above: a sentence that stands alone without an antecedent ('Designate a generation preset whose provider can host a read-only burst...' with no 'this one')."
    resolved: true
  - severity: minor
    tag: data
    id: empty-permissionModes
    title: "`capabilities.permissionModes: []` falls through to a positive 'cannot host'"
    description: "S2 defines `declaredPermissionModes` → `string[] | null` with null for 'the host did not say', but leaves an empty declared array undefined; the mirrored precedent collapses 'declares nothing' to null (lib/preset-reasoning-level.mjs:74-88)."
    recommendation: "State that an empty filtered array also returns null, so both helpers answer the same shape. One assertion next to the existing reasoning-level tests."
    resolved: true
  - severity: minor
    tag: feasibility
    id: renderer-test-home
    title: "The pure renderer's own test file is not in S5"
    description: "tests/title-outcome.test.mjs imports `titleOutcomeComment` (:9-15) and pins the eleven-value taxonomy (:22-36); S5 lists title-path, title-behaviour, server-presets and preset-ui but not the file that owns the renderer, so the new reason clause would only be asserted through the server fixture."
    recommendation: "Add tests/title-outcome.test.mjs to S5 and assert the rendered sentence directly (reason present, reason absent, empty reason, collapsed newlines, truncated length)."
    resolved: true
strengths:
  - "Both defects are diagnosed to a line, and the second half is a real one: the guard on the write plus the exit in the comment."
  - "The taxonomy boundary is correct and argued: the cause is evidence attached to `spawn_failed`, not a twelfth outcome, and `isRetryable` stays unchanged."
  - "The pure-helper extraction mirrors an existing precedent (lib/preset-reasoning-level.mjs) instead of inventing a module shape."
  - "Out-of-scope is drawn honestly: the FK/cascade, the dangling-row fallback and the reasoning-level gap are reported with evidence rather than quietly widened into the change."
  - "Item 3 is answered with schema evidence (23 keys, no tool allowlist) rather than hand-waved — the deliverable is right, only its owner is missing."
---

# Plan Critique — the burst that cannot spawn says why

## 1. 🎯 Executive Summary

**Flow coverage:** 4/6 — the failure path is well described (throw → reason → comment → no retry), but the *configuration* path is only half closed: the assign RPC refuses while the upsert write does not, and no flow carries the item-3 answer out of the spec and onto the card.

**State coverage:** 5/7 — the outcome taxonomy is correctly kept closed at eleven values, but three states have no defined copy or trigger: designated-but-dead preset (no exit), no provider at all declaring a disposable-safe mode (empty candidate list), and an empty thrown message.

**Data coverage:** 5/6 — the roster is read with a documented degrade-to-null rule, but it carries `capabilities.permissionModes` and nothing else: `available` is dropped, and declaring nothing is not collapsed to `null` the way the reasoning-level precedent does it.

**System coverage:** 5/6 — the RPC contract is unchanged (`{ ok: false, error }`), which is the right call; the missing piece is the second writer of `provider_id`, and the upstream blueprint commit the repo requires for both a portable lib module and a lifecycle message change.

**Feasibility:** 4/6 — file budgets are respected and `server/drafting.ts` is untouched, but two of the five scopes name a test home that cannot observe what they ask it to assert, and the roster fixture the refusal test would use does not carry the field the guard reads.

**Overall verdict:** The plan has gaps. The diagnosis is unusually good — every claim traces to a line, and the two defects are the right two. What is missing is the *closing* on both sides: the write path has a second door (upsert) and the read path has a second dead state (a designated preset that cannot spawn) that the spec's own trigger condition excludes. Four of the eight blocking/important gaps are copy-and-trigger problems that one revision pass closes; two (`upsertPreset`, `available`) are scope decisions. The verified verdict is `needs-revision`; the revision is a numbered list below, not a rethink.

## 2. 🚨 Critical Gaps (Blocking)

**[system] S3 guards one of two write paths `(critical)`**
- **What:** `assignGenerationPreset` refuses a dead designation, but `writePreset` still rewrites `provider_id` of an existing row under `assertProviderHonoursReasoningLevel` only (server/preset-handler-crud.ts:154, :214-224), and the editor sends the row's id for every preset including the designated one. Editing the designated preset to `pi` reproduces the exact 400 an hour of diagnosis was spent on.
- **Flagged by:** critique-verify → `confirm-upsert-guard-hole`; confirmed independently in this pass (`UPDATE presets SET ... provider_id = ?`).
- **Recommendation:** Refuse the *retarget only*: an upsert whose `id` is the designated generation preset may not move it to a provider that cannot host a disposable. That keeps a `pi` worker preset legal (shape alternative D) and closes the door S4 does not watch. Alternative, if the scope must stay flat: state the hole and its revisit trigger in one sentence — do not leave it implied.
- **Resolved:** No.

**[state] The named exit fires only on the band fallback `(critical)`**
- **What:** `resolveGenerationPreset` returns `source: "board"` for any designated preset (server/drafting.ts:126-135), so the designated-but-dead state never takes the branch where S1 appends the exit. The ticket explicitly requires the same named, actionable message for both states.
- **Flagged by:** critique-verify → `confirm-exit-only-on-band-fallback`.
- **Recommendation:** Key the exit on the failure, not on `presetSource`. Acceptance 1 gains a second case: designated preset whose provider is `full`-only → comment carries the host message *and* the exit sentence.
- **Resolved:** No.

## 3. 🤔 Important Gaps (Refinement)

**[data] The refusal can recommend an unavailable provider `(important)`** — `providerInfoSchema.available` is read by the shape's own table but dropped from the roster extension; filter `workingProviderIds` on it, and fall through to the empty-candidate copy when filtering empties the list.

**[feasibility] S4's branch has no reachable test home `(important)`** — `assignDelegatedPreset` is module-private in a 361-line component and `tests/preset-ui.test.mjs` imports only `lib/preset-assignment.mjs`, whose `runPresetAssignment` is a different flow. Either extract the ok/error decision into `lib/` with a node test, or name the component-render harness (`tests/preset-level-support-ui.test.mjs` precedent) in S5.

**[system] The upstream blueprint commit has no owner `(important)`** — a portable lib module plus a changed lifecycle message both trigger AGENTS.md's blueprint rule; S5's scope is tests + FEATURES.md only. Add the commit to the Definition of Done.

**[feasibility] The item-3 answer has no producer `(important)`** — the spec answers it correctly and parks it, but no scope, acceptance criterion or DoD item writes it to the card. Name the deliverable and its wording.

**[affordance] 'The same words the RPC refusal uses' is not implementable `(important)`** — the comment renderer is pure and roster-free by design (shape §4-A, §7 Q4); S3's refusal names providers. State the literal provider-agnostic comment copy and delete the cross-reference.

**[feasibility] S5's refusal test would pass vacuously `(important)`** — `tests/server-presets.test.mjs:16-23` has no `capabilities`, so a guard reading `permissionModes` sees `undefined` and allows. S5 must name the stub change (`pi → ["full"]`, `acp-opencode → ["accept-edits","full"]`) and assert that the refusal fires.

## 4. 🔎 Minor Clarifications

- **[state] Empty candidate list has no copy** — define it: the burst is *impossible* on this host, not misconfigured, and the sentence must say so.
- **[composition] S2 takes shape §6-F without recording it** — one sentence: "§6-F swap, +2 files against the 0 in §10".
- **[data] The verbatim reason is unbounded** — collapse newlines, truncate at ~200 chars, fall back to "no message from the host" when empty.
- **[affordance] 'This one cannot' has no antecedent** — the shape's copy follows a clause reading "(generation preset unset)"; write the exit so it stands alone.
- **[data] `[]` must mean "did not say"** — collapse an empty declared array to `null`, matching `declaredProviderLevels`.
- **[feasibility] The renderer's own test file is missing from S5** — add `tests/title-outcome.test.mjs` and assert the rendered sentence directly.

## 5. ✅ Strengths

The diagnosis is the best part: both defects trace to a line, and the second is a genuine trap with no door — a settings write that guarantees a dead burst. The taxonomy decision is correctly argued (evidence on `spawn_failed`, not a twelfth outcome; `isRetryable` untouched), the extraction mirrors an existing precedent instead of inventing a module shape, and the out-of-scope section reports the FK cascade, the dangling-row fallback and the reasoning-level gap with evidence rather than quietly widening the change. Item 3 is answered with schema evidence, which is exactly what the card asked for.

---

# Dispositions (card owner, after critique v1 → spec v2)

Verdict was `needs-revision`. Every finding is answered in `plans/spec-product_v2.md`.

| finding | severity | disposition |
|---|---|---|
| guard-covers-one-of-two-write-paths | high | **Accepted.** S3 now refuses `upsertPreset` when the row it rewrites is the currently designated generation preset and the new provider cannot host a disposable; a `pi` preset that is not the designation stays legal. Acceptance 5 covers both halves. |
| named-exit-only-on-band-fallback | high | **Accepted.** S1: the named exit is on every `spawn_failed`, with the sentence chosen by `presetSource` (`board` vs `band`/`null`) and an explicit referent. Acceptance 3. |
| empty-candidate-message-undefined | medium | **Accepted.** `noWorkingProviderMessage()` defines the copy and the action (install/enable a provider), tested. |
| candidates-not-filtered-by-available | medium | **Accepted.** `workingProviderIds` is filtered to `available: true`. |
| panel-branch-left-inline-and-test-home-wrong | medium | **Accepted, with the correction the verifier made**: the decision is extracted as `assignmentRefusal(result)` into `lib/preset-assignment.mjs` — not `runPresetAssignment`, which is the picker flow — with a node test in `tests/preset-ui.test.mjs`, which already imports that module. |
| blueprint-update-missing | medium | **Accepted.** S7 is a deliverable: separate commit in `/home/deploy/repos/stelow` (verified: the checkout exists). |
| helper-home-swapped-without-stating-it | medium | **Accepted as documentation.** S2 states the shape §6-F swap and its cost (+2 files against "new files 0"). |
| wanted-item-3-has-no-owner | medium | **Accepted.** S5 names the producer: a `Wanted item 3 — the answer` section in `audit.md`, which the host registers as the card artifact and publishes in the run bundle. |
| reason-is-unbounded-free-text | low | **Accepted.** S1 normalises to one line, trims, caps at 300 chars keeping the leading diagnosis, and falls back to `the host gave no message`. |
| exit-sentence-ambiguous-referent | low | **Accepted.** Both variants name their subject explicitly (`this one does not` only after naming the designation). |
| empty-permissionModes-undefined | low | **Accepted.** Empty array collapses to `null`, matching `declaredProviderLevels`. |
| renderer-unit-test-home-missing | low | **Accepted.** `tests/title-outcome.test.mjs` is in S5. |

Not adopted: none. No finding was dismissed, and no gap is escalated.
