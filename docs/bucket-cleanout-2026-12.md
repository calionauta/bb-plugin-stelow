# Bucket cleanout — the five stamped UI reports, checked against master (2026-12)

Five cards sat in Bucket reporting a UI defect, all written between
2026-09-29 and 2026-09-30, and all stamped. Master has moved a long way since —
`c6b3df78` is the tip this record was checked against — so no card was
implemented from its own text. Each one was reproduced against this checkout
first, and only what still reproduced got code.

**Read the verdicts as four different things:**

- `fixed here` — the defect reproduced on master, and this branch answers it.
- `already fixed` — the code that answers it is on master; no behaviour changed.
- `still broken, not fixed` — reproduces, and is out of the defect's own scope.
- `not reproducible` — the behaviour described never existed as described.

Each `fixed here` row carries a test that fails on the commit before the fix —
that was verified by stashing the fix and re-running, not assumed. The office
of the check is `npm run typecheck` plus the named test file; the whole suite
runs in the pull request's CI.

## The five cards

| Card | Title | Verdict | Code that covers it | How it was checked |
|---|---|---|---|---|
| `card_1e84iyjs` | On cards the Shared files section has problems (chevron, repeated message) | `fixed here` | `components/detail/file-occupancy.tsx` (`SharedFileLines`), sentence kept in `lib/shared-checkout-exposure.mjs`; `tests/shared-files-verdict-once.test.mjs` | Reproduced by rendering the real component with a `no-threads` report: it printed `NO_OTHERS` ("No other card holds these files.") and the verdict ("No other agent is working in this checkout.") together. The test asserts exactly one of the two survives, in both directions. |
| `card_9wuyvea1` | Generating questions on a card has problems (three notifications, unreadable batch submit) | `already fixed` | `lib/inbox-events.mjs` (`questionSyncKeys`, one key per interaction); `components/conversation/batch-answer-body.tsx` (`SubmitButton`) | Reproduced both halves against the real functions: a `syncQuestionInboxEvents` call carrying one interaction id and three questions mints **one** row (`question:<card>:<interaction>`, `question_count = 3`) — which is the reported case, since a batched CLI ask is a single `requestInput` interaction — and a mounted `BatchFooter` offers Submit at index 0, 1 and 2 once every question is answered. |
| `card_ia2fet0x` | Change preset on a Bucket card shows providers and models, not my saved presets | `fixed here` | `components/settings/preset-assign-options.tsx` (`SavedPresetOptions`, `CustomPresetOption`); `tests/preset-assign-order.test.mjs` | Reproduced by rendering the real options tree: the saved preset was third, under a Custom row that carried a live provider+model picker, with the whole catalog below it — inside a list that scrolls at 16rem. The test asserts the presets lead and the catalog only appears once Custom is chosen. |
| `card_vnpua298` | Manage agent presets modal: form shows before New preset, stays open after save, Close closes the manager | `fixed here` (one of the four claims was already correct) | `components/settings/preset-manager-form.tsx` (absent until opened), `preset-manager-form-state.ts` (`closeForm`), `preset-manager-crud.ts` (collapse on a successful save), `preset-manager-editor-slot.tsx` (which callback Close reaches); `tests/preset-manager-editor.test.mjs` | Each of the four claims read against the code and confirmed by rendering: the editor rendered unconditionally, `onClose` was wired to the dialog's `onOpenChange(false)`, and a save never touched the form. The Edit-reuses-one-editor claim was the single one that was already correct, and it is pinned as the calibration so the fix cannot pass by deleting the editor. |
| `card_8riyrdds` | Execution runs: Open seems to do nothing, and what is this section for? | `already fixed` | `lib/execution-deep-link.mjs` (`executionRunFocus`, `executionRunRowId`), `components/detail/use-execution-runs.ts` (`useRunFocus`), `components/detail/execution-runs-section.tsx` (subheading "what each run did", row ring) | The reported invisible Open was fixed on 2026-09-27 by `186e7447` (#142): the scroll asked for `block: "nearest"` (defined to move nothing when the target is on screen) and the focus suppressed the only other scroll, while the row borrowed the deep link's focus id. Master centres on the target and rings the row; `tests/execution-run-focus-target.test.mjs` models a landing for every run state. |

## What each row leaves behind

- `card_1e84iyjs` — the chevron half was already fixed when the card was
  written: the section renders through `DisclosureSection`. Only the repetition
  reproduced. The sentence stays in `lib/shared-checkout-exposure.mjs`, beside
  the reasons it maps, because the component's own comment says the two must
  not drift; the extra line now speaks only **before** the check, when it is
  the entire answer.
- `card_ia2fet0x` — the report hedged ("maybe I did not find them"), and it was
  right to. The presets were present, third, below a picker nobody had asked
  for. The fix moves Custom below the presets and gives the provider catalog
  Custom's own door; nothing was restructured beyond the order and the
  disclosure, which is what the defect was.
- `card_vnpua298` — of the four claims, one was already correct: Edit already
  reused and retitled the same editor, and that is pinned rather than changed.
  The other three reproduced, and two of them share a root cause: the form was
  always rendered (so it preceded New preset, and a collapsed edit left a box
  still titled "Edit Default"), and its Close was the dialog's own
  `onOpenChange(false)` rather than the editor's. The third was the save: it
  never collapsed the editor at all.
- `card_8riyrdds` — nothing to do, and nothing invented. The "what is this
  section for" half is answered by the section's subheading and by §6 of
  `FEATURES.md`'s run narrative, not by a new surface.

## Where the reports were wrong about their own defect

Both `card_1e84iyjs` and `card_9wuyvea1` describe a state that had already been
changed by the time the card was written — the chevron and the notification
batching respectively. Both cards were written on 2026-09-30 (`created_at` in
the plugin's `cards` table). The chevron was adopted on 2026-09-29 (`efa67554`,
#190); the batching keys arrived on 2026-09-10, 20 days before the cards:
`124e4c54` (`fix(inbox): stabilize pending question alerts`) introduced
`questionInboxDedupeKey` and the per-interaction keys in `syncQuestionInboxEvents`,
which is what makes the reported "three notifications" not reproduce.

`767a62a5` (2026-10-04, #318) is *later* than the cards and is not evidence
about them: it refactored those same keys into `questionSyncKeys` and added the
expired-batch collapse — a different change that a stale card could not have
been reporting. Naming it here refuted the paragraph it was meant to support.

Either way the argument holds for checking each report against master rather than
implementing it: both had already been fixed, and one of the two fixes predates
the report by three weeks.
