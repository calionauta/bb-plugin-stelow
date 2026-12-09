# UI review — the refusal that says why, and the preset that can never host a burst

Stage: verification · skill `stelow-workflow-testing-execution` (Phase 2 UI quality; Phase 1
not applicable — the surface is a settings dialog with three `<select>`s, no flow) · scope:
`components/settings/preset-manager-band-routing.tsx`, `components/settings/preset-manager-editor.tsx`,
`lib/preset-assignment.mjs`, and the copy the card receives (`lib/title-outcome.mjs`) ·
intent: bugfix · quality: production · review mode: Auto · checkout:
`fix/title-burst-spawn-why` at **b03acb86**, tree clean before and after.

Reviewed against what the card asked for, not the diff: *"A naming burst that cannot spawn
says why, and the generation preset refuses one that can never host it"* — with the human
boundary it sets: *"never a bare refusal"*.

Method, and its limits: the component was **rendered**, not grepped. I compiled
`PresetManagerDelegatedWork` with the repo's own rig (`tests/helpers/render-component.mjs`,
the same `loadComponent`/`walk` path `tests/preset-execution-picker.test.mjs` uses) and drove
the Generation select's `onChange` with a stub rpc that resolves the real 198-character
refusal. Numbers below are from that run, from the pure modules called directly, or from
Tailwind's own scale (root 16 px). **No browser geometry and no contrast ratio are
measured**: the dialog is a live BB surface, and the host supplies `--muted-foreground`,
`--background` and `--foreground` at runtime. Where a claim is structural instead of
measured, it says so.

Verification runs done for this review: `npm run test:preset-ui`, `npm run test:draft` and
`npm run test:presets` — all exited 0 (the tail of each chain reports 0 failures; `test:draft`'s
last suite reports 20/20). `npm test` itself is the CI gate and was not re-run here.

---

## 1. 🎯 Executive summary

**The mechanism works and the copy is the best part of the change.** A refused
`assignGenerationPreset` resolves `{ ok: false, error }`; the panel now reads it, hands the
host's own words to the message slot, and **does not** refresh the designations — so the
select reverts instead of lying. Rendered proof, from the rig:

```
rpc calls : [{"method":"assignGenerationPreset","payload":{"presetId":"pi-preset"}}]
events    : [["onBusyChange",true],
             ["onMessage","Provider \"pi\" declares only \"full\", and a card-title burst is a
               disposable: it never spawns with full permission. Choose a provider that offers
               accept-edits or auto: acp-pi-acp, acp-opencode, codex."],
             ["onBusyChange",false]]          // no onChanged, no onGenerationChange
selects   : 3, aria-labels [null, null, "Artifact reviewer preset"]
```

Four gaps sit next to it, and one of them is the same defect class the ticket just fixed,
still standing one function above:

- **The sibling write path is still silent.** `setBandPreset` also resolves
  `{ ok: false, error }` (`server/preset-handler-assignments.ts:71-88`, contract
  `server/platform-rpc-contract.ts:132`), and `setBand` (`…band-routing.tsx:186-198`) still
  does `.then(() => { onChanged(); … })` — discarding it. Change a phase band to a preset the
  server rejects and the select silently snaps back, exactly as the generation select did
  before this commit. `assignmentRefusal` is already imported in that file.
- **The refusal is rendered where the person is probably not looking.** The message slot is
  in the editor, which `PresetManagerDialog` renders **above** both disclosure sections; the
  control that caused it is in "Delegated work", the last section. The slot's whole purpose
  is "the refusal reaches the person who made the write", and it is one scroll away from it.
- **It is styled as a receipt, not as a refusal.** `role="status"` + `text-muted-foreground`
  (`preset-manager-editor.tsx:50`) is the same slot and the same tone that says "Saved
  Default." Three sibling panels render write errors as `text-destructive` + `role="alert"`
  (`about-panel.tsx:188`, `ui-design-mcp-card.tsx:130`, `workflow-dependency-card.tsx:83`),
  and two more use `text-destructive` without the role (`decision-router-row.tsx:241`,
  `preset-assign-dialog.tsx:246`).
- **Two of the three selects have no accessible name.** Only the reviewer select passes
  `ariaLabel`; there is no `<label>`, `htmlFor` or `aria-labelledby` anywhere in the file, so
  Reliable and Generation render as unnamed comboboxes. The message then says "generation
  preset" to a screen-reader user who was never told which control that is.

And the refusal **outlives the fix**: nothing on the assignment path clears it, so after
picking a working preset the grey line still reports the old refusal, which is precisely the
"dialog that opens showing yesterday's error" the form state hook documents it avoids.

