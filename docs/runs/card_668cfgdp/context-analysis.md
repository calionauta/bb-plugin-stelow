---
stage: context
task: context-analysis
recipe: strategic-context
skill: stelow-product-multi-method-market-analysis
contract: stelow-multi-method-market-analysis-v1
workflow_id: card_668cfgdp
generated_at: 2026-12-08T16:17:05Z
workspace: /home/deploy/repos/bb-plugin-stelow
commit: 14265e60 (package.json 0.106.0, branch fix/bucket-gallery-toolbar)
variant: Variant 1 — General Deep Analysis, adapted in-domain
workspace_note: >
  Every citation below was read from the COMMITTED tree at 14265e60 (working tree verified
  clean at 16:13Z). It was not clean at 16:19Z: another thread on this same branch left
  inflight edits that already add `content-start` to the gallery's DialogContent, extract
  `components/board/bucket-gallery-header.tsx`, and touch `ui/dialog.tsx`, `ui/button.tsx`,
  `bucket-check-control.tsx` and two tests. That work overlaps this card's surface. Later
  stages must read the live tree before quoting a line number, and must not build on an
  assumed-clean checkout (AGENTS.md, Don'ts).
scope_note: >
  The card is a one-screen presentation bug in one plugin. There is no external market,
  no competitor set and no seven-day news cycle, so Variant 2 (Weekly Intelligence
  Canvas) is inapplicable: its announcements/partnerships/regulatory sections would have
  to be invented. Variant 1's four methodologies and three horizons are applied to the
  life of one capability — "a track with nothing captured yet" — using the artefacts this
  repository actually keeps: `file:line`, commits, docs and enforced tests. No market
  size, competitor, statistic or user metric is asserted; this checkout carries no
  telemetry to assert one from (`rg -l telemetry components/ lib/` returns only
  `lib/card-claims.mjs`, which is card-claim parsing, not analytics).
---

# Context analysis — the empty Bucket, and the three claims hiding inside it

Intent `bugfix` · Appetite `Lean` · Review `Auto` (no human gates) · productType `software` ·
uiScope `true` · Workspace `bb-plugin-stelow` at `14265e60` (= `origin/master`, 0.106.0).

The request, abridged:

> An empty Bucket opens an 80dvh dialog that contains one muted sentence, placed vertically
> in the middle of the box. … What is wanted: a visual anchor, a headline plus one
> supporting line … **one primary affordance** that opens the existing create-build
> composer. The empty Bucket's real problem is that it offers nothing to do.

---

## 0. The finding that reorganizes the question

The ticket reads as one task: *anchor the paragraph at the top and add a button.* Measured
against this tree it is **three separable claims, each with a different owner and a
different cost class**, and the second one decides the shape of the fix.

**(a) The centring is not a class, so "remove the centring" has no site.** Nothing in
`DialogContent` (`components/ui/dialog.tsx:381` —
`grid grid-cols-[minmax(0,1fr)] gap-4 …`) says *centre*: no `items-center`, no
`place-items`, no `place-content`. The gallery's own body is a plain `<p>`
(`components/board/card-gallery.tsx:296`). What pushes the sentence down is
`align-content: normal` (which resolves to `stretch`) distributing a fixed 80dvh of
leftover height across **two** implicit `auto` rows — the header row grows, and the body
row rides down with it. The tiles are immune only because *their* `<ul>` carries
`content-start` (`card-gallery.tsx:158`), which is an inner grid, not the dialog's. So the
ticket's own instruction — "confirm which element centres it before changing classes — the
list itself already has `content-start`" — is the load-bearing sentence in the whole card.
The top-anchoring fix lands on the *dialog* grid (the `md:h-[80dvh]` className at
`card-gallery.tsx:248-249`) or on a wrapper, and it must be proven by render, because the
difference between the two candidates is exactly whether the stretched header row
collapses.

**(b) The action cannot live where the empty state lives.** `useBucketGallery` builds one
gallery node (`card-gallery.tsx:320-345`) and that node is mounted from **two** places: the
track header (`components/panels/build-header-actions.tsx` via `build-panel.tsx:125`) and
*inside the composer itself* — `components/creation/create-build-dialog.tsx:144` renders
`bucketGallery.bucketGallery` behind the "View Bucket" link. A button baked into
`useBucketGallery` would therefore appear inside the composer, where "open the composer" is
a button that opens the dialog it is already sitting in. That is not a rough edge; in this
product it is the named failure — *a phantom affordance is a bug*. The ticket's constraint
("pass the action in as a prop from the panel that can actually open a composer") is not
defensive style, it is the only shape that survives the second mount.

**(c) There is no empty-state component to reuse, and the vocabulary is already drifting.**
Three surfaces hand-spell the same dashed shell: `components/panels/build-panel-view.tsx:92-114`
(`p-6`, `h2` + `p` + primary `Button` + secondary link), `components/panels/inbox-panel.tsx:256-259`
(`p-8`, `h2` + `p`, no action), and `components/creation/strategy-picker.tsx:60`
(`div`, `p-4`, no `bg-muted/30`) — the third already diverged. The gallery would be the
fourth. The house threshold for extraction (three or more call sites) is *met*, and the
card is written as a bugfix with Lean appetite, so the analysis has to say plainly which of
the two it chooses rather than leave the next stage to discover the argument (see §4 and
§8).

---

## Summary

1. **The bug was manufactured today.** `md:h-[80dvh]` arrived in `23a7c93e` (#566,
   2026-12-08, "make the Bucket gallery an 80% surface"); the one-line empty branch is
   original (`f79ce889`) and unchanged since. #566 fixed the *tiles* case and left the
   *zero-cards* case with the new geometry — the sentence did not move into the middle, the
   box grew around it.
2. **The fix is wiring plus vocabulary, not construction.** `build-panel.tsx` already owns
   `createOpen` / `openCreate` three lines from the gallery call site (`:122`, `:125`,
   `:148`); `card-gallery.tsx` already imports `Button` and `Icon` (`:22-23`) and already
   renders `PackageReceive` for the Bucket (`:370`). The empty state needs zero new
   imports and zero new dependencies.
3. **The one invariant that must ship with it** is the ticket's third constraint: no action
   when the host passes none. It is cheap to pin — `tests/bucket-order-modal.test.mjs:110`
   already loads the real `CardGalleryDialog` and passes `emptyText` — and it is the
   invariant that keeps the composer's embedded copy honest.

---

## 1. Method and adaptation

Variant 1 (General Deep Analysis) is applied with its four methodologies and three
horizons intact, but the object of study is a **capability**, not a market: *what a product
shows a person who has captured nothing yet.* The substitution is forced and worth stating
because the error mode is obvious — a PESTLE of "the AI coding-agent market" attached to a
bug about a paragraph would be decoration, and a Wardley map of competitors with no
competitor set is fiction.

The evidence available, in order of force:

| Tier | Source | Why it outranks the rest |
|---|---|---|
| 1 | `file:line` in this checkout at `14265e60` | Falsifiable by the next reader |
| 2 | Enforced tests (`tests/card-design-tokens.test.mjs`, `tests/card-surface-consistency.test.mjs`) | A rule with a test is a rule; a rule without one is a preference (`AGENTS.md`) |
| 3 | Commits with PR numbers | Dated intent, including the commit that caused this |
| 4 | `FEATURES.md`, `AGENTS.md`, host blueprint rules | The house's own written commitments |
| — | External market research | **Not used, deliberately.** Nothing here turns on it |

Evidence Policy is satisfied by *not making external claims*, which is the only honest way
to satisfy it for a one-screen UI bug. Where a claim could only be settled by running the
plugin, it is marked **unverified** and left to the stage that can run `npm run
build:reload`.

---

## 2. PESTLE — the six constraint families that actually bind

The macro-environment of a component inside a plugin is not politics and interest rates;
it is the six families below. Each one has a citation, because each one has bitten this
repo before.

**P — Product policy (the commitments that outrank the ticket).** "Any user-facing wait
needs a live question behind it"; "one primary action per card state"; "every destructive or
background operation leaves an openable record"; "touch targets are `min-h-11`; every
clickable gets `cursor-pointer`" (`AGENTS.md`, *State honesty*). A second primary action
on the empty state would break the second rule; an action that does nothing when pressed
would break the first. Both are reachable from this ticket, which is why the prop-driven
shape is a policy requirement and not a preference.

**E — Economic (the budget, and it is genuinely Lean).** Appetite `Lean`, intent `bugfix`.
Measured, the change is: one optional prop threaded through four files
(`useBucketGallery` → `CardGalleryDialog` → `GalleryBody` → `BucketGalleryButton`), a
~15-line markup block reusing classes that already exist, one optional prop on the hill-pile
host (`components/board/hill-board.tsx:117-127`) that is *not passed*, and one render test.
The expensive line item is not code: it is the browser verification of the anchor (§0a) and
the decision whether to extract a component (§0c). Both are argued below rather than assumed.

**S — Social (the reader's model of the product).** The Bucket's mechanism is "a card sits
there while it has no worker, and leaving it is what starts the card" (`FEATURES.md:546-547`).
An empty Bucket is therefore not an error and not a loading state — it is **the default
state of a track nobody has captured into**, i.e. the first screen a new track's owner ever
sees of this surface. The ticket's "the real problem is that it offers nothing to do" is a
statement about onboarding, not about whitespace. The copy must stay honest
(`"Bucket's empty — new cards land here until their worker starts."`,
`card-gallery.tsx:315-316`) because it is correct about the mechanism; what is missing is
the exit, and the exit's verb should be the one the board already speaks.

**T — Technological (the rendering stack decides the fix site).** Tailwind v4 (no implied
`cursor-pointer`); `DialogContent` is a fixed-height grid whose `fullscreenOnMobile` branch
owns the viewport below 768px (`components/ui/dialog.tsx:319-333`); the modal is mounted
twice (§0b); the test harness stubs `ui/dialog`, `Button`, `Icon` and `useState`, so a test
can render the real dialog without a browser (`tests/bucket-order-modal.test.mjs:110`).
Consequence: the anchor must be verified in the running plugin, and the action must be
assertable in the stub harness.

**L — Legal/contractual (the rules that turn a diff red).** `card-design-tokens` forbids a
type size that is not a named step of `lib/design-tokens.ts` (`TYPE_SCALE`,
`design-tokens.ts:66`) and ratchets a **ceiling** on `text-[11px]`
(`tests/card-design-tokens.test.mjs:215-220`); `card-surface-consistency` decides what a
section may look like; `card-information-hierarchy` says every fact has exactly one home.
A bespoke empty state that invents a size or a border tone is a test failure, not a review
comment. This is the single largest constraint on §0c.

**En — Environmental (the host and the release line).** This plugin runs inside BB, is
gitignored under `.stelow/`, ships via release-please on merged PRs, and requires a
`FEATURES.md` entry in the same commit for any user-facing change
(`FEATURES.md:546` is the Bucket entry). The card is `fix:` by intent, but a *new
affordance* is what the release notes call a feature — the PR title has to be chosen for the
highest change type the branch carries (`AGENTS.md`, *Releases*). That is a context-stage
fact because it decides whether this lands as a patch or a minor.

---

## 3. Foresight — signals, and what each one implies here

**Strong signals** (already visible in the artefact, not a guess):

- **S1. Empty states in this product are converging on "composed block + an exit".**
  `EmptyBuildState` is a designed block with a headline, a body with `max-w-xl`, a primary
  `Button` and a secondary link (`build-panel-view.tsx:92-114`). The gallery's empty branch
  is the last one-line holdout among surfaces that a person meets cold. Implication: the
  ticket is not asking for a novelty; it is asking the last surface to join a pattern that
  three others already use.
- **S2. The house already knows the anchor problem, in exactly one place.**
  `content-start` exists once in `components/` — on the tiles `<ul>`
  (`card-gallery.tsx:158`). The fix generalizes a lesson already paid for in the tiles
  case, which is why "like the tiles" in the ticket is a precise instruction and not a
  simile.
- **S3. Regression debt is being created faster than it is caught on dialog geometry.**
  #566 changed the surface that day; the empty branch had no test at all
  (`rg "emptyText" tests/` matches only fixture props, `bucket-order-modal.test.mjs:118,337`).
  Implication: the new pin should assert *both* halves — the action appears when passed and
  is absent when not — because the absence half is the one that protects the composer mount.

**Weak signals** (direction plausible, evidence thin — recorded, not acted on):

- **W1. Empty-state markup is drifting** (`strategy-picker.tsx:60` already a `div` with a
  different padding and no `bg-muted/30`). Weak because three samples cannot distinguish
  "extraction is overdue" from "extraction is a separate cleanup card". Tracked, not
  resolved here.
- **W2. The type scale is enforced by count, not by form**
  (`tests/card-design-tokens.test.mjs:215-220` — a ratcheting ceiling). Weak because the
  ceiling is being pushed down anyway; it does mean a new bespoke block should borrow
  `TEXT_BODY`/`text-sm` rather than introduce a size.
- **W3. The composer is becoming the product's front door** ("Start immediately" is the
  default, "View Bucket" sits in the composer). Weak, but it is why the empty Bucket's
  action pointing *at the composer* is coherent with the product's direction rather than a
  detour.

**Disconfirming evidence the analysis looked for and did not find:** any surface where an
empty state carries *two* primary actions (would weaken the one-action rule); any existing
shared `components/ui/empty-state.tsx` (none — `ls components/ui | grep -i empty` is empty);
any test that already pins the gallery's empty markup (none).

---

## 4. Delphi — where this repository's practitioners already agree, and where they do not

There is no external expert panel to poll, and inventing consensus would be the worst kind
of fabricated landscape. The panel available offline is the reviewer whose objections are
already written down: `AGENTS.md`, the enforced tests, and the comments the previous
authors left at the exact lines this card touches. Read as a panel, it agrees on four things
and splits on one.

**Agreement 1 — no phantom affordance.** Stated as a product principle and enforced by
precedent (the built-in preset environment: the dialog disables it *and* `upsertPreset`
refuses the write). This is the constraint that shapes §0b.

**Agreement 2 — one primary action per state.** So the empty state gets exactly one
`Button`; anything secondary is a link, as `EmptyBuildState` does.

**Agreement 3 — top anchoring is the house norm.** The tiles do it; `EmptyBuildState` sits
where the board begins; nothing in the tree centres an empty state deliberately. The
ticket's "anchored at the top of the surface, like the tiles" is a restatement of house
practice.

**Agreement 4 — the mechanism's copy is already honest and stays.** `emptyText` is correct;
the fix is presentation plus an exit. A rewritten paragraph that promises "\"nothing running
yet, start one\"" would be *more* seductive and less true (a card parked here may be parked
on purpose).

**The split — extract a shared `EmptyState` component, or reuse the classes?**
The panel's own words cut both ways. The extraction threshold in this repo is three call
sites, and there are now four (§0c), which argues *for* extraction. Against it:
(a) two of the existing three are shipped surfaces that this bugfix has no mandate to
touch; (b) extracting means choosing one padding (`p-6` vs `p-8`) and one tag (`section` vs
`div`) across them, which is a redesign smuggled into a bugfix; (c) `AGENTS.md` principle —
KISS/YAGNI — and the repo's own habit of extraction only when behaviour, not markup,
repeats. Reading the panel honestly: **the shared component is owed, and it is a different
card.** This card reuses the classes verbatim from `EmptyBuildState`, at the same size
steps, so the eventual extraction has four consistent call sites to lift instead of four
divergent ones. The strategic value is *not diverging further*, which is what
`strategy-picker.tsx:60` already did.

---

## 5. Wardley — where "showing nothing, and what to do about it" sits

The value chain this card actually moves is small and legible:

```
Person opens a track's Bucket          (Genesis→Custom: the reader's expectation)
        │
        ▼
Empty-state composition                (Custom ──────────────▶ Product)   ← this card
        │
        ├──────────────┬──────────────────┐
        ▼              ▼                  ▼
  Dialog shell     Gallery dialog     Primary affordance
  (Product)        (Product)          (Custom, one-off prop)
        │              │                  │
        ▼              ▼                  ▼
  DialogContent    CardGalleryDialog   create-build composer
  (Commodity)      (Product)           (Product, shipped)
```

- **Moving up, this card:** *empty-state composition* from Custom (hand-spelled per surface,
  already drifting) toward Product (a repeated block with a decided shape). This card does
  not complete the move; it stops the drift and makes the move cheap.
- **Already Commodity, and correctly so:** `DialogContent`, `Button`, `Icon`,
  `lib/design-tokens.ts`. Do not re-invent any of them — that is what `card-design-tokens`
  exists to prevent.
- **Stubbornly Custom, and should stay so:** the *affordance wiring*. It is a prop passed by
  the one host that can open a composer. Making it commodity (a context, an event bus, a
  registry of "what this dialog can do") would be the over-abstraction this product's rules
  keep refusing.
- **The evolution that matters strategically:** the empty Bucket is the *only* surface in
  the Bucket's life where the product can teach the mechanism before the reader has already
  learned it by accident. Its evolution from "a sentence" to "a decided block with an exit"
  is the same move every other surface already made (§3 S1).

---

## 6. Three horizons

### 6.1 Recent past (roughly one year / this capability's whole life)

- `f79ce889` introduced the gallery and its one-line empty branch. At that time the dialog
  followed its content, so the sentence sat at the top *by accident of geometry* — correct
  by luck, not by design.
- The gallery then acquired triage flags (`d29a95e4`, #546), ordering (`a2f9accc`, #544),
  full-width tiles (`1682e28c`, #344), and finally the 80dvh surface (`23a7c93e`, #566,
  2026-12-08). Each of those made the surrounding surface more designed and left the empty
  branch untouched.
- **This is the honest causal chain of the bug:** #566 gave a fixed height to a grid that
  had no anchor. The empty state did not start floating; the floor was removed from under
  it. That is why the fix is a *class on the dialog*, not a margin on the paragraph.

### 6.2 Current trends (today → one year)

- **Enforcement keeps tightening.** The type-scale ceiling ratchets down
  (`tests/card-design-tokens.test.mjs:215-220`); surface and hierarchy rules are tests, not
  prose. Any new block pays that tax once, at review time, and pays it again if it invents
  a size.
- **The shared-dialog constraint persists.** Bucket and hill piles share one component
  (`hill-board.tsx:117-127`); the composer mounts a second copy. Neither is going away
  within this horizon, so prop-driven optionality is the durable answer, not a temporary
  workaround.
- **Empty states keep their direction of travel:** from "a message" to "a block that says
  what this is and offers the next step". Four surfaces would carry it after this card.
- **Release discipline is a live constraint, not a formality.** A user-visible affordance
  under a `fix:` title ships as a patch and is absent from the notes (`.AGENTS.md`,
  *Releases*) — a strategic mislabel given `FEATURES.md:546` must move in the same commit.

### 6.3 Future predictions (next five years, held loosely)

For a plugin inside a host, five years is two or three host generations; the durable claims
are structural, not dated:

- **Empty states become the onboarding surface** in this class of product: the first screen
  of a track, the first screen of a project, the first screen after install. The bet worth
  making now is that the *verb* on an empty state should match the verb of the header
  control that does the same thing ("New issue" / `onNewIssue`) — consistency compounds;
  invented copy does not.
- **Host portability pressure.** The host blueprint treats lifecycle, inbox and ask/answer
  as portable patterns; a UI pattern that survives a host change is one expressed as props
  and classes, not as a bespoke component coupled to this dialog. That argues *again* for
  prop-driven optionality over a richer shared abstraction.
- **The extraction eventually happens, driven by count, not by this ticket** — and it will
  be cheaper if the four sites agree. This card's strategic job is to keep them agreeing.
- **Riskiest long-term assumption, named:** that the Bucket remains the place where
  "captured, nothing running" is shown. If a track-level onboarding flow ever replaces it,
  the empty state moves there and this composition becomes dead code — cheap, because it is
  markup and a prop, which is the strongest available argument for not building it bigger.

---

## 7. Assessing the ticket's four constraints against the tree

| Claim | Verdict | Evidence | Cost class |
|---|---|---|---|
| "It reads as mid-dialog" | **Confirmed, cause corrected** — not a centring class; a stretched auto row in a fixed-height grid | `dialog.tsx:381` has no `items-center`/`place-*`; `card-gallery.tsx:248-249` sets `md:h-[80dvh]`; `content-start` exists only on the inner tiles `<ul>` (`:158`) | Verification (render), not code |
| "One primary affordance opens the create-build composer" | **Confirmed feasible; the wiring already exists** | `build-panel.tsx:122,125,148` owns `createOpen`/`useBucketGallery`/`openCreate`; composer is `CreateBuildDialog`, controlled `open`/`onOpenChange` | ~4 files, prop-threading |
| "Pass it in as a prop; render no action when none is passed" | **Confirmed, and stricter than the ticket says** — the composer mounts a second copy of the same node | `create-build-dialog.tsx:144` renders `bucketGallery.bucketGallery`; a baked-in action would be dead inside the composer | One optional parameter + one default |
| "Keep `emptyText` honest" | **Agreed; do not rewrite the mechanism** | `card-gallery.tsx:315-316`; `FEATURES.md:546-547` | Zero — copy stays |
| "Anchored at the top, like the tiles" | **Correct target; site unresolved** | Tiles anchor via their own `content-start`; the dialog grid has none | One class, with a regression check on other dialogs |

Two costs the ticket does not name, and a stage must:

1. **The dialog is shared** (`components/ui/dialog.tsx`) — anchoring belongs to the gallery's
   className if a global `content-start` would move other dialogs' contents. Only the render
   can decide; the safer default is the gallery-local className.
2. **The close-then-open gesture.** `useBucketGallery.openCard` already closes before
   navigating (`card-gallery.tsx:328-331`). The empty action must do the same — close the
   gallery, then open the composer — or it stacks two overlays and the button looks inert.
   That is the phantom-affordance failure by a second route.

---

## 8. Recommendation

1. **Anchor on the gallery's own `DialogContent` className** (beside `md:h-[80dvh]`), not on
   the `<p>` and not globally — verify by render at ≥768px with zero cards, and check the
   tiles case is unchanged.
2. **Compose the empty state from `EmptyBuildState`'s vocabulary**, inside `card-gallery.tsx`
   `GalleryBody`'s empty branch: the Bucket's existing `PackageReceive` icon as anchor
   (`card-gallery.tsx:370`, `components/ui/icon.tsx:377`), `h2` at `text-sm font-semibold`,
   `emptyText` unchanged as the supporting line, one primary `Button`.
3. **Pass the action as an optional prop from the host**, `onCreate`-shaped, threaded
   `useBucketGallery` → `CardGalleryDialog` → `GalleryBody`; `bucketGalleryCopy` stays
   untouched. `BucketGalleryButton` / `build-panel.tsx` pass `openCreate`. `hill-board.tsx`
   passes nothing, so it renders nothing.
4. **Close, then open** — mirror `openCard`'s ordering (`card-gallery.tsx:328-331`).
5. **Pin both halves in one test** in the existing harness
   (`tests/bucket-order-modal.test.mjs:110`): empty + no prop → no action element; empty +
   spy prop → exactly one action, and a click calls it once.
6. **Ship the `FEATURES.md` Bucket entry (`:546`) in the same commit**, and choose the PR
   title for the highest change type the branch carries — this adds an affordance, so it is
   not obviously a patch.

Explicitly **not** recommended in this card: extracting `components/ui/empty-state.tsx`
(owed, but it would redesign two shipped surfaces under a bugfix title — see §4), and giving
the composer-embedded gallery copy an action (dead by construction).

---

## 9. Risks, and what would change this recommendation

- **The anchor fix lands on the wrong element.** If the render shows the header row is not
  what stretches (e.g. the grid resolves to one row because children are placed
  implicitly), then `content-start` collapses nothing and the fix is a wrapper
  `self-start`. *Disconfirmer:* `npm run build:reload`, open an empty Bucket at ≥768px,
  inspect computed `align-content` on `DialogContent`.
- **A global dialog change regresses another surface.** *Disconfirmer:* grep `DialogContent`
  consumers; if the class must be global, test two other dialogs.
- **The composer's embedded copy becomes the only path to an empty Bucket.** If that ever
  happens, the embedded copy needs its own action and the "no prop → no action" rule becomes
  a bug. Not true today; worth a comment at the prop so the next author sees the reasoning.
- **The empty Bucket is rarer than assumed.** No telemetry exists to measure it. If it turns
  out to be a screen almost nobody sees, the *cost* argument for the composed block weakens
  — but the *honesty* argument does not: a one-line paragraph under a designed header is a
  visible seam regardless of traffic.
- **Over-extraction** is the main product risk: a `useEmptyState` hook, a registry, or a
  context would make a Lean bugfix into a refactor and violate YAGNI. The prop is the whole
  abstraction.

---

## 10. What this analysis did not do

- **No render verification.** The anchor claim is derived from classes, not from a running
  plugin. Marked unverified wherever it is load-bearing (§0a, §7, §9).
- **No external research.** No market, competitor or benchmark claim is made, so the
  Evidence Policy's source rules are satisfied vacuously rather than silently.
- **No measurement of empty-Bucket frequency.** The repository has no analytics; the
  recommendation is justified on design and honesty grounds, not on traffic.
- **No decision on extraction.** Named, argued, and deferred to a separate card by explicit
  choice, not oversight (§4).
- **No state changes.** This artifact is the only file written; `state.md`, gates and
  completion state were not touched.
- **No reconciliation with the inflight tree.** The branch held uncommitted work from a
  parallel thread when this run finished (see frontmatter `workspace_note`). Every claim
  here is true of `14265e60`; whether it is still true of the next commit is that stage's
  first check, not this one's.
