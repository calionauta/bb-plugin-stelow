---
gaps:
  - type: quality
    area: phase-band refusal
    description: setBandPreset refused by resolving { ok false, error }, and the panel discarded the result so the select reverted with no message
    impact: medium
    effort: trivial
    resolution: fixed
    owner: execution
  - type: quality
    area: accessible names
    description: Two of three delegated selects and every phase row rendered without an accessible name, and the refusal copy names controls that had none
    impact: medium
    effort: trivial
    resolution: fixed
    owner: execution
  - type: missing-tests
    area: panel refusal
    description: No test drove the panel's assignment path, so a one-line regression that discarded the resolved refusal stayed green
    impact: medium
    effort: trivial
    resolution: fixed
    owner: execution
  - type: quality
    area: refusal placement
    description: The refusal renders in the slot above the routing sections, so on a scrolled dialog the select snaps back with the message off screen
    impact: medium
    effort: trivial
    resolution: documented
    owner: preset settings UI
    expires: 2027-02-28
  - type: quality
    area: refusal announcement
    description: A refusal shares the success receipt's muted status line, so it is neither coloured nor announced as an error
    impact: medium
    effort: trivial
    resolution: documented
    owner: preset settings UI
    expires: 2027-02-28
  - type: quality
    area: refusal lifetime
    description: A refusal is not retired by the next successful assignment, so it can stand under a corrected configuration
    impact: low
    effort: trivial
    resolution: documented
    owner: preset settings UI
    expires: 2027-02-28
  - type: debt
    area: card comment length
    description: The spawn_failed comment grew to roughly 334-356 characters; the host reason is capped at 300 but the surrounding boilerplate is long
    impact: low
    effort: trivial
    resolution: documented
    owner: title burst owner
    expires: 2027-02-28
  - type: incomplete
    area: disposable tool allowlist
    description: The SDK spawn request exposes no tool allowlist, so a pi generation preset remains impossible instead of becoming safe under full
    impact: low
    effort: significant
    resolution: documented
    owner: repo owner
    expires: 2027-06-30
stage: audit
task: execution-critique
skill: stelow-workflow-execution-critique
card: sw-card_lm4w5mi0
head: 2443b6b5ea1b145d72280d9408841bd54b02df74
lessons_learned:
  - A thrown message that is caught and dropped turns a provider refusal into a preset accusation
  - A settings write that can only produce a dead background job is a trap; refuse it where it is written
  - Positive roster knowledge must be the only basis for a refusal, or a host hiccup makes the form unusable
  - Checking that a handler exists is not checking that its caller reads the answer
---

# Execution Critique Report

**Date:** 2026-12-09
**Mode:** workflow
**Source of truth:** card request (bugfix intent), `plans/spec-product_v2.md`, the approved gate
receipt, the verification report at `b03acb86`, and the working-tree diff from the fork point
`91941e86` to `2443b6b5`.
**Model used for audit:** DeepSeek V4.1 Flash (fresh context for this stage).

## Summary

This card fixes a diagnosis defect and the setting that produced it. The title burst caught a
spawn error with `catch { return { outcome: "spawn_failed", name: null } }` and threw the host's
message away, so the trail comment blamed the preset for what the provider had refused:
`HTTP 400: Provider pi only supports full permission mode.` The host had already answered; the
worker dropped the answer. The fix carries the thrown message to the record and into the comment,
collapses it to one line, caps it at 300 characters, and names the configuration move that ends
the failure. A generation preset whose provider declares only `full` can never host the
disposable the burst spawns, so both write paths now refuse that designation on positive roster
knowledge, naming the available providers that work; when none does, the refusal says the burst is
impossible rather than misconfigured. The panel reads the resolved `{ ok: false, error }` instead
of discarding it, and a render test pins that it does.

All four acceptance criteria are met at `2443b6b5`. The full suite is green at that HEAD, recorded
by the host, and the security scan is clean at the same HEAD. The audit found no new defect in the
delivered behaviour. It did confirm the scope boundary the gate drew: the SDK's public spawn
request (`CreateThreadRequest` in `@get-bb/plugin-sdk`) has no tool allowlist or denylist, so the
stronger lever in Wanted item 3 does not exist and `pi` stays unusable as a generation provider.
That is recorded below rather than worked around. Four residual UI findings from verification are
carried as documented debt with owners and dates; none is an acceptance criterion and none
reopens the design.

| Metric | Value |
|--------|-------|
| Acceptance criteria graded | 4 |
| Met | 4 |
| Partial | 0 |
| Findings fixed during execution | 3 |
| Findings documented as debt | 5 |

## 1. Scope and plan completeness

| Criterion | Status | Evidence |
|---|---|---|
| A refused spawn records the host's message verbatim on the card | met | `tests/title-path.test.mjs` drives `suggest("card_title")` with the real 400 text; `tests/title-outcome.test.mjs` asserts the exact sentence and the one-line 300-char cap |
| Assigning a `pi`-only preset as the generation preset is refused, naming a provider that works | met | `tests/server-presets.test.mjs`: refusal for `pi`, success for `acp-opencode`, unreadable roster allowed, edit path closed, impossible case names no phantom provider |
| The refusal reaches the person who made the write | met | `tests/preset-ui.test.mjs` renders the real component, resolves a refusal, and asserts the message and that no refresh ran |
| The SDK has no tool allowlist, so `pi` cannot be made safe under full | met as a recorded limitation | `CreateThreadRequest` keys in `node_modules/@get-bb/plugin-sdk/bundled-types/bb-plugin-sdk.d.ts`: no tool list; only the ACP bridge protocol carries `disallowedTools` |
| `npm test` green | met | host-recorded `npm test`, exit 0, at `/home/deploy/repos/bb-plugin-stelow` HEAD `2443b6b5` |

