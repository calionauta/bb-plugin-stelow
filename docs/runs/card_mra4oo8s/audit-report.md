---
gaps:
  - type: verification
    area: ui-geometry
    description: "Live browser geometry at one and twenty cards, wide and narrow, was not measured on this host (no browser or driver installed)"
    impact: medium
    effort: trivial
    resolution: documented
    owner: "card owner (screenshots at 1280px and 390px on the shipped build)"
  - type: decision
    area: ui-layout
    description: "The control band scrolls away with the title on a long Bucket instead of staying pinned"
    impact: low
    effort: moderate
    resolution: documented
    owner: "product owner (revisit if a twenty-card Bucket makes it annoying)"
  - type: observation
    area: dependencies
    description: "The full dependency tree reports one moderate (hono) and one high (ws) advisory in devDependencies, both pre-existing on origin/master"
    impact: low
    effort: moderate
    resolution: documented
    owner: "dependency maintenance (not caused by this change; production audit is clean)"
  - type: verification
    area: ui-a11y
    description: "Contrast, dark mode and forced colours of TEXT_META on SECTION_SURFACE were not measurable on this host"
    impact: low
    effort: trivial
    resolution: documented
    owner: "card owner (same visual pass as the geometry check)"
mode: workflow
source: plans/spec-product_v2.md
model: harness-coding
checkout: /home/deploy/repos/bb-plugin-stelow
head: 934321c9d2322cdc738bddf4d97ce69e5212e0f4
---

# Execution Critique Report

**Date:** 2026-12-08
**Mode:** workflow
**Source of truth:** `plans/spec-product_v2.md` (six IN scopes, AC1–AC8), `runs/exec_5fj2ir7i/verification/report.md`, the committed diff `14265e60..934321c9`
**Model used for audit:** harness-coding (DeepSeek V4.1 Flash)

## Summary

| Metric | Value |
|--------|-------|
| Scope items evaluated | 6 (S1–S6) |
| Items complete | 6 |
| Items partial | 0 |
| Gaps identified | 4 (0 escalated, 4 documented) |
| Tests at HEAD | `npm test` exit 0, 0 failing |
| Security scan at HEAD | clean (production dependency audit, 0 findings) |

