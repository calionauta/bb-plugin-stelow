# Acceptance tests and a card's Definition of Done

`card_q4hdoz8s` asked the plugin to answer this in one place: **is a card's
Acceptance Tests its Definition of Done?** No. They are two different facts,
recorded by two different actors, and only one of them can stop a submit.

This page names, for every setting combination, what the submit path actually
does and the file and function that decides it. It is written from the code,
not from the About panel's copy — where the two disagreed, the code was fixed
and the disagreement is listed at the bottom.

## The two facts

| Fact | Written by | Can it block `done`? |
|---|---|---|
| **Frozen technical acceptance** — `baseline`, `test_map`, `red_proof`, `freeze_sha` in `.stelow/state/<card>/frozen-acceptance.json` | the worker, at scope close (methodology, not plugin code) | **Yes**, subject to the card's mode |
| **Human acceptance** — the Accept receipt on a finished card | the human, after Done | **Never** |

The second one is deliberately not a gate. `lib/card-acceptance.mjs` explains it
in its own docstring: acceptance is a receipt about a person, written when a
person writes it, and `ACCEPTABLE_STATUSES = ["completed"]` means it can only be
applied to a card that already reached Done. `components/detail/acceptance-row.tsx`
renders that receipt and its copy says it never blocks the workflow — that is
true, and it is why this page does not start there.

So: **Acceptance Tests are part of the Definition of Done, but a human's Accept
is not.** The Definition of Done a submit enforces is the frozen technical
snapshot plus the rest of the build gate chain.

## What each setting does

Two settings are in play, and they act at different moments. "Acceptance tests"
is `redFirst` (`components/creation/creation-settings.tsx`), whose only writer is
`server/runtime/workflow-seeding.ts` — it writes `red_first:` into the card's
`state.md`. "Pause for my review" writes `review_gates:`, and it is enforced
**before** submit, at stage advance, not at `done`.

The mode is resolved in exactly one place:
`lib/workflow-config.mjs#resolveRedFirstMode`, with the same precedence the
vendored helper applies at scope close — `STELOW_RED_FIRST` env override, then
the card's `red_first:`, then the quality default (experimental → advisory,
otherwise strict). `STELOW_FROZEN_GATES` stays a rollout kill-switch **on top
of** the mode: set to `0`/`off`/`false`/`no`, and nothing below runs at all.

### Acceptance tests, at submit

| Acceptance tests | What a build submit does | Decided by |
|---|---|---|
| **off** | **Not checked.** The snapshot is read and parsed, then the mode short-circuits before any fact is judged: nothing refused, nothing warned, the card completes on the rest of the chain. | `lib/build-gates.mjs#frozenAcceptanceOutcome` returns `{refusal: null, warning: null}` for `off`; the read happens first in `server/runtime/cli/cli-done-refusals.ts#frozenAcceptanceCheck` |
| **advisory** | **Warned.** All four facts are still checked; a finding is printed on stdout and recorded on the card as an advisory comment, and the card **completes**. | `frozenAcceptanceOutcome` → `{warning}`; `server/runtime/cli/cli-done-build.ts#doneBuild` prints it and calls `logCardComment` |
| **strict** | **Refused** on the first failing fact, in order: `MissingBaseline` → `UnmappedCriterion` → `NoRedProof` → `FrozenAcceptance`. Each refusal names its redirect. | `lib/audit-verification.mjs#frozenAcceptanceReadiness`, ordered; `frozenAcceptanceOutcome` → `{refusal}`; `server/runtime/cli/cli-done-refusals.ts#frozenAcceptanceCheck` |
| **absent** (`red_first:` not written) | Resolved by quality, never to `off`: production → **strict**, experimental → **advisory**. | `resolveRedFirstMode` |
| **unrecognised value** | Treated as **absent**, not as strict: the parser discards it and the quality default applies — production → **strict**, experimental → **advisory**. Never `off`, so a typo cannot switch the gate off by itself. | `parseWorkflowConfig` nulls an unrecognised `red_first:`, then `resolveRedFirstMode` falls through to quality — the same three-step precedence the vendored helper applies (`data/stelow:2371-2382`) |

A fifth state exists and is not a setting: **no snapshot file at all**. A card
that never froze has nothing to check, so it fails open and completes. That is
deliberate (old cards predate the freeze) and is why the gate is read-only when
the file is absent.

### Pause for my review, and where it actually stops you

This setting does **not** refuse anything at `done` on a build card. Checking
that is the point of this section, because the two settings are easy to confuse:
`reviewPolicyRefusal` — the function that pauses a submit — is called from
`server/runtime/cli/cli-done.ts` in `doneResearch` and `doneExplore` only. A
build card's submit never calls it.

