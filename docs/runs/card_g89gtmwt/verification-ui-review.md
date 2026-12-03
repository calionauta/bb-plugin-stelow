# UI review — Slice A: Settled decisions view (post-rework re-review)

Stage: verification · skill `stelow-workflow-testing-execution` (Phase 2 UI quality; Phase 1
substituted because the surface is a closed disclosure, not a flow) · scope: `panel`
(`components/detail/settled-decisions-section.tsx`, `components/disclosure.tsx`,
`lib/settled-decisions-presentation.mjs`) · intent: feature · quality: production ·
review mode: Product Spec + Interface + Scopes · checkout: `feat/settled-decisions-view` at
**75a56c31**, tree clean before and after this review.

Read before reviewing: `plans/spec-product_v3.md` (AC-1…27, DoD, Risks), `interfaces/selected-interface.md`
(pick **H**, the person's answer of 2026-11-23), `interfaces/breadboard.json` (U1–U8, S1–S3), decision
receipt `dec_dpprl8fv` (selection, `scopeIds: ["panel"]`, approved by `human`), and the prior review of
this surface (`runs/exec_85v2xxj1/verification/ui-review.md`, at 157d94fa). The review is of that
decision, not of a preference I would have made: where H and the code differ, the difference is the
finding; where the code is right and H was silent, the code stands.

Method, and its limits: the DOM under review is the **real component**, captured through the repo's
own rig (`tests/helpers/settled-section-harness.mjs`) at 75a56c31 and rendered in headless Chromium
1248 against the built `dist/app.css`, with the host's Tailwind preflight supplied in `@layer base` so
the plugin's `@layer utilities` keep their cascade order. Geometry below is measured, not read off a
class list. The stylesheet was built 27 minutes before 75a56c31, but every utility the new markup
uses (`flex`, `flex-wrap`, `items-center`, `gap-x-2`, `text-foreground`) is present in it — verified
by grep — so the render is faithful for these measurements. The host's colour tokens (`--primary`,
`--foreground`, `--muted-foreground`, `--border`) are not defined in this repo or in `dist/app.css`,
so colours resolve to inherited black here and **no contrast ratio is measured from this page**; the
one contrast claim below rests on this repository's own recorded measurement, quoted with its source.
`git status --porcelain` is empty before and after.

---

## 1. 🎯 Executive summary

**No blocking defect.** Both items the last review marked P1/P2 are fixed and survive measurement:
the per-row `Source` control now wears `text-foreground` instead of `text-primary` (and a test pins it),
and the summary hint keeps `ml-auto` instead of `basis-full`, so at desktop widths the count sits on
the title row again rather than on a stranded second line. The two subtitles that had lost the
"uncommitted records are not shown" clause (branch view and recorded commit) now carry it, and the
receipts disclaimer reached the subtitle AC-24 names. The two-line row H pinned is back at every
width at or above ~400 px: title, then the mono meta line with `Source` inline.

What remains is narrow and mechanical, plus one cost the fix itself bought:

- At **≤ ~290 px** the capped-state hint (243 px, `shrink-0`) is wider than the summary's content box
  and paints **9 px outside it at 280 px** (29 px at 260, 49 px at 240). Every other state and every
  width from 300 to 900 px is clean.
- AC-24's "receipts are not counted here" clause exists in the **live-read** subtitle only; the branch
  view and the recorded-commit fallback still omit it, which is where R7/R3 say a reader is most
  likely to compare the two counters.
- The receipts clause lengthened the subtitle from ~63 to ~100 characters, so the closed header is
  two lines at 520 px and four lines at 280 px. That is a real density cost on the closed card; the
  copy can keep both ACs and be ~40% shorter.

```
**Accessibility:** 3/4 — 44 px targets, a named control per row, a live region that exists before
        its text, honest states, no overflow at 300–900 px; the AA token fix is applied and pinned,
        but the live ratio cannot be measured from this checkout (host tokens).
**Design Quality:** 3/4 — the count, span, refusals and commit are honest and scannable, and rows
        are two-line again at ≥400 px; the closed header pays 1–3 extra lines for the receipts
        clause, and a capped corpus overflows a ≤290 px summary by 9–49 px.
**Overall:** 6/8 — no blocking defect; two P2 refinements (one class, two strings) and two P3 notes.
```

