# Audit — Bucket gallery placement and header toolbar

Card: `sw-card_mra4oo8s` · Workflow: the-bucket-gallery-still-reads-centred-and-its-hea · Stage: audit
Spec: `plans/spec-product_v2.md` · Execution critique: `runs/exec_xq4lzq8l/audit/report.md`

## Acceptance criteria

| # | Criterion | Verdict |
|---|---|---|
| 1 | First tile of a non-empty Bucket sits at the top-left of the surface, at one card and at twenty, in a wide and a narrow window | Pass structurally — the element that placed the tile row was `DialogContent`'s `grid` with auto rows and the CSS default `align-content: normal` (which resolves to `stretch` at a fixed height). It now carries `content-start` in all three branches; the gallery's own className names it too. No spacer or negative margin. A live browser look at 1280px and 390px is owed by the owner (no browser/driver on this host) and is recorded as documented debt. |
| 2 | Header reads as a toolbar: title block, then controls on one alignment; both controls the same component family | Pass — title block, then one `role="group" aria-label="Bucket controls"` band on `SECTION_SURFACE`; the sort select and the Check button are inside it at `items-end`, one density. The select imports `CONTROL_PERIMETER` from `ui/button.tsx` (the outline variant's own perimeter), so the family is shared code, not a re-spelling. Verified by `tests/bucket-gallery-toolbar.test.mjs`. |
| 3 | Keyboard and screen-reader behaviour of the sort control unchanged or better | Pass — it is still a native `<select>` inside a `<label>` whose visible text is "Sort"; four options unchanged; one tab stop; decorative `ChevronDown` is `aria-hidden` and `pointer-events-none`; focus ring matches the Button. |
| 4 | FEATURES.md updated with what the Bucket surface now is | Pass — the Bucket entry records top-left placement, `content-start` on all three branches, the control band, the painted select and the empty-Bucket behaviour; the two cross-references were updated in the same commit. |

Plan scopes S1–S6 are all complete; the execution critique records six of six with
no escalated gap (four documented gaps, each with a named owner).

## Verification

- The cause of the centring was measured, not inferred: the dialog content grid's
  auto rows stretched into the fixed `md:h-[80dvh]` height. The fix is at that
  primitive (`components/ui/dialog.tsx`), so every fixed-height dialog packs its
  rows at the top; content-height dialogs are unaffected and
  `artifact-viewer-dialog` overrides `display: flex`, where the property is inert.
- Header: `components/board/bucket-gallery-header.tsx` owns the title block, the
  band and one merged caption (hint verbatim, then `triageRunLine` verbatim). The
  band renders only when `sortable && !empty`; an empty Bucket shows no band.
- New rendered-tree pin `tests/bucket-gallery-toolbar.test.mjs` asks the rendered
  tree (shared fixture `tests/helpers/bucket-gallery.mjs`) and fails if the check
  leaves the band or the labelled select leaves the header. It was red-proofed
  against base `14265e60`: two of three cases fail without the fix. The third
  asserts the absence of a band for an empty Bucket.
- `tests/bucket-topology.test.mjs` pins `content-start` in all three
  `DialogContent` branches. `card-design-tokens`, `card-surface-consistency`,
  `card-information-hierarchy` and `inbox-row-layout` guards are green.
- No browser, driver or screenshot tool exists on this host, so geometry,
  contrast and dark mode were argued from the cascade and the rendered tree,
  never measured live. This is the one accepted gap.

## Tests

Exact host-run command and result, recorded by `bb stelow verify --tests` at this
same Git root and HEAD:

- Command: `npm test`
- Result: exit 0, `pass: true`, 0 failing tests. Output SHA-256
  `fb2c17cc2107ca59190464a88d206b53220abb493def86a52c7fe50b1e4944e1`.

Advisory runs: `bb stelow verify-tasks` reported "No completed tasks to evidence —
pending tasks are openly pending, nothing to judge." `bb stelow gap-triage`
reported "No escalated gaps to triage — nothing the registry routed to a rework
scope." Neither changes the routing.

Security scan, recorded by `bb stelow scan --report ... --format neutral` at this
same Git root and HEAD: `PASS scan clean (0 finding(s) below threshold)` for the
production dependency surface (`npm audit --omit=dev`: 0 vulnerabilities). The
full tree including devDependencies reports one moderate (`hono`, direct devDep)
and one high (`ws`, transitive devDep); both pre-exist on `origin/master` and are
unchanged by this commit, and are recorded as documented debt in the execution
critique.

## Git evidence

- Branch: `fix/bucket-gallery-toolbar`
- Git root: /home/deploy/repos/bb-plugin-stelow
- HEAD: 934321c9d2322cdc738bddf4d97ce69e5212e0f4
- Commit subject: `fix: the Bucket gallery starts its tiles top-left and its header is one control band`
- Diff against base `14265e60`: 11 files, +441 / −241.

## Execution context

Written in `/home/deploy/repos/bb-plugin-stelow` (confirmed with `pwd` and
`git rev-parse --show-toplevel`); no file outside this checkout was modified for
the implementation. The only writes elsewhere were throwaway evidence captures
under `/tmp` used by the host commands. The commit above is the checkout the
audited work lives on.

Documented debt (all owned, none escalated): the live geometry/micro-visual pass
(card owner, screenshots at 1280px and 390px); the band scrolling away with the
title on a long Bucket (product owner's decision); pre-existing dev-dependency
advisories (dependency maintenance); unmeasured contrast/dark-mode of the new
pairings (card owner, same visual pass).