The card asked for two things: the first Bucket tile must start in the top-left
corner of the modal surface at any card count and window width, and the header
must read as a toolbar rather than a raw `<select>` in a loose row. Both are
implemented in commit `934321c9` on `fix/bucket-gallery-toolbar`. The element
doing the vertical placement was identified and fixed at its own level —
`DialogContent`'s grid had auto rows and the CSS default `align-content:
normal`, which resolves to `stretch` at a fixed height, so the header row
absorbed the free space and pushed the tile row down. `content-start` now sits
on all three `DialogContent` branches, with the gallery's own className naming
it as a second guard. No spacer and no negative margin was added. The header is
one `role="group"` band on `SECTION_SURFACE`; the sort control is still the
native labelled `<select>` but wears the outline `Button`'s perimeter through
one exported `CONTROL_PERIMETER` token, beside the Check button at one density.

## Evaluation

### 1. Scope / Plan Completeness

| Scope | Status | Notes |
|-------|--------|-------|
| S1 dialog primitive packs rows at the top | complete | `content-start` on `dialog.tsx` compact, fullscreen-on-mobile and desktop branches; desktop prefixes via `cn(...)` so a caller can opt back in |
| S2 one control band instead of two stacks | complete | `role="group" aria-label="Bucket controls"`, `SECTION_SURFACE`, `items-end`, `flex-wrap`, rendered only when `sortable && !empty` |
| S3 painted native select | complete | `CONTROL_PERIMETER` imported from `components/ui/button.tsx`; `appearance-none`, `min-h-11`, decorative `ChevronDown`, `<label>` kept |
| S4 one merged caption under the band | complete | hint and `triageRunLine` verbatim in one `TEXT_META` block, real text dash between them, `min-h-8` reservation and full sentence in `title` |
| S5 named seam and structural pin | complete | `components/board/bucket-gallery-header.tsx` owns title and band; `tests/bucket-gallery-toolbar.test.mjs` asks the rendered tree and is wired into `test:bucket` |
| S6 FEATURES.md states the new surface | complete | Bucket entry records top-left placement, the band, the painted select and the empty-Bucket case |

### 2. Implementation Quality

| Issue | Severity | File |
|-------|----------|------|
| None found | — | The seam moved `card-gallery.tsx` from 379 to 268 lines; `dialog.tsx` did not grow past its recorded ceiling because the desktop branch adds `content-start` through `cn(...)` |
| Shared token instead of a re-spelled class list | none | `CONTROL_PERIMETER` has two consumers (outline Button, painted select), so `card-design-tokens` stays green |
| `role="group"` chosen over `role="toolbar"` | none | Deliberate: no roving tabindex exists, so a toolbar role would promise keyboard behaviour the band does not implement |

### 3. Invisible 20%

| Dimension | Status | Notes |
|-----------|--------|-------|
| Error handling | pass | The check's four run states are unchanged and `triageRunLine` is printed verbatim; a failed check never reads as a clean one |
| Observability | pass | The check's outcome remains on the caption and on each tile; no new background work |
| Security | pass | No new dependency, RPC, or input surface; production dependency audit clean |
| Input validation | pass | The sort value still flows through the existing `normalizeBucketSort`; no new parse path |

### 4. Edge Cases

| Edge case | Status | Notes |
|-----------|--------|-------|
| Empty Bucket | pass | No band, no caption; the empty note stays directly under the title block |
| Hill pile | pass | `sortable` false means no order control, no caption, no check, exactly as before |
| One card, narrow window | pass (structural) | Compact branch carries `content-start`; live geometry owed (see Gap Registry) |
| Twenty cards, scrolling | pass | Tiles fill left to right and wrap at the top-left at scroll-top; the band scrolls away by decision |
| Long order hint / failed-check line | pass | Two-line reservation plus clamp, full text in `title`; changing order does not move a tile |

### 5. Doc & Tests

| Item | Status |
|------|--------|
| `FEATURES.md` | updated in the same commit |
| New pin `tests/bucket-gallery-toolbar.test.mjs` | added, wired into `test:bucket`, red-proofed against base `14265e60` |
| Changed pin `tests/bucket-topology.test.mjs` | asserts `content-start` in all three `DialogContent` branches |
| Shared fixture `tests/helpers/bucket-gallery.mjs` | extracted so both tests read one rendered tree |
| Full suite | `npm test` exit 0 at HEAD `934321c9` |

## Gap Registry

| Gap type | Description | Impact | Effort | Action | Status |
|----------|-------------|--------|--------|--------|--------|
| verification | Live geometry at 1 and 20 cards, wide and narrow, not measured on this host (no browser/driver) | medium | trivial | DOC | DOCUMENTED |
| decision | Control band scrolls away with the title on a long Bucket | low | moderate | DOC | DOCUMENTED |
| observation | Dev-dependency advisories (hono moderate, ws high) pre-exist on master | low | moderate | DOC | DOCUMENTED |
| verification | Contrast / dark mode / forced colours of the new pairings not measurable here | low | trivial | DOC | DOCUMENTED |

No gap is escalated: every one is either a host limitation with a named human
owner or a product decision already recorded in the spec. The machine-readable
registry in the frontmatter is the authoritative copy of this table.

## Lessons Learned

- **What went well:** the placement defect was traced to the element that
  owned it (`DialogContent`'s auto grid), so the fix is one primitive change
  that also protects the next fixed-height dialog instead of a caller-scoped
  patch. Sharing `CONTROL_PERIMETER` made "same family" a code fact rather than
  a visual similarity.
- **What could improve:** the first verification pass found the band's controls
  still ~10px out of alignment (`items-center` against a 64px label block) and
  the caption claiming a reserved box it did not have. Both were one-class
  errors that the class-string pins could not see; they are fixed in the
  committed tree, but the episode shows that geometry claims need a live look
  or a layout-aware test.
- **Issues to watch:** `content-start` lands in a primitive every dialog uses.
  Content-height dialogs are unaffected and `artifact-viewer-dialog` overrides
  `display: flex` (where the property is inert), but the two other
  `fullscreenOnMobile` callers (`preset-manager-shell`, `create-card-shared`)
  deserve the same narrow-window glance whenever they change.

## Decision

| Situation | Action Taken |
|-----------|-------------|
| All six scopes complete, no escalated gap | Close the cycle |
| Four documented gaps, each with a named owner | Recorded in the registry; none blocks completion |
| Tests and scan recorded at the same HEAD as the audit | Completion is eligible |

The execution loop is closed. The only outstanding item is the human visual
pass, which this host cannot perform; it is documented above with its owner.