```
**Accessibility:** 2/4 — the refusal is announced (politely) and no state lies, but two of
        three selects are unnamed, the refusal lands off-view from its control, and the
        target is h-9 (36 px, below the 44 px rule).
**Design Quality:** 2/4 — copy is actionable and honest, the select reverts; but a refusal
        reads like a success receipt, one sibling write path is still silent, and the
        message is never retired.
**Overall:** 4/8 — no data or state defect; four small, local fixes, all in the two files
        this commit already touches.
```

## 2. 🚨 Critical issues (blocking)

None. Nothing destroys state, no refusal is misreported as success, and the refused
designation is genuinely not stored (probe: `onChanged` is not called, the select's value
prop is unchanged).

## 3. 🤔 Important issues

### 3.1 `setBandPreset` refusals are still discarded — the bug shape this ticket fixed

`setBandPreset` returns `{ ok: boolean, error: string | null }` and refuses two real states:
`Unknown band: <band>` and `presetNotFound`. `PresetManagerBandRouting.setBand`
(`components/settings/preset-manager-band-routing.tsx:186-198`) treats any resolution as
success: it refreshes and re-reads the bands, so the select silently reverts with **no
message at all** — the exact symptom the `assignmentRefusal` docstring was written to end
("A panel that only has a `.catch` therefore shows nothing when a write is refused").

Why it is in scope: the file is touched by this commit, the helper is imported one function
below, and the ticket's own words are "A panel that only has a `.catch` shows nothing when a
write is refused". Leaving one of two sibling writes on the old pattern makes the fix look
complete when it is half-applied.

Fix (one line, uses what is already imported):

```ts
.then((result) => {
  const refusal = assignmentRefusal(result);
  if (refusal.failed) return actions.onMessage(refusal.message);
  …existing refresh…
})
```

### 3.2 The refusal renders above the sections, not next to the control

Composition (`preset-manager-shell.tsx`): `DialogContent` → `PresetManagerEditorSlot`
(list + `message` line) → `DeleteConfirm` → `RoutingSections` → `ApiSections`. The Generation
select lives inside the second `DisclosureSection` of `RoutingSections`.

So on any viewport where the dialog scrolls (it is `overflow-y-auto
sm:max-h-[calc(100dvh-1rem)]`, and `fullscreenOnMobile`), the refusal is inserted **above the
reader's scroll position**. Browsers anchor scroll to the visible content, which means the
realistic outcome is: the select snaps back and nothing visible changes. On mobile — the case
the slot was never designed for — the distance is the whole preset list plus the band
section.

The house already has the answer it uses for the form: `formRef.current?.scrollIntoView({
block: "nearest" })` in `preset-manager-editor-slot.tsx` when the form opens. Same move on a
ref to the message line, keyed on the message changing, would cost three lines.

Structural claim, not measured: I did not render the dialog in a browser, so the exact pixel
offset is not quoted.

### 3.3 A refusal wears the success receipt's clothes

`preset-manager-editor.tsx:49-53`:

```tsx
{props.message && !props.formOpen
  ? <p role="status" className="mt-2 text-xs text-muted-foreground">{props.message}</p>
  : null}
```

Two consumers share one string field: `Saved Default.` / `Removed X.` / `X is now the
default.` and now refusals up to 198 characters. Consequences:

- **Tone:** a refusal and a success are the same size, weight and colour. The reader who
  just did a thing that failed sees a grey footnote.
- **Announcement:** `role="status"` is polite, and the node is *inserted with* its text.
  Screen readers frequently drop a live region that did not exist before its content; the
  repo's own error convention (`role="alert"`) is announced on insertion, and that is what
  five write-error panels in `components/settings/` do.

Minimal fix that keeps the single slot: carry a tone with the message (`{ text, tone }`, or a
second `error` field beside `message`), render `tone === "error"` as
`text-destructive` + `role="alert"`. The crud hook already distinguishes the two cases; it
just flattens them into one string.

### 3.4 Two of the three selects have no accessible name

`PresetSelect` takes `ariaLabel?` and passes it straight to `aria-label`
(`preset-manager-band-routing.tsx:85`). The reviewer row supplies one (`:352`); Reliable and
Generation do not, and the visible `✓ Reliable` / `⚡ Generation` spans are siblings, not
`<label>`s — there is no `htmlFor` or `aria-labelledby` in the file (grep: 0 hits). The
rendered tree confirms it: `aria-labels: [null, null, "Artifact reviewer preset"]`.

WCAG 4.1.2/1.3.1: a form control with no accessible name. It also makes 3.3 worse — the
message names "generation preset" and the reader has no control with that name. Fix: pass
`ariaLabel="Reliable preset"` / `"Generation preset"` (the reviewer row already sets the
precedent), or wrap both rows' spans as `<label htmlFor>`.

Pre-existing, but the change makes the unnamed control load-bearing for a refusal, and the
file is open.

## 4. 🔎 Minor

### 4.1 The refusal is never retired