## 2. 🚨 Critical issues (blocking)

None. Every acceptance criterion observable in a rendered state holds at 75a56c31:

| AC | What was measured at 75a56c31 |
|---|---|
| 8 / 15 | `empty` renders **`0 settled`** with "No settled decision is committed for this project."; the number is present, so absence is stated, not implied |
| 9 / 15 | `unreadable(timeout)` renders **no number** (the live region is an empty 0×0 span) and the cause's copy line; it is not pixel-identical to `empty` |
| 10 / 15 | `refused` renders one amber refusal row above the list, and the hint reads **`0 settled · 1 refused`** with only the suffix amber |
| 11 | live read: `Read at 5f4d0c1a2b3e · uncommitted records are not shown · receipts are not counted here` |
| 12 | recorded fallback: `Recorded commit 5f4d0c1a2b3e · this card's checkout is gone · uncommitted records are not shown` |
| 13 | branch view: `Branch view · read at 5f4d0c1a2b3e · card recorded 0a1b2c3d4e5f · uncommitted records are not shown` |
| 14 | reopening re-reads; covered by the rendered suite, not re-driven by hand here |
| 20 | capped corpus: hint `28 settled over 3 weeks · showing 25`, exactly 25 rows, remainder line `3 more in docs/settled — this section shows the newest 25.` |
| 24 | the X-ray meta line now reads `Decision receipts: N` (`components/detail/scope-xray.tsx:78`), so the two counters are named apart on the closed card |
| 26 | the row control measures **46 × 44 px**, is `cursor-pointer`, and the file uses only named steps (`TEXT_BODY`, `TEXT_META`) |

The section starts closed (the captured `<details>` has no `open`), refusals sit above the list, and
the panel renders only the records the read returns — it adds none of its own, so a superseded record
cannot reappear here (the absence proof lives in the reader/tests lane).

## 3. 🤔 Important issues (refinement)

### P2-1 — The capped hint overflows the summary below ~300 px

`[design / layout]` `[measured]`

- **What:** the summary hint is `shrink-0` with a **243 px** max-content width
  (`28 settled over 3 weeks · showing 25`). After 75a56c31 removed `basis-full`, the hint keeps its
  one-line width and is only moved to its own row by `flex-wrap`; a row cannot be narrower than
  `shrink-0`, so below ~290 px it paints outside the section:

  | Panel width | Section overflow-x | Hint width | Hint position |
  |---|---|---|---|
  | 240 px | **49 px** | 243 px | own row, x = 29, right = 272 |
  | 260 px | **29 px** | 243 px | own row, x = 29, right = 272 |
  | 280 px | **9 px** | 243 px | own row, x = 29, right = 272 |
  | 300 px | 0 | 243 px | own row, fits |
  | 900 px | 0 | 243 px | same row as the title, right-aligned at x = 628 |

  The offenders are exactly the hint span and its inner live-region span; no other element paints
  outside. All other states are clean at 280 px (`2 settled over 1 week` is 141 px; `0 settled · 1
  refused` is 131 px; `unreadable` has no hint text).
- **Why it matters:** this is the only corpus state where the closed card can scroll horizontally,
  and it is the state a project with more than 25 decisions will be in permanently.
- **Recommendation (one class, no new surface):** when `wrap` is set, let the hint shrink and wrap
  its text instead of holding max-content — e.g. drop `shrink-0` in favour of `min-w-0 max-w-full`
  for that branch, or force `basis-full` under a panel-width media query if the two-line hint is
  preferred. `components/disclosure.tsx` has one caller passing `wrap`
  (`settled-decisions-section.tsx:165`), so the blast radius is this section.

### P2-2 — AC-24's receipts clause is missing from the branch and recorded subtitles

`[spec]` `[measured]`