Instead the review setting decides **which stages exist and which need a
person**, so it pauses you earlier, at stage advance:

| Review gates | What happens, and when | Decided by |
|---|---|---|
| gate stage, build card | **Paused** at that stage: the worker may not advance past it until a human approves (the methodology's `requires_approval: true` / `visual_review`). | `scripts/stelow` `do_advance` + the vendored `transitions.md` gate table; the plugin projects the same rule in `lib/workflow-moves.mjs` / `lib/review-gates.mjs` so the panel cannot offer a stage the helper refuses |
| stage skipped by the mode (e.g. `plan-gate` under Auto) | **Not paused** — the stage does not run. Entering it is refused with the redirect. | `do_advance`'s redirect check; `lib/stage-skips.mjs#skippedStages` |
| **auto**, build card, at submit | Nothing extra. The only review-shaped check is that the card reached `audit` and no scope is open. | `lib/completion.mjs#doneEligibility` |
| any gates, **research/explore** card, at submit | **Refused** until a passing review covers the artifact fingerprint — but only when the separate global **Independent review** setting (`deps.reviewPolicy().mode`) is `required`; a research card's gates never reach this check. | `server/runtime/cli/cli-done.ts` → `reviewPolicyRefusal` (`server/runtime/cli/cli-done-track.ts`), gated on `deps.reviewPolicy` and `deps.passingReviewCovers` |

Note that last row is **not** "Pause for my review" — that picker writes `review_gates:`
(`REVIEW_GATE_OPTIONS`), while `deps.reviewPolicy()` reads a **different, global**
fact: a singleton row (`review_policy WHERE id = 1`, `server/decision-store.ts#readReviewPolicy`)
holding only `off` or `required`. It has **no UI today** — the only writer is the
`setReviewPolicy` RPC (`server/decision-review-policy.ts`), and a missing row
degrades to `off`, so no board is ever blocked by an unreadable row. Its refusal
text ("Review policy is required: …") lives in
`server/runtime/cli/cli-done-track.ts#reviewPolicyRefusal`.

Do not confuse it with the control labelled "◎ Independent review" in
`components/settings/preset-manager-band-routing.tsx`: that one calls
`assignReviewPreset`, i.e. *which preset reviews artifacts* — a reviewer
identity, not a required/off gate. They are easy to conflate because both are
about review; of the three, "Pause for my review" is the per-card creation
setting, the `assignReviewPreset` picker is a global reviewer choice, and only
the `review_policy` row is a global on/off gate.

So the two card settings compose cleanly: "Pause for my review" decides whether
you are stopped **before** you finish; "Acceptance tests" decides what is
checked **when** you declare finished. Neither one can override the other.

## The difference between advisory and strict, in one line

**Strict refuses; advisory reports and completes.** Both check the same four
facts with the same ordered readiness predicate — the mode only decides what a
finding *means*, never what counts as a finding. If you want the check to
happen at all, advisory and strict are equally thorough; `off` is the only value
that skips it.

## Where the code disagreed with itself, and what was kept

Two contradictions, plus one duplicated reader. Each rule now has one owner.

**1. A passing run was accepted as red proof.**
`lib/audit-verification.mjs#checkFrozenRedProof` accepted any integer
`exit_code`, so `exit_code: 0` — a run that *passed* — satisfied the one check
that asks for an observed failure. **Kept: the stricter reading**, because the
vendored helper refuses `0` at scope close (`data/stelow:2389-2392`) and the
contract is explicit that red proof is the fail before the fix. The gate now
requires an integer `exit !== 0` (matching the helper exactly: not a bool, not
`0`) with its own redirect.

**The card hero disagreed too, and defended it.**
`components/detail/frozen-acceptance-row.mjs` mapped `exit_code: 0` to
`{tone: "green", glyph: "🔒"}`, and `tests/frozen-acceptance-ui.test.mjs` pinned
that mapping by name — a second reading of one fact, guarded by a test, one
commit after the gate stopped accepting `0`. Left alone, one snapshot would be
a refusal at `done` and a green locked badge on the hero.

Fixed in both places, because either one alone leaves the other reachable:
`frozenDetailView` — the only production path into the row — emits
`redProof: null` unless the proof passes `isCertifyingRedProof`, and the mapper
no longer re-spells the predicate at all: it **imports** `isCertifyingRedProof`
from `lib/`, so it cannot certify a passing run even when handed a raw snapshot
by a future caller. Its "green + 🔒" tone is gone; a proof that does not certify
renders as `missing` ("no red_proof"), which is what the gate calls it.
Absence stays absent rather than becoming a red badge: a missing proof is an
absent fact, never a failed one.

The row is therefore a **mirror of the gate's verdict**, not a second reading of
the snapshot — which is what it always claimed to be in its own header comment.

**2. The mode never reached the plugin gate.**
`frozenGatesEnabled` took no card and no mode — it was an env var only. A card
created with "Off" ("no acceptance-test gate") was still refused at `done`, and
`advisory` was indistinguishable from `strict`. The mode was already on the
card (`red_first:` in `state.md`, parsed by `parseWorkflowConfig`); nothing read
it. **Kept: the reading the setting promises** — off does not run the gate,
advisory warns, strict refuses — resolved by `resolveRedFirstMode` with the
helper's own precedence so scope close and submit cannot disagree.

**3. Two readers of one snapshot.**
`done` and `verify` each parsed `frozen-acceptance.json` and each decided what a
finding meant — two copies of one rule, and they had already drifted: `verify`
printed "done will refuse" unconditionally, so an advisory card was told a
submit would be refused that in fact warns and completes. `verify` now derives
its sentence from `frozenAcceptanceOutcome` — the very value `done` acts on —
saying "done will refuse" only when that outcome is a refusal and "advisory:
done will report this and complete" when it is a warning. Sharing the resolver
was not enough; sharing the outcome is what makes the two surfaces one rule.

Also asserted, because a resolver is only as good as its edges: the precedence
matches the helper's (env → `red_first:` → quality), a quality default never
resolves to `off`, an unrecognised declared value behaves as an absent one
(production → strict, experimental → advisory), and a typo can never reach
`off`. Those last two are pinned **through `parseWorkflowConfig`**, because that
parser is what turns a bad value into an absence — a test that fed the resolver
directly would assert the production default while the real path did something
else.

Covered by `tests/frozen-acceptance.test.mjs` (what the gate checks) and
`tests/frozen-acceptance-mode.test.mjs` (what the card's mode does with a
finding, and that `verify` says the same thing `done` does) — 31 tests in the
`test:frozen-acceptance` band (plus 6 in the UI band and 2 in the freeze
mirror). Each row below was re-measured on this tree by reverting exactly the
expression named, and the count is what the band actually reported — not an
estimate:

| Reverted expression | Band failures |
|---|---|
| `checkFrozenRedProof`: restored to the pre-ticket body `if (proof && Number.isInteger(exit) && command.trim() && excerpt.trim()) return null;` | 3 — red-proof unit, `done` green-snapshot refusal, hero/gate parity |
| `isCertifyingRedProof`: drops `exit !== 0` | 3 — the same three |
| `frozenAcceptanceOutcome`: ignores `mode` and always refuses | 5 — mode unit, `done` Off, `done` advisory, `verify` advisory sentence, `verify` Off |
| `frozenAcceptanceWarningText`: verdict hard-coded to "done will refuse" | 1 — `verify` advisory sentence |
| `frozenDetailView`: passes `redProof` through raw | 1 — hero/gate parity |
| `parseWorkflowConfig`: surfaces an unknown `red_first` as `strict` | 1 — parser absent-on-unknown |
| `frozenBadgeFor`: re-spells `exit_code` and locks `0` | 2 — both UI badge pins |

The counts differ per expression because the layers overlap on purpose: the
gate predicate, the hero normaliser and the badge mapper are three readers of
one fact, and a revert that breaks the fact itself fails all three. The first
two rows land on the same three tests because the caller is the only route into
the predicate — a looser revert that also drops the `command`/`excerpt`
requirement (`if (proof && Number.isInteger(exit)) return null;`) is a fourth
failure, the blank-excerpt case, and is not the pre-ticket code.

## What is methodology, not plugin code

The plugin can only enforce a snapshot that exists. **Who writes
`frozen-acceptance.json`, and when** is a methodology rule, and today nothing
does. The four facts do get written — but per scope, into
`scopes/<scope-id>.json` (`skills/stelow-workflow-tech-planning/references/tech-output.md`,
required one file per scope), and the plugin reads scope state from
`stelow.json` (`server/scopes.ts#loadCardScopes`), not from those files. No
reader joins the per-scope contracts into the aggregate snapshot the gate
reads, so on a real card the file is absent and the gate correctly fails open.

That gap, and the mode's canonical spelling upstream, are recorded in
`docs/stelow-upstream-ports.md` (#3 and #4) rather than patched around here:
`skills/` is synced from `calionauta/stelow` and a fix in this repo would be
overwritten.