`savePreset` and `runPresetAction` both `setMessage(null)` before writing
(`preset-manager-crud.ts:117`, `:180`); `usePresetFormState` clears it on open and on
`startEdit`/`startNew`. The assignment path clears nothing — not on attempt, not on success.
So after reading `Provider "pi" declares only "full"…`, picking a working preset leaves the
refusal standing under a now-correct configuration, until a save/delete/set-default or a
dialog reopen. One `onMessage(null)`-style clear at the start of `assignDelegatedPreset`
restores parity with the other three writers.

### 4.2 Nothing tests that the panel shows the refusal

`tests/preset-ui.test.mjs` tests `assignmentRefusal` and `runPresetAssignment` — both pure —
and the file carries no source pin for the component. The behaviour that shipped (call
`onMessage` with the server text, do **not** call `onChanged`) is asserted nowhere, so a
one-line regression (`result` discarded again) goes green. The rig makes this cheap: the
probe that produced §1's transcript is ~30 lines of `loadComponent` + `walk`, and
`tests/rendered-ui-audit.test.mjs` shows `@testing-library/react` + axe are already available for
the announcement/name question. Repo rule is explicit: *a UI rule with no test is not a
rule.*

### 4.3 The card comment grew 2–4× without losing its boilerplate

Measured through `titleOutcomeComment`:

| Case | Length |
|---|---|
| `spawn_failed`, designated preset, host reason | **334** chars |
| `spawn_failed`, no designation (band fallback) | **356** chars |
| `spawn_failed`, 300-char capped reason | **569** chars |
| `timed_out` (for contrast) | ~150 chars |

The single sentence carries four jobs and ends with the generic
`Rename inline from the card header if you want a name now.` after a full diagnosis plus a
Settings instruction. Also visible in the generated text:

- `refused: HTTP 400: …` — two colons meeting at the seam (`spawnFailedLine` + the host
  message). `refused — HTTP 400: …` or quoting the host line reads cleaner.
- `did not start on the Default (generation preset unset) preset` — the source clause reads
  as a trailing adjective on the word "preset".
- `No retry applies to this cause.` stays, correctly, but is now sandwiched between two long
  clauses.

Not blocking: a trail comment is read once, on a failure. Worth one copy pass, in the same
file already open.

### 4.4 The select offers presets that are guaranteed to be refused

The list is unfiltered, so `pi`-only presets are selectable and the refusal arrives one round
trip later. That is the deliberate scope decision (refuse at the write boundary, name
providers); noting only that the option label is the preset's name, which need not mention the
provider, so the reader cannot predict the refusal. Revisit trigger: if the roster check is
ever pushed to `listPresets`, the option can carry its provider's modes and be disabled.

### 4.5 Touch target is 36 px

`className="cursor-pointer h-9 …"` (`…band-routing.tsx:86`) → 2.25 rem = 36 px, under the
`min-h-11` (44 px) rule AGENTS.md states for clickable controls (the rule is stated, not
tested — its own known debt). Pre-existing; listed because this change makes these selects the
controls a person must hit to recover from a refusal.

## 5. What the change gets right (so it is not re-litigated)

- Refusal is honest: `{ ok: false }` is not read as success, no refresh on refusal, the select
  reverts to the stored value rather than showing the refused one.
- The message is the server's own sentence, which names the provider, what it declared, and at
  least one provider that works (198 chars measured) — or says the burst is impossible when
  none does (131 chars). No bare refusal anywhere in the two paths.
- `assignmentRefusal` degrades sanely: empty error → `The assignment was refused.`;
  `undefined` → not a refusal (deliberate, tested).
- The guard is silent when the roster is unreadable, so a host hiccup cannot block a settings
  write — the burst then fails later with the now-verbatim host message.
- `FEATURES.md` documents both the comment change and the refusal, including the panel path.

## 6. Final checklist

- [x] Rendered, not only read — the component was driven with the real refusal payload.
- [ ] Refusal reaches the person who made the write **at the control they touched** — §3.2/§3.3.
- [ ] Every changed write path reports its refusal — §3.1 (`setBandPreset` does not).
- [x] No false success / no silent state change on refusal.
- [ ] Named controls — §3.4.
- [ ] UI behaviour covered by a test — §4.2.
- [x] Copy is actionable and names the door; documented in `FEATURES.md`.
- [x] Related suites green: `test:preset-ui`, `test:draft`, `test:presets`.

Verdict: **needs a small follow-up in the same card** — §3.1 is one line, §3.2 three, §3.3 a
tone field, §3.4 two props. None of them reopen the design; all live in the two files this
commit already touches.

## Hand-off

```
stage          : verification
description    : Verification. Run full test suite, code review, UI audit, browser testing.
status         : partial
artifacts      : .stelow/2026-12-08/sw-card_lm4w5mi0/runs/exec_o7w8k3qu/verification/ui-review.md
next-candidate : none — this artifact is one verification task; the recipe decides the stage exit
gate           : none
rework-on      : execution
```