The configuration-fragility paragraph is answered, not deferred. `generation_preset` is a
`FOREIGN KEY ... ON DELETE CASCADE` row (`server/preset-migrations.ts:225`), so deleting the preset
removes the designation silently. The failure path now distinguishes the two states: with a
designated preset the comment says to designate a different one; with none it says the band preset
ran because nothing is designated, and names the same action. Absence is reported, never refused —
absence is a designed state that usually works.

## 2. Implementation quality

| Issue | Severity | File |
|-------|----------|------|
| None found in the delivered changes | — | — |
| One extra blank line between two declarations | cosmetic | `server/preset-handler-assignments.ts` |

The two behavioural core pieces live in `lib/` with node tests, following the `inbox-events`
precedent: `lib/preset-provider-modes.mjs` decides disposable support from plain roster data, and
`lib/title-outcome.mjs` owns the comment grammar. The server and the panel ask the same module, so
the refusal copy cannot drift between the write boundary and the failure comment. The guard is
positive-knowledge only: `canHostDisposable` returns `null` for absent, unknown or undeclared
roster entries and every caller treats `null` as allowed, which keeps a host hiccup from making
the settings form unusable. `resolvePresetWriteId` was extracted from `upsertPreset` to stay inside
the function budget, and the two panel functions ratcheted their recorded ceilings down with it.

## 3. Invisible 20%

| Dimension | Status | Notes |
|-----------|--------|-------|
| Error handling | good | The thrown value is narrowed to a string, so a non-Error throw cannot break the record; the retry keeps the message of the attempt that decided the outcome |
| Observability | good | The reason travels in the same record as the outcome; the card comment names cause, preset, retry state and the next move |
| Security | good | No new write surface; the guard only refuses; the security scan is clean at HEAD |
| Input validation | good | Roster shapes are narrowed per field; capability lists are filtered to strings; unavailable providers are never recommended |

## 4. Edge cases

| Edge case | Status | Notes |
|-----------|--------|-------|
| Thrown message is empty or whitespace | handled | The comment says "the host gave no message" instead of trailing a colon |
| Thrown message is multi-line or very long | handled | Whitespace collapses, 300-char cap keeps the leading diagnosis, ellipsis marks the clip |
| First attempt times out, retry is refused | handled | The retry's message replaces the timeout's; asserted |
| Roster read throws or the SDK is unbound | handled | Designation is allowed, because a settings write must not fail on a hiccup |
| No installed provider can host a disposable | handled | Refusal says so and names no unavailable provider |
| Editing a non-designated `pi` preset | handled | Allowed; a worker preset legitimately wants `full` |
| Deleting the designated preset | reported | Cascade removes the designation; the comment's no-designation clause names the action |

## 5. Documentation and tests

| Item | Status |
|------|--------|
| `FEATURES.md` describes both behaviours | done, same commit |
| Old-wording documentation updated | checked: the only remaining quotes are dated card artifacts under `docs/runs`/`.stelow` |
| Tests are behavioural, not source regexes | done: outcome strings, RPC refusal shapes, a rendered panel |
| Red proof | recorded by verification: the host-message test goes red when `reasonClause` is emptied; the panel test was mutation-checked before being kept |

## Gap Registry

| Gap | Area | Impact | Resolution | Outcome |
|---|---|---|---|---|
| G1 | phase-band refusal | medium | fixed | `setPhaseBand` reads `assignmentRefusal`, so a refused band change now speaks |
| G2 | accessible names | medium | fixed | every select and phase row carries the label it renders; asserted over the rendered tree |
| G3 | panel test | medium | fixed | a render test resolves a refusal and asserts the message and the absence of a refresh |
| G4 | refusal placement | medium | documented (2027-02-28) | the message sits above the routing sections; a scrolled dialog can hide it |
| G5 | refusal announcement | medium | documented (2027-02-28) | the refusal shares the muted success line instead of `role="alert"` + destructive tone |
| G6 | refusal lifetime | low | documented (2027-02-28) | a later success does not retire the previous refusal |
| G7 | comment length | low | documented (2027-02-28) | 334–356 characters; the reason is capped, the boilerplate is long |
| G8 | tool allowlist | low | documented (2027-06-30) | the SDK spawn request exposes none, so `pi` stays unusable and there is no read-only lever to add |

## Lessons Learned

1. A `catch` that discards the error is a lie with good formatting: the recorded outcome was true
   ("spawn failed") while the accused cause was false (the preset, not the provider). Carry the
   host's words to the artifact that a human reads, not only to a log.
2. A setting is code. If a write can only produce a dead disposable, the write boundary is the
   right place to refuse, and the refusal must name a working value.
3. Refuse on positive knowledge only. An unreadable roster must allow the write; otherwise a host
   hiccup locks the settings form, and the guard becomes the incident.
4. "The handler returns `{ ok, error }`" is not the same as "the caller reads it". Three sibling
   write paths resolved a refusal into silence; two were found only by rendering the component.
5. When a plan asks for a capability the SDK does not expose, verify it in the SDK types and record
   the absence. Inventing a wrapper around a request field that does not exist is the expensive way
   to learn the same fact.

## Decision

Ship. Every acceptance criterion is met and guarded by a test that fails when the behaviour is
removed; the full suite and the security scan are green at `2443b6b5`. The five documented gaps are
UI refinements with owners and dates, plus one upstream capability that does not exist in this SDK
version. None of them changes what the card promised, and none is a new scope.