- **What:** AC-24 says the section's subtitle states that receipts are not counted there. Only the
  plain live-read subtitle says it (`lib/settled-decisions-presentation.mjs:87-104`). Measured closed
  summaries:
  - live: `Read at 5f4d0c1a2b3e · uncommitted records are not shown · receipts are not counted here`
  - recorded: `Recorded commit 5f4d0c1a2b3e · this card's checkout is gone · uncommitted records are not shown`
  - branch: `Branch view · read at 5f4d0c1a2b3e · card recorded 0a1b2c3d4e5f · uncommitted records are not shown`
- **Why it matters:** the comment above the clause says the disambiguation has to be visible while the
  section is closed, because the X-ray's number sits on the same card. A discarded workspace (R7) and
  a branch read (R3) are exactly the snapshots where a reader is most likely to conflate the two
  counters, and those are the two states that drop the sentence. The X-ray rename mitigates it, but
  the AC is stated per-subtitle and the two states do not satisfy it as written.
- **Recommendation:** append `· receipts are not counted here` to both strings, or build all three
  from one base sentence plus the state prefix. Two tests already match the branch/recorded strings,
  so the change is one edit plus the pinned strings.

## 4. 🔎 Minor / notes

- **P3 — the closed header got taller for the receipts clause.** With three clauses the subtitle is
  ~100 characters. Measured closed summary height for the populated state: **66 px at 900**, 83 px at
  700, **127 px at 520**, 127 px at 400/360, **147 px at 320**, **167 px at 280** (subtitle lines:
  1 / 1 / 2 / 2 / 2 / 3 / 4). At 520 px the header is two subtitle lines where the interface's
  "count + span + commit" shape fitted on one. Both ACs can be kept with shorter copy — e.g.
  `Read at <sha> · committed only · receipts not counted here` (~66 chars) — but AC-11's phrase is
  currently pinned, so this is a copy decision for the author, not a defect. Not blocking.
- **P3 — `FEATURES.md` does not list the new subtitle clause.** The Settled decisions entry
  enumerates the subtitle's jobs ("names the commit read, says uncommitted records are not shown,
  labels a branch view…") but not "receipts are not counted here"; the receipts paragraph explains the
  rename, not the subtitle sentence. One phrase restores the description to what the UI now says.
- **P4 — the `<Button>` props are mis-indented** inside `DecisionRow` after the edit (props sit at the
  same column as the opening tag). No user impact; `quality:shape`/lint do not flag indentation.
- **Not a finding, recorded so it is not re-opened:** at 280–320 px the mono meta line and `Source`
  still wrap to separate lines (row height 182–203 px), so H's strictly two-line row is met at ≥400 px
  but not on the narrowest panel. A 44 px target plus a 46 px control cannot share a 164 px line; the
  alternative is a smaller target, which AC-26 forbids. The current wrap is the honest ceiling.

## 5. What was run

| Check | Result |
|---|---|
| `npm run test:settled-section` (18 section + panel + a11y) | **29/29 pass**, 0 fail (run this session at 75a56c31) |
| axe (WCAG 2.0/2.1/2.2 A/AA) over the rendered section, closed and open | 0 violations; contrast is not measurable in the stylesheet-less DOM and is covered by the repo's token record instead |
| rendered geometry at 240/260/280/300/320/360/400/520/700/900 px | measured table above; no overflow in any state at ≥300 px, and none in any state at 280 px except capped |
| row control | 46 × 44 px, 12 px, `text-foreground`, `cursor-pointer`; `aria-expanded` + `aria-label="Source for <title>"` present |
| states captured | populated (2 rows), capped (25 + remainder), branch view, recorded fallback, refused, empty, unreadable |
| surface checks (context) | section registered in `SECTION_FILES` and the unearned list (`tests/card-surface-consistency.test.mjs:55,119`); starts closed; uses `SECTION_SURFACE` via `DisclosureSection` |

## 6. Verdict

**PASS WITH REFINEMENTS — rework on `execution`; the gate is not blocked.**

The surface now does what the slice promised and what H pinned: the commit is on every row, the
active count is corpus-wide and honest in all four states, refusals are visible rows with doors, and
the AA token regression is gone and guarded. Two P2 items are small and local — let the capped hint
wrap at ≤290 px, and carry AC-24's sentence into the branch and recorded subtitles. Neither adds a
surface; both are one-class/one-string edits, and P3-1's copy tightening can ride in the same pass.
