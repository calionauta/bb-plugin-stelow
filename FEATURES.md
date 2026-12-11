# Stelow plugin — feature inventory

Grouped by the job the user hires the feature for, not by file. One entry per
feature: what the person sees, the refusal or limit it names, and its owner (the
symbol or path that implements it, plus the test where one exists). Update rule:
`AGENTS.md` (Feature inventory).

## 1. Capture
*When I have an idea, problem, or issue, I want it tracked as a card.*

- **New card composer** (`CreateBuildDialog`, `createCard`). Prompt + file/image attachments, intent, run knobs, review gates and an analysis-band preset, with compact rows that expand in place. Quality defaults to production, exploration to 3 + hybrid, acceptance tests to Strict (Advisory on experimental cards); a legacy appetite maps once. Review gates are a pure multi-select with Select all / Clear — nothing picked means Auto, and the last selection is remembered. BB's Project, Environment, branch and provider/model controls are authoritative; a differing pick is pinned as the card's preset override, and a reasoning level outside the eight a preset accepts falls back to the preset's. A failed submit never closes the dialog or loses the draft — a persistent warning names the cause in place. `fullscreenOnMobile`: the modal stays a real modal on phones.
- **GitHub issues** (`listGithubCandidates`, `importGithubIssue`, `listAutomationRules`, `saveAutomationRule`). One Build entry point with Import now and Auto-import tabs sharing one matcher (`lib/automation-rules.mjs`), one intent heuristic (`lib/github-intent.mjs`) and one creation path with a `github_imports` dedupe claimed before work starts, so manual and automatic never draft the same `repo#number` twice, even racing. Liveness is card existence, not the link, so a deleted card's issue returns instead of being refused as in-flight forever. Drafts park in the Bucket by default; each flow carries its own Start immediately. Manual import offers one shared Isolated worktree checkbox (`components/isolated-worktree-check.tsx`), refused with the redirect when no New-worktree preset exists. Rules cap at 10 drafts per tick; imported rows name author, card status, write-back and related issues. Operator guide: `docs/github-issues.md`.
- **Automation rules.** Per-project label watchers (all labels required, exact case), optional author allowlist (explicit logins only — the plugin cannot see GitHub roles), optional worker-instructions template and start policy. Enabling a rule marks already-tagged issues seen without drafting; an unreachable GitHub saves the rule disabled instead of firing blind. A dry-run names what would match and why not; each rule lists its runs (Started, Parked, Already imported). Auto-start is gated on the effective spawn environment and fails closed without an isolated worktree destination. Rules never move cards, merge code, or import behind the user's back; `STELOW_GITHUB_ISSUES=0` switches off scheduler, RPCs and panel button. The save button names its project (`components/github/github-dialog-chrome.tsx`), so labels carried over from another project can never land a rule silently.
- **GitHub completion write-back** (`postGithubCompletion`). A completed imported card offers one explicit Manage action posting a factual summary as an issue comment, optionally closing the issue behind the same confirm. Never automatic — Done is not merged/deployed. A hidden marker is verified back on the issue before counting as posted, so retries never double-post.
- **GitHub issue creation at card birth** (`createLinkedGithubIssue`). One opt-in checkbox: the card is created first, then `gh` creates the issue with a hidden marker and the link lands in `github_imports`. A failed creation keeps the card and names the cause; an uncertain write reports `[STELOW_CREATE_OUTCOME_UNCERTAIN]` instead of inviting a double-creating retry.
- **Done-note draft for GitHub** (`draftDoneComment`, `postIssueComment`). "Draft GitHub comment…" drafts from the card's scopes on dialog open, fully editable, with artifacts as a detachable checklist; Post uses the human-gated comment RPC.
- **Linked discussion mirror** (`getLinkedDiscussion`, `postIssueComment`). Issue comments render as a separate badged stream that never routes to the worker — external text is context, never instructions — led by `mirrored from owner/repo#N`. Identity is a content fingerprint (the plugin carries no comment ids); upstream edits and deletes are not tracked. Fetched on card open plus a 5-minute poll for linked, non-terminal cards; terminal cards serve their frozen snapshot. Posting is a human gesture behind an inline confirm naming the destination.
- **A finished card says whether it still owes the repository** (`integrationPending`). Completed project cards read Not committed, Local commit only, or PR not merged / Pushed, not merged — from the `publication_events` ledger, never a live git call. A merged PR reads nothing, and an exploratory workspace reads nothing. A local squash is deliberately not publication. The chip is amber: this card wants a person.
- **A stopped card says it stopped** (`errorActivityLabel`, `liveBorderClass`). An error border outranks attention rather than falling through it; the card, list row and detail carry a **Stopped with an error** chip. An empty `last_error` still says "Stopped" and says the reason is missing.
- **Publication actions follow the card, not just the git state** (`publishRelevanceNote`). The panel reads the card's `kind` and `intent`: an investigation, research or explore card keeps only Commit, with one sentence saying why, and hiding rather than disabling is deliberate. A commit stays available to a finding because the fix that came out of it is real work.
- **Manual Git changes from Done** (`publicationStatus`, `BuildDetailBody`). A completed card inspects its worker checkout and makes a host-local commit. The checkout picked in BB stays authoritative; a default-branch action says plainly that BB cannot fetch, merge, push or create a PR. Feature branches keep PR-ready/draft/merge controls; local squash is unavailable on the default branch. Every write is rechecked on BB's host and kept in card-local history; detached HEADs, non-Git folders, unavailable hosts, failing checks and missing approvals fail closed with the next actionable explanation.
- **Push now, tracked in the panel** (`publicationPushTerminal`). The confirmed action runs `git push` in the card's environment and streams it into Push shells: Pushed, failed (exit), Running, Waiting (legacy), Ended. One active shell per card; each carries Copy terminal ID. A result refresh follows automatically, Check result re-checks, and a swallowed send failure reports an error instead of a false success.
- **Git changes layout.** Saved → Publish → On GitHub, one status line each, buttons in their own rows. The outcome line states the remote truth ("not pushed yet" / "pushed to origin").
- **On GitHub links** (`lib/remote-url`). The remote is parsed from git's own `To <url>` push line. View branch always; Open pull request when the base differs. GitHub only — other hosts show no links rather than wrong ones.
- **Sync & push** (`publicationPullPush`). A rejected push offers `pull --rebase` then `push` in the card's checkout (linear history, no merge commits). A conflicted pull aborts itself (`STELOW_SYNC_ABORTED`), leaving the checkout unchanged, and the panel names the manual exit.
- **Local commit outcome and review** (`publicationCommitDiff`). After a local commit, Done cards show a success state, current HEAD, copyable SHA and a read-only BB commit diff with collapsible files, plus what remains (push in a watched terminal, PR via the provider). The viewer opens only commits recorded in that card's publication history, never an arbitrary Git browser.
- **Interface Contrast contracts.** Receipts separate agent evidence from human authority, preserve Shape and Scope Map versions and carry disposition routes. Scope X-ray is a read-only server projection of approved nodes, edges, provenance and freshness; what the card draws is `lib/scope-xray-presentation.mjs`. The X-ray reads the approved map (`<stateDir>/scope-map.json`, written at `scope`) while the progress track reads the execution tracker (`stelow.json`), so an approved map with nothing tracked says so rather than "still shaping". Freshness is said once, in the header; raw contract words never reach the card; the dependency graph sits behind a disclosure. Refactors with more than one delivery scope need an approved Scope Map before execution; one-scope refactors stay lightweight. A `reaction` boundary withholds its options (captured before synthesis) and a `confirmation` boundary keeps them; a receipt reports its own stale-artifact set, and `human` is not a stage. A running run says where live progress streams; a paused or finished one points nowhere.
- **Decision enforcement (receipts as permission).** Native start carries `decisionReads` (capped at 5, omitted ids named, empty when nothing covers). Contradicting a live receipt requires a challenge naming it; stale or superseded receipts route to reconfirmation, never challenge. Freshness is version-bound (`freshnessOf`); supersession is an explicit chain (`resolveLive`); two live receipts contradicting on overlapping scopes surface as conflicts instead of letting the next agent pick. Legacy receipts without the new fields fail closed: always served, always live.
- **`bb stelow decide` (host-minted decision receipts).** The worker proposes, the host records: `--selected`, `--rejected`, `--scopes`, `--reason`, `--supersedes`, `--challenge`. Reviving a rejected option or overturning a live pick without `--challenge` refuses with the exact re-run flag. Each receipt stamps the card's `shape_version` and leaves a trail comment naming winner, losers and receipt id. Receipts persist in `<stateDir>/decision-receipts.json`, loaded fail-soft. The Scope X-ray header carries one decisions sentence, labelled **Decision receipts**.
- **Settled decisions on a build card.** A closed section lists the decisions in force for the project, read from committed Markdown files under `docs/settled/` at one commit — never from the gitignored `.stelow/` store, never from an uncommitted file. A record whose `status` is not `active` is absent and is counted, not merely dropped ("2 settled · 1 retired"); a project with no record and nothing retired renders no section, while an all-retired corpus still renders. Defects render as refusal rows naming file, field, value and fix. The summary shows the active count (including 0), appends the refusal count, shows no number at all when the read failed, and carries the corpus's age span; above the 25-row cap it names the page. The subtitle names the commit read, says uncommitted records are not shown, labels a branch view and a gone checkout, and says the decision receipts counted elsewhere are a different set. A record is a Markdown file with this frontmatter:

  ```markdown
  ---
  id: panel-reads-committed-records
  title: The panel reads only committed settled decisions
  status: active
  author: deploy
  date: 2026-10-28
  supersedes:
    - panel-reads-any-decision-file
  ---
  ```

  Write one when a decision would otherwise be re-litigated by someone who was not in the room: a scope boundary, a policy, a construction choice with a named cost. Do not write one for a task, a status, or anything the code or the run bundle already answers — the section exists to answer "what is still settled", and a corpus of chores stops answering it. Two records under `docs/settled/` are the worked example.
- **Scope Mapping in Explore** (`scope-mapping`). Explore runs the method as one focused technique: `explore-scope-map.md` first, optional validated `scope-map.json` evidence. The result stays a draft until an approval receipt exists; Explore never creates a second Build stage. Guide: `docs/interface-contrast.md`.
- **Interface Contrast in Explore** (`interface-contrast`). A bounded comparison against a preserved first reaction, ending in a recorded pick. Explore renders the same `DetailQuestionSections` Build uses, so structured questions work there; it cannot own a decision that becomes a build, and it dispatches a skill rather than a recipe. The contract requires the three sections the method names and at least two option headings, matching the stems real briefs use (`Option A` and `Proposal A` both occur).
- **One deliverable filename per technique** (`primaryArtifact`, `lib/research-artifacts.mjs`). The prompt asks the same resolver the checks ask, so a technique cannot switch its own verification off by naming its own file.
- **The first reaction comes before the interface synthesis** (`INTERFACE_PICK`). The gate pick is a decision after the comparison, never a substitute for the reaction the comparison answers.
- **An option's letter never routes it to a different option's section.** The letter fallback fires only on a bare option marker, never on a heading that describes an option.
- **When a stage registers several documents, the one that names the options wins.** Candidates are scored by how many of the ask's options they contain, with manifest order as the deterministic tie-break.
- **Exploratory cards** (`createCardInternal`). "Don't work in a project" gets an isolated persistent workspace under `~/.bb/stelow/exploratory/<cardId>`, backed by the "Stelow exploratory work" project.
- **Turn into project** (`promoteCard`). Creates a real BB project from the card's workspace; files stay in place and the worker continues from its stage. Offered only when the workspace holds source material.
- **Workspace recovery** (`workspaceRecovery`, `attachRecoveryCheckout`, `lib/workspace-recovery.mjs`). One evidenced next step: promote (real source is here), review a worker-reported checkout, choose between reported checkouts, or state that only documents remain. Only registered projects on the same host that the worker named become candidates, each verified with uncommitted Git evidence. Attaching records project, branch, HEAD and changed-file count; it never moves files, stages, commits or pushes. Seeded scaffolding (`skills/`, `data/`, `.stelow/`, `stelow.json`) is never mistaken for source.
- **Recovered-diff integrity.** A recovered checkout is re-validated against the Git root the person attached before the diff renders; a root that moved refuses the view. Build receipts name the host-verified Git root and exact HEAD, so a copied or stale receipt cannot mark work Done.
- **Recovery audits are real Build cards** (`createRecoveryAudit`). One idempotent Build card in the registered project; the original exploratory card stays an immutable mismatch record and both cross-link. Loose folders and patch/diff/bundle paths are listed as preserved evidence and never auto-applied.

## 2. Orient myself
*When I open Stelow, I want to see everything and find my card.*

- **One panel, five tracks** (`StelowPanel`, `STELOW_TRACKS`). One sidebar row with Inbox / Build / Research / Explore / About tabs (subPath-routed, last tab remembered); names, icons and routes come from one table, and a card link resolves its track live. The three card kinds live in `lib/tracks.mjs` (`normalizeKind`), as do the Bucket/Doing/Done lifecycle and worker bands — never scattered ternaries.
- **Board** (`BuildPanel`, `moveCard`). Columns are the phases of the synced catalog plus Done/Archived, labelled by `PHASE_LABELS`; the Bucket is not a column. A column has a floor and no ceiling (`min-h-40`, no height class) and the board is the only surface that scrolls — no inner scroller, so the last cards are never hidden behind a scrollbar. A collapsed column keeps the full-height rail (`md:self-stretch`). Desktop and phone behave the same way. Pinned by `tests/board-column-alignment.test.mjs` (no inner scroller, a collapsed column still stretches) and `tests/kanban-mobile-layout.test.mjs` (both board grids own the overflow).
- **A drop that changes nothing changes nothing.** A move to the position a card already holds is a silent no-op, and a move into a phase the card is already inside refuses, naming the stage it is at and the stage re-entry would impose. Nothing takes a card out of `archived`; a card already there accepts a drop on its own column. Stage progress moves by doing the work.
- **One state language** (`components/board/board-cards.tsx`). Tiles and the open header share ordered pills: board location, lifecycle state, worker state, workflow type. One state, one chip — a stalled card is never Paused twice; the predicate is `cardIsStalled` in `lib/card-stall.mjs`, read by the chip, the amber border and the Resume button together. The project rides one muted line, and a stall carries `idleDurationLabel` from `last_idle_at`, with the exact timestamp in its title.
- **Bucket** (`components/board/card-gallery.tsx`). Cards with no worker: a per-track header button opens an 80vw × 80dvh gallery modal (internal scroll, one-to-four column ladder, top-aligned). The control band (order control, Check button) scrolls away with the title and is absent when the bucket is empty. Moving a card that already has a worker into the Bucket is refused with a named exit — archive it or move it to a phase. An empty Bucket is a composed block with one primary action that opens the creation dialog parked; a hill pile's gallery renders it with no button at all, never a disabled one.
- **The bucket is ordered by what the reader came to find** (`lib/bucket-order.mjs`). Last changed (default), oldest, newest, and worth doing first, in one `<select>` with a native control underneath; the choice persists per reader in `localStorage` (`STORAGE_KEYS.bucketSort`). A hill pile, one position rather than four orders, gets no control. The value order is a pure, reproducible score (`orderBucketCards`) with caps on every count (three cards, three files, two named cards, three months), and each tile prints the reasons it placed there, carrying the points it contributed — `named by 4 cards, 3 counted`. A zero-point reason is not printed. The board column keeps the default order: a control inside the modal never reorders the board behind it.
- **The bucket tells you which parked cards are duplicates or already done** (`lib/bucket-triage.mjs`, `server/runtime/bucket-triage.ts`). One **Check bucket** button compares the parked cards with each other and with master and prints a verdict per tile with its evidence. Three deterministic answers, no model call: a **duplicate** (token containment, gated at 0.55 with a floor of three shared words), and a quoted string that is **present**, **removed**, **unmerged** or **never** committed. The wording is `possibly done` on purpose. Only `possibly done` lines may be quoted in this file: the check greps its own repository, so a string printed here becomes evidence for itself on the next run. What it cannot check (supersession, breakage, prose-only features, creation-time checks) is listed as **Not checked**; the header says when the sweep last ran, and an unchecked bucket never reads as a clean one. Nothing archives, deletes or moves a card.
- **The header explains the board at any width** (`PanelHeader`; `tests/panel-header-responsive.test.mjs`). One shared component for Build, Explore and Research: the explanation never shares a row with a button at any width. Below `lg` it is title, explanation, actions; from `lg` a two-row grid with the explanation spanning at `max-w-prose`. The touch scroll hint runs to `lg`, and the loading skeleton reserves the same shape.
- **List view.** The same cards grouped by column, toggled by a quiet icon beside the filters. Filters are multi-select facets shared by every track (project, stage, type, status, activity), with removable pills, empty meaning all. The picked view (board, list, hill) persists per track; closed tiles and rows name the executing scope, and the open card names the first in-progress scope explicitly.
- **The control strip sits on the board, and the board can expand** (`components/panels/build-control-strip.tsx`, `build-board-zone.tsx`, `build-panel-view.tsx`; `tests/board-expand-mode.test.mjs`). The strip is the last row before the columns. `Expand` takes the zone onto the viewport (`fixed inset-0`, below dialogs and drawers) and renames itself `Restore`; `Esc` restores too, except while select mode is armed or a dialog or the filters popover owns the key. The mode is component state and is never persisted — a remembered full-screen board would greet the next visit in a size nobody asked for.
- **Hill view (Build track).** Filtered cards as dots on a figuring-out/executing curve; research and explore cards hide the toggle rather than pile every dot at zero. Position derives from board data alone (`lib/hill-position.mjs`), x is exact and never jittered, dot area grows with slice size, and crowding becomes count pills at the leftmost card. Click-only: a pile opens the shared gallery, a dot opens its card; hover previews nothing. Archived cards are off the hill, Done counts as done, and progress is never a percentage. Animations honour `prefers-reduced-motion`.
- **Card keyboard** (`components/board/board-cards.tsx`). Enter/Space opens a focused card's detail, W opens its worker thread; the handler is bound to the card surface, so typing in nested controls never navigates. Esc or Back returns with that card focused.
- **Filters** (`FiltersBar`). Project, stage, intent, status, activity and needs-attention with reset; the chip badges the active count. The header's attention count turns on the needs-attention filter. One shared bar: Research renders the identical popover, pills and checkbox, never a forked row.
- **Review queue** (`components/board/review-queue.tsx`, `lib/review-queue.mjs`). A board-chrome trigger (count and oldest wait) opens a fixed rail, so no column narrows. A row states four facts: the card, its gate and who owes the move, and the wait. What the data cannot support is not printed — no dash for a number, no legend. An empty queue is one line, `Nothing is waiting on you.` A failed read is a dash plus one `Could not check what is waiting` line with a retry, never an empty queue.
- **First-visit setup, not tours** (`components/settings/preset-onboarding.tsx`). Each track opens a one-time setup dialog about agent presets; Build adds run knobs and review gates as board defaults. Preset setup counts across tracks, and opening Agent Presets never dismisses the setup underneath. Each track owns its preset band, so a default never leaks into another. **Model tiers are bands of their own**: the upstream `model_hint` is consulted ahead of the phase band (23% of stage time sat in `economy` stages on the default preset), and an unset tier falls through to the phase preset. Dismissing never nags again. Setup reports the optional BB Workflows plugin and offers an explicit install or enable action without hiding the sequential fallback. Inbox teaches with a ghost sample row — no badge or history pollution.
- **Sidebar badge** (`lib/plugin-update.mjs`). Unresolved actions and unread completions, always agreeing with the Inbox's Needs attention list. A completion is emerald review work, not amber; it clears when its Done card is opened. Per-tab counts exclude terminal outcomes and the Bucket (which carries its own count). One shared update signal drives the sidebar accessory, About tab badge, About header and status box from a single store.
- **About tab** (`AboutPanel`). Two sections — Stelow (upstream) and this plugin — each with its paragraph, repo link and version. The identity mark is served as a data URI over `aboutLogo` with a silent text fallback. The update verdict is one tone-coded status box (`role="status"`) owning the whole flow: verdict, apply action with confirm, reload warning and freshness check. A failed fresh check keeps the last known verdict; the apply is timeboxed so the reload becomes an honest "reloading" message, while genuine failures keep the error tone (`role="alert"`). The line names the RUNNING build next to the published tag, and one comparison (`updateComparison`) decides current, behind, ahead or unknown — a failed lookup is unknown, never "up to date". Versions read as tags, never commit shas. Path installs get the checkout pull + rebuild + reload path; other sources get a no-checkout variant. Mount-time reads share one in-flight check with a one-minute reuse window. Reset onboarding replays the setup dialogs behind a two-step confirm.
- **BB Workflows status** (`components/settings/about-panel.tsx`). About and first-visit setup report the built-in plugin as installed, disabled, starting or ready, naming durable native execution, resume, cancellation, structured outputs and safe fan-out. Install or enable actions appear only when the host needs them, and the sequential fallback stays visible.
- **Open on an execution run lands where you can see it.** Each run's Open deep-links into the card and now brings the run to the middle of the viewport with a ring on the opened row. Row id and link target come from one shared helper (`executionRunRowId`, `executionRunFocus`) — borrowing the link's target put the same id on the row and on the card's question section.
- **A run's row can answer why it failed.** A row carries a disclosure with the host's run id, failure reason, start and end times, retry lineage and adapter; a run a deep link just opened starts expanded and stays closable. A failure with no recorded reason says exactly that. Durations use the card's `formatDuration`, and the header reports outcomes ("1 failed · 2 succeeded"), never "0 active".
- **A stopped run says so in the card's words, and offers its retry there.** A stopped run reads as one sentence in place of its status label, on the row and outside the disclosure, from a family in `lib/run-failure.mjs` (`runFailureKind`) — a verifier with no report, a cancelled run and a failed build have different remedies. The host's text stays under **Failed with**. `Retry run` sits on that row and calls the same lifecycle retrier; a cancelled run at the current stage is offered its retry. Which rows carry the door is one derivation (`retryableRunIds`) — the newest stopped run of a stage — and none is drawn while a run at that stage is queued, running or waiting, because `startNativeStageForCard` refuses a card that already owns an active run. A failure a later run finished after reads as **Resolved** (`resolvedFailureRunIds`). No automatic retry was added.
- **Empty agent dispatches get one retry, then a named cause.** An empty resolution is re-dispatched once; a rejection is recorded per task and folded into the thrown error, so the worker reads the cause. The established suffix survives only when no failure was captured.
- **Every fact on the card has exactly one home.** The hero's title is the authoritative state line, the question section owns its decision count, and the progress hint is the scope tally with its action button. A fact stated at the top must be stated where it is decided, and nothing above a section may repeat what its hint already says (`card-information-hierarchy`).
- **A scope row is the one place its work is read.** A scope row nests, closed until opened: the runs started while it was open (`ExecutionRunsSection` on that subset, so retry, cancel and deep links work), the files written then, and — for a rework scope — the finding it amends with its disposition. A run carries a stage and a scope carries none, so the row claims only **the work that happened while this scope was open** (`lib/stage-summary.mjs`), never "the run that executed it". A scope whose records bound no window gets no window and says so; a run in no scope is named in the stage section. The `Artifacts` inventory still lists every file — the scope says when it was written, the inventory owns review marks and the ledger. A scope with no tracked tasks says why on its own row; a scope never reads as empty. **Gaps and rework stops being a section**: a gap is read inside its rework scope, and card level keeps one line with the tally, whether Done still waits, and every finding no scope row can carry. A count without its sentence is the regression this line prevents.
- **The stage reference is a dialog, not seventeen rows of page.** It opens from one compact control in the stage section's header and renders in the shared `Dialog`; `stageSummary` stays its only source, so chip and dialog cannot drift.
- **Finished runs are history, so they collapse.** The run list is a disclosure: open while work is in flight, closed once nothing runs, open again when a deep link names a run. The outcome tally stays in the header.
- **A named vocabulary, and a design system that is a list of tests.** Three disclosure families (SECTION, ROW, LINK) and five named type steps replace seven summary paddings and two different constants called `DISCLOSURE_SUMMARY_CLASS`. `TEXT_SECTION` sits at 11px, below `TEXT_META` at 12px, because uppercase letter-spaced headings read smaller while still commanding the eye; `TEXT_TAB` is a real fifth role. A `DESIGN.md` was written as the index and deleted: nothing loaded it, and a design rule with no test does not belong in one — its unique content lives in `AGENTS.md`.
- **One surface, and one rule for opening.** `SECTION_SURFACE` is a token, not a convention: sections differ by TONE, never by a different border. The hero keeps the one deliberate exception (more padding and a tone). `CardGaps`, `ScopeGaps`, the research/explore quality panels and the workflow map use the shared pattern instead of a second implementation.
- **History does not get the first screen.** `startsOpen({ live, blocking })` in `components/disclosure.tsx` names the only two exemptions; everything else is history the reader asks for — the files the request named, the workflow map, past gaps, a "nothing to report" quality panel. A preview opens while starting or running because then it is the live surface. Counts stay in the hint, so closing costs the list, not the number.
- **Review tools lead a finished card** (`components/detail/build-detail-body.tsx`). The diff and publication panel lead a completed card; an in-flight card keeps them below, where there is nothing yet to review.
- **A failure reaches the card as the reason the host gave** (`server/workers.ts`, `failureCauseFromEvents`). The signature carries the reason, the code stores it once, and the log reads back the row it wrote — no more "failed with native status queued". When the host gives no reason, the card says "the host reported a failure without a reason", a gap about the reason rather than a claim about a state it just knew.
- **The card holding your file is a link, not a sentence.** The lock record is the truth (`lib/lock-blocked`); the sentence is derived from it and the holder's id rides alongside, so the inbox row links the blocker. A link parsed out of a sentence eventually points at the wrong card and still looks right.
- **The card log is named for what it is.** "Notes for the agent" (`addCardComment`, `target: "card"`) appends a note the worker reads on its next poll — there is no live channel, and the thread (the real conversation) moved into the section header. No capability was removed; the ambiguity was the feature.
- **Catch up** (`CatchUpSection`, `catchUp`, `lib/card-catch-up.mjs`). A deterministic delta over rows the card already wrote, anchored on its newest read or its creation, and the surface says which. Empty is one sentence. Loads on demand; the facts always render, and a generation-tier model may only REPHRASE them (`lib/card-briefing.mjs`), forbidden to infer progress or quality. Every failure path degrades to the facts, and `STELOW_COMMS=0` removes the prose, never the facts. A question row becomes an ANSWER only when closed as answered — `superseded`, `completed` and `archived` are the card closing, not a person deciding. The fact's text is the recorded question, never the inbox row's `summary`. Artifacts are deliberately not a fact kind: the manifest carries no registration time.
- **Build stamp** (`buildInfo`). Both versions on the About tab, so reloads are checkable.

## 3. Decide and unblock
*When the agent needs me, I want to answer or approve fast.*

- **Inbox** (`InboxPanel`, `listNotifications`). Needs attention (question/error/paused, read or not), recent completions, an all-clear empty state, resolved history, and per-item **Mark as read** / **Set aside** with **Bring back**. Read and handled are different facts: a read question that is unanswered stays in Needs attention and in the badge. The vocabulary is a notification's, never a card's — "Archive" stays a card's fate. An unopened completion reads **Ready for review** until its Done card is opened. Archiving a card closes every open row, completions included, and completion does not; rows are resolved, not deleted, and `read_at` is never set for work nobody saw. One timed-out batch counts once, keyed by the batch. Severity chips that restate the row's own label are suppressed; chips that add information (stall age, error counts) survive.
- **The list holds still while you read it** (`lib/inbox-stable-order.mjs`, `use-stable-inbox-order.ts`). The order freezes while the reader is looking: a row that gains severity keeps its place, a new row joins at the end, and an **N updates · Show** control puts everything where it belongs. Nothing is hidden — a held list that hid an arriving wait would be the phantom-wait bug — and changing a filter adopts that list's order at once.
- **Severity tiers** (`lib/inbox-severity.mjs`). Stalls past 72h, repeated errors and week-old actions escalate first, with reason chips and an escalating mark. Tiers reorder only: the badge still counts every open action, resolved history stays chronological, and nothing is ever filtered. Scored at write and on the reconcile sweep; thresholds live in one file.
- **Early question sync** (`kickQuestionSync`, `lib/question-sync-kick.mjs`). The ask kicks one sync ~1.5s after it starts — idempotent, fire-and-forget, skipped on empty observations so it never resolves open rows as superseded — and the tick stays the backstop. Answering publishes `inbox-changed` when rows actually resolve; a silent answer (unknown ids) stays silent.
- **Verify blockage** (`VerifyBlockageNotice`, `verifyBlockage`, `lib/verify-blockage.mjs`). A card parked on open questions after a failed verify says whether the failure is still the one to act on: `stale` (tree moved — resume to re-verify), `confirmed` (failed on this exact checkout), or `clear`/`unknown` (renders nothing). The decision stays human; asked lazily on the decision hero, never on the open-card path.
- **Severity bump** (`maybeBumpSeverity`). With the router in Decision API mode, the sweep judges up to 3 unjudged routine items per tick with one yes/no; confident blockers are promoted with a `model-judged` chip. It never demotes, resolves or re-judges, and failures keep deterministic tiers standing.
- **Concurrency, before it collides.** Two scopes fan out only when their transitive file sets are pairwise disjoint, and a scope with no declared `target_files` **refuses the batch** (`PARTITION_UNDECLARED`, naming the scopes) — an unknown footprint is not a smaller one. A single undeclared scope still runs. The card shows **Shared files**: which of its files another card holds, which scope, and when the lease ends, from the same claim ledger; it renders nothing under a managed worktree, and a lapsed lease is named as lapsed. An empty claim list is stated once.
- **Other agents in the same checkout.** A thread outside Stelow never acquires a claim, and the built-in fallback preset points at the shared project checkout — so the same **Shared files** section carries a cross-thread half. **Check for other agents** is a control (~0.6s thread list plus one `git status`), never on the open-card path; a managed worktree answers `isolated` and renders nothing; the thread list is cached 30s. It names **who is here** and **which of the files you hold are dirty**, never which agent touched which file, and only the count of other threads — no ids or titles. The four questions are asked in one order and an unmeasurable fact outranks what sits behind it: an empty checkout is `no-threads` whatever the card claims. `unknown-footprint`, `no-checkout`, `unavailable` and `unreadable-tree` are all in `EXPOSURE_REASONS` and none renders as "No other agent is working in this checkout." The on-disk `lock` lives in each card's own state dir, so it gives **no cross-card protection**; nothing here mediates `git reset --hard`. It is a report, not a guard.
- **Question recovery** (`components/conversation/question-batch.tsx`). A worker waits only for a real card form: a live structured ask or the durable interrupted-request recovery form. A stale chat message or split proposal cannot hide progress; submitting the same ask once when no form is visible is safe, and the host rejects actual duplicates. A specific question supersedes a generic paused notice or a raw error for that card. Recovery says the initial request was interrupted, that there is no deadline, and that the saved answer resumes work — never the internal `timed-out` state as a second title.
- **File-claim coordination.** Cards sharing one checkout claim files through a workspace-level registry: a card that hits another live card's file parks that scope (no retry loop) and gets a paused Inbox event naming the holder and the automatic unlock; the host resumes exactly the waiting cards with an agent-only nudge. Done, archive, cancel and delete release every claim; a lease is renewed while its card is supervised, so expiry reaches only a holder nobody is watching. A takeover records the previous holder in `stolen[]` and leaves a trail comment.
- **A lock is visible on the card, not only in the Inbox.** The open card names the files a scope holds and the file another live card holds from it. One read feeds both (`lib/scope-claim-room.mjs`), and `lib/lock-blocked.mjs` derives the Inbox row, the card's wait and the scope line from that record. A card blocked by contention says so in the hero — paused on another card, not stalled — with the holder named and the wait in amber. A scope with no state dir has an unknown claim, and unknown is never a fault.
- **Split choices are unambiguous** (`components/conversation/batch-answer-body.tsx`). Candidate deliveries are checkbox cards; **Keep as one card** is separated and mutually exclusive. Selecting every delivery archives the parent after creating children; partial selections leave its remainder. Timed-out answers keep every selected value and record split approval, and a live outcome notice names what will happen as choices change. The host rejects a contradictory answer even if it did not come from the panel.
- **Question presentation is semantic and language-consistent** (`lib/question-presentation.mjs`). Every question carries a `standard` or `split` kind from the host interaction through durable recovery, with a safe legacy fallback. Shared copy is English-only; the host rejects Portuguese structured content before it reaches a card.
- **Unread is a view, not a work state** (`components/panels/inbox-panel.tsx`). Every tab has an `All updates` / `Unread only` filter that narrows the view without changing the badge or hiding a read-but-unresolved action.
- **The answer and its wake are two facts** (`lib/answer-delivery.mjs`, `server/runtime/answer-resume.ts`). Both doors commit answers first and wake second, and the host answers three ways: `sent` (no line, the card's activity is the receipt), `queued` (card on `held` with the host's hold sentence), `refused` (card idle, host reason plus the exit "Resume the card; the answers do not need re-entering"). The verdict rides the RPC result and the CLI stdout/`--json`. A dispatch nobody could read renders as "the host did not say", never as delivered: the answers are certain, the wake is not.
- **A comment written while answering rides the answer** (`lib/answer-feedback.mjs`, `server/runtime/answer-feedback.ts`). A comment written while the card waits is saved and left uncarried; the answer's resume prompt carries it under **Feedback written while answering**, and only a landed dispatch marks it carried. A native run gets it as `context.resumeFeedback`. Nothing is lost when no answer comes. The composer says saved, not "sent to the agent". One additive column (`comments.delivered_at`) survives a crash, a restart, or a mistakenly archived card.
- **A refused resume still settles what was answered** (`server/runtime/answer-resume.ts`, `answerQuestions`). When a native run's boundary moved on, the door settles the questions, the row and the card, and carries the refusal as the delivery verdict quoting the run's words with the exit. Same rule as a refused thread dispatch.
- **Structured questions** (`ask`, `answerQuestions`, `answerExpiredQuestions`, `BatchStepper`, `QuestionForm`). Blocking single/multi-choice asks answered in one sitting: a stepper (N of M), radio or high-contrast checkbox, a free-text Other, and an explicit Skip. One atomic submit — one worker resume, one inbox resolution — and it stays unavailable until the whole batch is answered or skipped. Timed-out batches follow the same all-or-nothing rule. Workers batch independent questions into one `bb stelow ask` call; dependent ones stay sequential. Timed-out asks stay answerable inside the open **Waiting for you** section, Submit-only and with no skip, **except on terminal cards** (`isTerminalCardStatus`), whose asks closed with them — enforced at every layer, because the CLI and RPC reach the same handler.
- **Answering is also programmatic** (`bb stelow answer --card … --question … --answer …`). It applies the card form's exact rules — atomic per door, contract consumed, outcome in the trail, worker resumed — and addresses a recovery question as `expired:<id>`; live and recovery questions are answered in separate calls. An unknown flag refuses rather than being ignored. A group may declare `--contract <id>` (validated against the stage checklist, recorded raw when unreadable).
- **Opt-out confirms preselect.** `--selected` after an `--option` starts it checked (multi-select only; single-select refuses it, and stray flags read as unchecked). Empty means none: submitting with nothing checked records an explicit none, while a single-select radio with nothing picked stays unanswered. Scope confirms carry `--tag scope-adjust` and the host enforces `--multiple`, at most six options, at least one `--selected` — and in review mode Auto the ask is refused outright. Unknown modes fail open.
- **Asking whether something is pending needs no question.** `bb stelow status` appends `open-questions=<n>` per card. A card whose live read fails omits the column rather than printing `0`, and a Done card omits it even when `expired_questions` holds a row.
- **A preview is closed by default**, and closed means the control alone — one labelled **Show preview** button (shared chevron, `aria-expanded`). A `mermaid` preview uses "Show diagram" and draws whole when opened. **The option description is rendered whole**, not cut at 140 characters; the worker is told to keep it under 500. The staleness notice leads with what it means and collapses touched paths behind "N files touched". Options carry `preview` (never a second copy of the description) and `artifact`; unresolvable paths degrade to no affordance and never block answering. An option with no artifact inherits the first sibling's, marked with a Shared chip; the stage-manifest recovery is marked the same way, because a row claiming injected evidence as its own is the lie that chip prevents.
- **A question the card already answered is never asked again** (`lib/question-contracts.mjs`, `lib/workflow-config.mjs`). An entry declares the config key that answers it (`answered_by_config`: `quality`, `exploration_count`, `review_mode`), and `requiredForStage({ config })` returns `kind: "skip"` with the reason instead of a question. An ask declaring such a contract is refused with the same sentence, and a skip never blocks its stage. Only what the card declared counts, and a question no configuration answers is still asked and still gates: setup's review-mode declaration and `assumptions-confirmed` at shape. Rows that declare no `gate` are owed on the gate-set path too, and every row carries a receipt so `checkAdvanceContracts` fails on an unanswered question rather than failing open.
- **A card question is this plugin's own** (`pendingAsks`, `lib/ask-timeout.mjs`). The Inbox selects this plugin's id and the `stelow-question` renderer, so a native question is never rendered or answered with Stelow's shapes. The timeout is a plugin setting (**Question timeout**, 30 minutes–7 days, default 1 hour); `STELOW_ASK_TIMEOUT_MS` remains a test/ops override and a malformed value falls back instead of becoming `NaN`.
- **An option opens at its own section** (`components/detail/option-section.tsx`). The viewer scrolls to that option's own heading, matched on three routes (heading carries the label, label carries the heading, or both name the same letter); no section means nothing is shown, never another option's words under this option's name. The same matcher decides the text scan and the heading comparison. When no rendered heading exists, the option's section is lifted and shown above the document.
- **Conditional options declare themselves** (`--needs-note`). A pick needing elaboration marks the option, and submit waits until the note box is filled — one shared rule (`submitBlockReason`) for the footer gate and the per-note hint. The flag travels explicit-true-only; the note box is per question while the flag is per option, so only the picks that need elaboration block submit. The row carries a "Needs a note" chip before picking. Path validity has one pure definition (`normalizeAskArtifactPath`) shared by parser, server and thread renderer.
- **One brief, open in the viewer** (`EmbeddedBrief`, `sharedQuestionArtifact`). When every option carries the same document, the question shows one button above the rows and the rows hide theirs; genuinely different documents keep per-row buttons. It is a button, not a disclosure: the shared viewer is the only surface that renders diagrams, follows relative links, and quotes a passage back. When the attached document names none of the options and a stage document names some, the host opens the latter (`artifactCoverage` in `server/runtime/ask-artifacts.ts`); a documented approval naming neither keeps its attachment. Threads (no viewer) keep the filename span.
- **Human titles on question copy** (`applyScopeLabels`, `lib/scope-labels.mjs`). Templates lead with outcomes and titles while scope IDs stay in artifacts and receipts; the card maps stragglers at render (first title wins, unknown IDs pass through). Display only: receipts, contracts, staleness and the answer doors keep the exact worker text.
- **Decider language on questions** (ask-patterns rule 11, `decider-language`). Short plain words — no stage slugs, file handles, recon counts or brand names; documents are named only to open or approve, and evidence travels in preview/artifact. Pattern 1 requires a recommendation and two sentences of context at most. The user-facing vocabulary is Stelow's own.
- **Pick composes with note** (`toggleSinglePick`). The pick toggles without touching the text and both travel in the submitted answers; split proposals keep their exclusivity. The Other box is a note box ("Note — or your own answer instead").
- **One choice means one** (`lib/question-single-pick.mjs`). Choosing a second single-select option replaces the first (re-picking the current one clears it), and the server refuses a batch with two declared picks — a stale bundle or retried request cannot slip past the UI. A pick plus a note still passes.
- **A radio stays a menu, not a questionnaire** (`lib/ask-shape.mjs`). Every ask is checked: a radio over six options is refused with the multi-select redirect named, and a single-select may recommend only one of its own options. Multi-select confirms are untouched.
- **A disabled submit says why** (`lib/question-progress.mjs`). The footer names how many questions are still open and the door the reader has: answering, and skipping only where the skip control is rendered (the recovery form shows none, so it never promises one).
- **Gate receipts, one writer** (`server/runtime/gate-vocabulary.ts`). A gate is approved by its receipt under `.stelow/approvals/<dirHash>/`; the host reads the directory and never writes to it. The worker writes the receipt, so the fact has one author and one home. The read walks the workflow's whole state dir, so "the gate artifact does not exist yet" means the document really is missing.
- **Workflow classification** (`server/runtime/card-mutations.ts`). The type is corrected freely while a card is in triage (`updateCardIntent`). After triage, **Card actions → Reclassify workflow…** starts a fresh worker from triage on the new route; it never changes only the label beneath an existing plan.
- **A question can name the cell it came from** (`lib/contrast-artifact.mjs`, `lib/premise-staleness.mjs`). The scope stage writes `contrast-matrix.md` in one `stelow-contrast` fence; the host parses it back — a filled matrix asks nothing, a blank cell asks one question, a shared affordance asks whether it is one feature or two. Every derived question carries its `premise` and `reversal_cost`; a question without a premise is refused by name. An answer whose premise a rewind removed is still recorded but claims no contract, and the trail says which cell is gone. Older questions keep working untouched.

## 4. Follow one card
*When I open a card, I want the full picture without reading the thread.*

- **Board cards** (`CardHeading`, `CardRetryButton`). The requested outcome is a full-width wrapping heading; Build cards name their stage and workflow type below it, never the column or a duplicated lifecycle label. A parked Bucket card reads Not started and claims no checkpoint. A blue live border means a worker is executing, amber means it waits on the user, so neither needs another tag. One failure chip from two sources: `Stopped with an error` (worker thread stopped) beats `Run failed` (newest host run), whose reason then lives only in Execution runs. The reason rides a tooltip, a tap/keyboard panel and the accessible description; the full text and retry live in the open card. The same hierarchy serves all three tracks.
- **Hero** (`heroFor`: decision/error/paused/working/calm). One sentence and one primary action per state, secondary actions as real buttons. The decision state always offers Open thread and names a concurrent worker error inside itself, with Retry worker beside the question; answering clears the interrupted turn's failure, and an error arriving while a question is open is superseded at birth.
- **Stage section** (`components/detail/stage-section.tsx`). One section: the timeline of where the card is plus the runs that belong to no scope, replacing three siblings. The stage reference is a dialog opened from its header, not a region. What a stage means is derived once in `lib/stage-vocabulary-surfaces.mjs` (`creation-contracts.test.mjs` fails on a second reader). Chip states carry words and glyphs, never colour alone, and stay readable (muted text at 70%, the current chip keeps its ring with foreground text).
- **Workflow progress** (`ScopeProgress`, `ScopesList`) sits beside the stage section and never pretends to be it. Its scope rows are the one place a scope's work is read. Regions — checks, the approved map or draft, scopes, the files named in the request — each carry their own heading (`ProgressRegion`); **shared files** (`FileOccupancy`) and **activity** (`CardActivity`) are sections in their own right. A heading is a name plus a derived fact, never a written sentence. A scope draft renders in the same place with a draft tone until an approved map lands. Regions are named, not boxed: `SECTION_SURFACE` is reserved for card-level sections.
- **Progress detail.** Scope/task bars with counts, never percentages; "which scope is running" is named once as "Doing now". Dependencies are sentences naming target, direction and a **word** state (`done`, `running`, `not started`, `not on this card`) — never pills whose state is colour alone, and a target not on the card stays visible as missing (`lib/scope-dependency-relations.mjs`). Conditions several scopes share are said once for the card (`lib/scope-conditions-grouping.mjs`). A scope's task list leads its body with a heading and a real count.
- **Scope sync refuses rather than running untracked.** Entering execution with zero synced scopes while the spec carries scope blocks refuses loudly (`diagnoseScopeSync` in `lib/spec-scope-reader.mjs`, `doneEligibility` in `lib/completion.mjs`): human headings (`### SCOPE-N:`) are refused with the rewrite plus `bb stelow sync-scopes` redirect, and `blockedBy` cycles refuse naming the loop. Scopes order contractually: start needs finished dependencies, close needs no open tasks, and `done` refuses otherwise with the marking redirect. Planned spec rows surface as the scope's **Unclaimed** rows, never counted; `scope done` and the advance chain refuse while rows stand unaccounted for, naming both exits (`server/scope-batch-gates.ts#taskReconciliationRefusal`). A scope with no tasks says which kind of empty it is, and no surface prints `0/N`. **A card with no scopes is only a fault when a spec said there should be some** (`scopeSyncNotice`): `no-spec` and `no-blocks` are silent, only `unsynced` and `human-dialect` name a fault and its way out — decided once in `lib/scope-sync-notice.mjs`.
- **Scope evidence and status.** Workers mark scopes through `bb stelow scope <start|done>` (single writer; terminality, containment and dependency order validated before commit). Each scope projects its acceptance criteria from `scopes/{scope-id}.json`, the Record mirror, live file-claim state and k8s-style conditions (`UnverifiedClose`, `NoRecord`, `ContractMissing`, `OpenChildrenOnClose`, `BlockedByOpen`, `DanglingDependency`, `UnclaimedExecution`, `ClaimLapsed`). Whether an unverified close blocks or only warns is the card's Acceptance-tests knob: Strict refuses without red proof, freeze and baseline; Advisory warns; Off skips. All derived paths resolve through one state-dir layout rule. The timeline never paints everything passed: off-route stages are struck through and mode-skipped stages show ⊘ with the reason. A completed card keeps Audit as its historical record and cannot reopen it; the current checkpoint is always inert. A stage that produced documents carries a count-only suffix, and the map is a real disclosure listing every stage with what it produces.
- **Files named in your request.** Only paths the request spells out that exist in the workspace — never a basename guess — six at most (`server/runtime/mentioned-files.ts`), and nothing when the request names none.
- **Artifact viewer** (`ArtifactViewerDialog`, `readCardFile`, `listCardFiles`). Read-only Markdown/source render, quote-a-passage excerpts, batch comment, inline gate answers. It lists the viewable documents in the current file's directory as chips and follows relative Markdown links, with Back. Reads and listings share one workspace jail (`server/card-files.ts`): a link cannot reach outside the checkout, and dotfiles and images never appear in the picker. A generated mockup (`.html`/`.htm`) renders as the PAGE, framed under `allow-scripts` without `allow-same-origin`; a truncated file is shown as source and says so. `.mmd` and `scope-map.json` derive diagrams with the bundled pele renderer (pinned v1.8.0, pan-and-zoom at view time), and a Markdown file renders its first accepted mermaid fence. There is no SVG artifact: an absent or refusing renderer falls back to source plus a playground link, never a blank box.
- **Artifact inventory** (`ArtifactGroups`, `groupArtifactsByStage`). Every artifact grouped by producing stage in canonical order; timeline badges deep-link into the group with a highlight ring. The trail never depends on the agent registering its output (`unregisteredArtifactPaths`): anything else the workflow wrote in its state dir is listed under **Produced but not registered**, through the same nested walk the board uses. `state.md`, backups, logs and JSON bookkeeping are never artifacts. Machine receipts group apart as **Evidence — machine receipts**: they never inflate the deliverable count, never serve as the review document, and carry the `evidence` role (`lib/artifact-roles.mjs`); the host's `audit.md` stays a deliverable.
- **A reviewed mark is bound to the version you read** (`markArtifactReviewed`, `artifact_reviews`, `reviewState`). A mark stores the artifact's `generatedAt`, so a changed file reads **Reviewed before the file changed**, leaves the count and asks to be reviewed again; a stale row offers **Clear**. The server resolves the fingerprint from its own list, so a client cannot make an old mark read as current, and a mark whose file is gone is ignored. A research card counts only the rows its Artifacts section renders, and an archived card shows marks without a control. The mark refuses nothing, answers no inbox event and moves no stage.
- **Diff review** (`cardDiff`, host `experimental_Diff`). The working tree vs HEAD, per file, inside the card — at the diff-gate and audit stages on active cards, and on completed cards whose tree went dirty again. Otherwise Git changes alone owns Done. Untracked files open in the viewer; non-repos and clean trees say so. Read-only: it never stages and never mutates the index.
- **Diff test and quality signals** (`formatAffectedTests`, `formatTestGate`, `formatQualityGate`). The Diff panel names the affected tests to run first (`sem`), pending test obligations and the quality verdict (`ripwire`), each one fail-soft line hidden when its tool is absent — a tree with no signal never reads as an error.
- **Preview** (`PreviewSection`, `previewState`/`previewStart`/`previewStop`, `bb stelow preview`). Detects the stack, starts the dev server on loopback in the worker's own checkout (the project source when the worktree is gone), and renders it in a sandboxed frame with Open in a new tab. The command, port, checkout and log are always on screen. Exposure is never a gate: a paired device uses the bb connect share URL, otherwise loopback, and the panel says which. One server per checkout, shared by cards on one source, capped at 3 running previews; a workspace with nothing to serve shows no button. A start that announces no address fails loudly after 60s with its log attached.
- **Optional tools** (`toolStatus`, `installTool`, About). Live presence probe for ast-grep, cymbal, ripwire, sem and xerj, with purpose and install command; everything degrades silently without them. Install is one click with explicit consent, an isolated installer environment and `~/.local/bin`, verified by re-probe, with per-row error and log, reinstall-as-update, and "Install all missing" behind a confirm (sequential; one failure never hides the tools behind it). Every install path is pinned and the pin is enforced — a versioned URL plus SHA-256, a named npm or Go version, or a checksum verified against the asset. `tests/runtime-platform.test.mjs` requires every installable tool to declare how it installs, a tool the methodology does not name is not advertised (`tests/host-tool-consumers.test.mjs`), and the pin is checked against upstream before a release. "Ready via npx" discloses on-demand dependencies as info only. Installed `sem` adds a one-line entity summary and `cymbal` a blast-radius line, each absent when the tool is absent.
- **Portable reconnaissance receipts** (`recon.sh`, `RECON_PROTOCOL`, `reconReceiptStatus`). Stelow preflights optional analysis tools from the target Git workspace and writes `context/recon-receipt.json`; a completed Build card without a valid receipt gets a non-blocking audit warning that names itself advisory, says what to do, and never presents a missing snapshot as a failure.
- **Worker section** (`WorkerSection`). Preset pill, provider/model and an inline note that a change applies to the next worker (Resume keeps the current one); completed cards show the recorded preset and a real Change preset control whose Custom catalog is live. Providers with no listed models are not offered, and Apply is enabled by the effective value the dialog shows. Recovery and danger actions are real outline buttons (restart fresh, archive, delete archived cards behind confirms, destructive tone). Worker history collapses inside the section, and GitHub import/completion lives there too. Every card names its checkout in one stored word (`environment_label`: isolated worktree, shared checkout, BB-managed, exploratory) plus the live branch. Project and branch are forwarded unchanged; the environment picker is *seeded* from the preset's worktree setting and the person can always change it — Stelow never overrides a picked environment.
- **Conversation** (`components/conversation/card-conversation.tsx`). Card/agent comment thread plus a composer that routes to the worker.
- **Thread embeds.** Card drawer inside threads (`stelow-card-detail`), an "Open Stelow" header action, `stelow-artifact` and `stelow-quality` chips, and the blocking question form. Chips validate untrusted paths, show the original directive when malformed, and mark host-refused links unavailable instead of pretending they opened. The command palette offers Stelow: open card for this thread, and the drawer says plainly when the thread is not a Stelow worker.

## 5. Recover
*When the worker stalls or fails, I want one obvious fix.*

- **Activity log** (`action_log`, `bb stelow log`, `cardActivity`). The plugin records its own decisions and failures, not only agent turns: RPCs and CLI verbs with duration and a closed refusal `reason`, card field changes, stage entries, spawns, run retries, questions asked/answered/persisted/expired, inbox rows, and a 45s heartbeat for both reconcilers. A repeated condition is one row with `occurrences` inside a 10-minute window, keeping the worst and the last duration. Refusals are named by reason, and `card.updated` records only fields classified as state — new columns must be classified or the schema test fails. Read with `bb stelow log [--card] [--kind] [--cause] [--outcome] [--layer] [--since] [--limit] [--json]`; `--replay` merges the log with stage events, runs, verifications, publications and comments. A failed run records the host's raw payload (and a failure before the script returned carries the run-level `error` into `scriptError`). Browser-side failures are recorded too, except the engine's own two `ResizeObserver` layout warnings. Details are capped at 2 KB and never carry prompts or file contents; `STELOW_ACTION_LOG=0` disables writes, and `bb stelow gc --apply` prunes to 30 days / 50k rows.
- **Retry** (`retryWorker`). Nudges the same worker in place; nothing resets. Refused on archived cards, and on completed or blocked ones, where reopening happens through a comment or a fresh restart.
- **Done is terminal for attention.** Background sync never writes a completed card, and a stale error underneath Done never flags needs-attention or Retry. Board and detail read the same rule.
- **Review is not attention** (`hasPendingReview`, `pendingReview`). Finishing work is its own quieter emerald signal: `needsAttention` still means exactly one thing, and the Inbox badge counts exactly the actions its primary filter lists. The marker rides the completion's read state — `bb stelow done` writes it unread, opening the card clears it, and the board listens to `inbox-changed`. One `ReviewChip` serves tile and list row, carries **no dot** (a dot means a position in this vocabulary), reads **Ready for review** — `review` is a phase name and the board already has a Review column — and offers the one affordance it never had: open the card to clear it.
- **Auto-continue** (`syncThreadState`, `lib/auto-continue.mjs`). While a finished turn left fresh output or stage progress, no question is pending and the per-stage budget (10 consecutive resumes without an advance) remains, the host resumes the worker with the same nudge a manual Retry sends. *Fresh* is measured against `last_idle_text`, never the live text, or a card-detail read could decide whether the worker resumes. A silent stop or exhausted budget surfaces as paused with one inbox event per idle period; manual Retry/Restart reseeds the budget. With the Decision API router, a confident "no real progress" judgment vetoes the resume. The park names the turn that produced it (`lastTurnStelowCalls`): a refused `done` is told the refusal is the last thing on the card, and a clean `done` is a different sentence. Prose stays invisible — a worker that ran nothing, asked nothing and committed nothing gives the host no verifiable fact, and classifying prose would be a classifier on the authority path.
- **A held card is not a paused card** (`lib/host-hold.mjs`, `server/runtime/worker-hold.ts`). When the host declines to dispatch and releases on its own — limit full, offline, a permission interaction open — the card is **held**, its own activity value: it says so in the host's own words, shows no amber chip, offers **no Retry**, and raises **no inbox event**. Anything the host resumes by itself gets no button and no row. The delivery verdict (`{delivery:"sent"}` or `{delivery:"queued"}`, which does not throw) is what makes this possible; a queued delivery projects the hold and spends no auto-continue budget, and a held card is never nudged. Detection covers all three tracks.
- **A card running a workflow is running, not stopped** (`lib/native-run.mjs`, `card-live-runs.ts`, `build-thread-sync.ts`). A native run outlives the turn that started it, so the sync consults `keepsCardRunning` **above** the auto-continue decision. A card with a live run is never nudged, never parked and spends no budget; the detail says why it is not moving, the same split the host hold uses, and the stage label travels with the run so "Tech planning" and "planning-research" can never read as two things. A run waiting on a decision still yields to an open question.
- **A failed run holds the stage, and Retry run is the door** (`lib/failed-run-gate.mjs`, `execution-lifecycle-retry.ts`, `execution-advance-preflight.ts`). The preflight refuses to leave a stage whose **newest** run failed, and names the door: retry it. The door has two hands, the button and `bb stelow retry-run --run <exec_id>`, and a worker retries only its own card's runs. "Newest for the stage" makes the hold self-releasing: a retry writes a newer run, and nothing in this plugin deletes a failed row. `cancelled` is deliberately not blocking — Stop must not be a dead end. A retry starts a fresh run of the same recipe at the card's current stage through the same launch rule, inheriting its refusals; it refuses a run from a stage the card has left, and the failed run is left untouched. One failure never reaches the hold: a run the host **proved did nothing**, or a provider catalog timeout before the first agent call, is retried automatically once (`auto_retry_count`, `PROVIDER_CATALOG_TIMEOUT`). Unreachable runs, launch failures and start timeouts are excluded, because a blind retry could fork two workers. The card is told which run blocks (`detail.card.blockingRun`), the section opens when a run is blocking, and the hold also fires on `--dry-run`.
- **A run the host stops answering about eventually fails** (`execution-reconcile-run.ts`, `lib/execution-run-ledger.mjs`). An unanswerable host opens a decaying ten-minute window, an answered poll closes it, and a window that never closes fails the run so the card can show it and Retry can act. The clock starts at the first failure, not the run's start, and `reconcile_failed_at` is deliberately not projected to the card.
- **One card, one coordinator thread, one pending band swap** (`workers-respawn-guard.ts`, `workers-respawn.ts`, `workers-scheduler.ts`). The replacement spawns before the old worker stops, so the window must not overlap a second respawn: a concurrent caller is **refused, not queued**, because queueing reproduces the same orphan one tick later. A deferred band swap no longer stacks a second timer on one card — the orphan timer fired and spawned a third thread.
- **Automatic spawn retry** (`claimSpawnRetry`, `lib/spawn-retry.mjs`). A worker that dies before output from a transient start-phase cause is respawned up to 3 attempts with jittered backoff. The budget belongs to the failure **episode**, and clears only when a worker produces output or a person starts/restarts. The cause is read from the thread's own `system/error` detail, so a permanent provider refusal (`"Method not found": session/set_model`, a model the provider no longer lists) fails fast with that sentence. Retries are idempotent; only exhaustion writes Failed with one inbox event. Mid-workflow failures and refusals never auto-retry.
- **Restart worker** (`restartWorker`). A fresh thread on the current preset from the current stage, applying preset changes; the predecessor is archived with an inline mention.
- **Pause and Resume** (`pauseCard` / `resumeCard`, `lib/card-pause.mjs`). Pause stops a card WITHOUT ending it — worker stopped, stage and checkout kept — offered on Build cards only, because the lightweight tracks have no stage to return to; Reclassify stands down on a paused card. Pause refuses, naming Resume or Archive, when there is nothing to stop. Resume opens a new worker AT the paused stage, never the phase's entry stage. `paused` is not a column and no drag reaches it; Start, Restart, bulk Start, Retry, Restart fresh, Reclassify, `bb stelow done`, Turn into project, `advance` and every move refuse at the handler — and `updateCard` strips the status half of any write, so the next writer nobody thought of drops its change instead of resurrecting the card. Resume and Archive are the only leavers. Pause closes open question rows with reason `paused` and `servesNoQuestions` keeps the expired store off the card; the rows survive, and Resume's worker re-asks. Three readers agree (board count, card section, `bb stelow status`). Pause refuses while a `git push` terminal is live, naming both exits. Retry refuses a paused card rather than reporting a missing thread.
- **Restart fresh** (`reseedCard`). New worker from triage; scopes and comments kept. The preset resolves like any fresh start, and the card's run knobs and gate set carry over — a reseed restarts the workflow, not the human's review choices. It is what an unverified-ownership card is told to use, and a refused `done` leaves the gate's stderr as a card comment. Disagreeing state records get one shared sentence (`lib/ownership-refusal.mjs`) naming this action, its menu, and that retry cannot help; eight server sites and two components read that one definition, enumerated by name in a test that fails if a site re-spells the verdict. The door is proved by running the real reseed against a workspace whose records disagree, and by asserting the surface offers the action.
- **Worker ledger + lineage** (`worker-ledger`, `workflow-lineage`). Every worker thread recorded and mirrored into the workflow's `stelow.json`, so history survives plugin DB loss.
- **Provider token usage.** Each worker-history row shows BB's latest provider-reported total when available; missing provider data stays hidden rather than a misleading zero or an estimate. The summary adds one card total (unknowns skipped, all-unknown hidden), and each entry carries its provider split (`in · out · cached · reasoning`), omitting unreported legs instead of zeroing them.
- **Child threads.** Workers that fan work out to fresh BB child threads (fresh context, no sibling communication, one owned output file each) show each child under its worker row with title, status, provider, per-child tokens and an Open link; the parent still owns synthesis. Threads without children render as before.
- **Preset-staleness detection.** A card whose worker predates a preset change offers Restart instead of Resume.
- **Archive card** (`cancelCard`). Stops and archives the worker behind a confirm; history preserved. Drag-to-archived stops it identically, so parking never orphans a running worker. Archived is terminal: settling threads can never flip the card back (single `updateCard` rule, re-checked at write), and every worker-touching RPC refuses archived cards with the named exit. Archived cards offer Delete instead of a redundant Archive. Delete removes the rows plus the card's `.stelow` run files; Git checkouts are never touched, and the confirm states exactly that.
- **Multi-select is a mode, not a checkbox on every tile** (`hooks/use-selection-mode.ts`, `select-mode-toggle.tsx`). No selection control until the reader enters the mode from one quiet header control (`ListTodo`, 44px, `aria-pressed`); inside it the whole tile toggles instead of opening. The cost model lives in `scripts/selection-metrics.mjs`, derived from the classes. The tile grows one decorative **selection mark** — `aria-hidden`, no `<input>`, state through the tile's own `aria-pressed`, so a column stays one tab stop per tile. Three exits clear the selection (Done, `Esc`, switching view), so a bulk bar and its reserved padding cannot outlive the surface that drew them; the selection is pruned against rendered cards. **Select all** names its reach — the cards the filters left — the same blast radius the confirm states. Research and Explore pass no selection and reserve no space.
- **Delete all archived, scoped to the filter** (`deleteArchivedCards`, `lib/board-filter-label.mjs`, `lib/bulk-delete-outcome.mjs`). A ghost button beside the Archived count, hidden when empty, behind a confirm. The blast radius is the column as filtered and the dialog names that filter; the client sends the exact ids it was showing and each card goes through the single-card delete. Every id returns accounted for: a card whose native run refuses to stop is reported **with its reason** while the rest delete. There is no undo, and the report carries the counts. The RPC's 200-id cap is a request-size guard, so the client batches and reports a transport failure as unaccounted. The dialog stays open while the work runs.
- **Discard work** (`discardPreview`, `discardCardChanges`, `lib/discard-policy.mjs`). Archive parks with the work intact; discard destroys unpushed work, then archives. Offered on live and archived cards, never completed or blocked. A preview proves what would happen — worktree drop, branch reset, or exploratory folder delete, with file and commit counts — and refuses honestly otherwise (pushed history, shared branch line, detached HEAD, clean checkout). The confirm states the exact blast radius before anything runs; execution stops the worker, re-validates, verifies, and leaves an agent comment as the trail.
- **Delete archived card** (`deleteCard`). Hard delete only on archived cards, behind an English confirm; removes the row plus comments, presets, questions, inbox events and ledger rows, and stops and archives the thread.
- **Restore archived card** (`restoreCard`, `lib/card-restore-pending.mjs`). The only door out of Archived, and only a person opens it: a confirmed Manage entry, never prominent, never a drag. The card returns to the exact stage with a fresh worker; the previous thread stays in Worker history. Errors return with the stored `last_error` verbatim, pauses re-derive, completed deliveries stay read, and **questions are withheld and counted as `questionsWithheld`** — a question belongs to the worker that asked it, and the next sync would supersede it a second later. The withheld count is trailed with its exit. This is the one deliberate narrowing of never-a-partial-restore, and the test names it. A failed spawn rolls the status back instead of leaving a phantom wait. Proven against a live database by `tests/fixtures/restore-dogfood.mjs`; the host half (status flip and spawn) is unverified against a real host, and the verbatim-`last_error` path is unit-tested only.
- **Opening a completed card is what satisfies its review.** The completion's review request is cleared by a read or by accepting the result; the inbox row and board chip are two surfaces of one row's read state, so "reviewed" never reads downstream as "closed". An archived card's row is refused the stamp. Build, research and Explore each clear it in their detail body, guarded on the completed status so opening a card mid-work cannot silence a live question, error or pause. Acceptance is a second, deliberate writer. The guarantee is pinned from the components, asserting its own premise (the detail is fetched from the detail body alone, so a new prefetch would be a second way to lose a review).
- **Failure cause** (`failureCauseFromEvents`, `lib/worker-failure.mjs`). A worker that dies before output (e.g. a provider 400 on the first call) has its latest `provider/error` detail resolved once and stored as `last_error`, so the Failed pill, hero and inbox event name the cause instead of going blank.
- **Self-healing** (`syncThreadState`, 45s sweep, thread events). Suspicious idle and stalls surface as paused with exactly one inbox event per idle period; a pause open past 3 days gets its event reworded with the age on the same row — cards never move columns for going quiet. No-op polls write and publish nothing, and background refreshes never flash loading UI.
- **When the host stops answering, the card says so instead of going quiet.** A card that misses **6 consecutive reads** carries a **Host not answering** chip on tile and row, and the hero states the measured sentence — how long, that the card is read as stale, and that nothing here needs you — without guessing a cause. It is its own column, `read_miss_since`, beside `activity` rather than inside it, because activity is the last **verified** projection; it is not `last_error` (a transport fault is not fixable by Resume) and not an inbox row (that would hold the badge above zero for something no action changes). It clears the moment a read answers and when the card leaves the sync's scope.

## 6. Configure the workforce
*When I want a different brain, cost, or permission, I want presets.*

- **Preset manager** (`listPresets`, `upsertPreset`, `deletePreset`, `setDefaultPreset`). Provider, model, reasoning and permission mode come from BB's own pickers, shared with the card override dialog; environment kind stays a preset field. One editor serves one purpose at a time: absent until New preset or Edit opens it, a successful save collapses it, and only the dialog's Close closes the manager. The preset also carries its worktree setting: **Isolated worktree** seeds the card composer's environment picker, and leaving it off means BB resolves its own default. It is deliberately not a "Project checkout vs Worktree" pair — the two words mean opposite things in Stelow and in BB, and a shared-checkout preset still records the card as `managed`, so a labelled pair would promise a checkout the card does not get. The field is disabled on built-in presets; duplicate via New preset, flip the option there, then Set default. The built-in environment lock is enforced at the save boundary, not just in the dialog, so RPC and CLI writers meet the same refusal. Deleting a preset asks for confirmation naming what it takes: band and role pins cascade, while deleting the board default or a preset assigned to cards is refused until another default is set or the cards are unassigned. A preset row shows a `worktree` pill, and New preset inherits the current default's setting. An environment value the schema never produced is named in the field's own sentence and refused on save. Built-ins protected.

  Two known limits, stated rather than hidden: on a personal/exploratory project the card uses the exploratory workspace instead of the seeded worktree, and that substitution is **silent** (no notice is written); and BB's own re-seed rule re-applies every seed when a preset changes while the dialog is open. Stelow freezes the environment picker for the duration of a visit — it captures the seed when the dialog opens and re-reads it on reopen — but the picker freezing is the *only* thing frozen: provider, model, reasoning level and permission mode are still read live from the active preset, so changing those mid-dialog re-seeds them, including over a choice already made.

  A preset's reasoning level is one of the eight the host offers, stored with the provider and model it belongs to, never on its own; saving any other level is refused, naming the accepted levels. **The eight are the host's global enum, and a valid level is not a supported one**: every provider declares a subset, so the save boundary checks the level against the chosen provider's roster and refuses one it never declared, naming the ladder that does apply. An unreadable roster, an absent provider or a provider with no ladder read as *not verified* and do not block a save — a card at the provider default is recoverable, a preset you cannot save is not. The level reaches the spawn marked as an explicit choice, covering the first spawn and every restart. **A wrong-shaped `presets` table stops the plugin** rather than being repaired: an older shape throws `PresetSchemaError` at boot naming the missing `reasoning_level` CHECK or the column order, plus the non-destructive unblock (`ALTER TABLE presets RENAME TO presets_legacy`), keeping rows to re-import. A preset's permission mode and provider are no longer rewritten on every start. An install that ran v0.61.0 gets one narrow boot repair: when the migration ledger holds exactly the mis-recorded hash `3dc92d76…`, it is corrected and logged; any other value at that position is left alone and boot still refuses, because a genuine mismatch is a real signal. `STELOW_HEAL_LEDGER=0` disables it.
- **Per-phase presets** (`listBandPresets`, `setBandPreset`). Analysis/planning/execution/review bands auto-swap workers at boundaries; unset bands inherit the card preset. Research and Explore have their own band defaults, falling back to the board default when unset.
- **A New-worktree preset really gets a worktree.** Choosing that environment kind asks the host for a managed worktree: `host` + `managed-worktree`, provisioned by bb under `sw-<cardId>` on its own branch, from the preset's base branch or the host default. Isolation needs no machine selection. Every spawn path is covered because the answer lives in the one function all of them route through — create, respawn, reseed, drafting and the CLI review path — so a card cannot be isolated on create and back in the shared checkout on restart. An unrecognised environment kind still resolves to the shared project checkout, because an unknown kind must not silently start provisioning worktrees.
- **Per-card override** (`assignPreset`). A pinned preset for one card, taking effect on (re)start with a stale-worker warning until then. A refused save (unsupported reasoning level, name collision) surfaces in the assign dialog rather than closing over a choice that did nothing.
- **Reliable-tier override** (`getReliablePreset`, `assignReliablePreset`, `reliable_preset`). One optional board-level preset for reliable-tier spawns (starts, restarts, band swaps, research fan-out, automation drafts): card pins still win, a set override replaces the band preset, empty means the band preset. The draft-burst fallback stays pure band.
- **Board defaults** (`boardWorkflowDefaults`). Run knobs and review gates remembered across cards. Legacy ladder rungs migrate to gate sets explicitly — a saved default never degrades to Auto — and legacy appetite maps once to knobs. Older rows are read tolerantly: a key this version no longer has is dropped, while every value the schema still declares is validated as strictly as before — a property of the reader, so the next retirement needs no migration.
- **Decision API** (`getDecisionApiConfig`, `setDecisionApiConfig`, `testDecisionApi`, `decision_api_config`). One decision endpoint for every router, configured once: four providers, two wire schemas — `jev` (key required, most capable), `simplejev`, `openjev` and `classifier` (keyless). The default is `simplejev`, keyless and deterministic, which is what a gate needs; it is not unbiased, so an operator with a TypeSafe key should configure `jev`. Reads report key presence and source, never the key; `DECISION_API_KEY` overrides the stored value. Unconfigured means built-in rules everywhere. `STELOW_DECISION_API=0` blocks every outbound call: reads degrade, writes and probes refuse naming the variable. A stored key is spent even when stale — one real call per auto-continue veto and per severity tick, each failing soft to the built-in rules.
- **Decision routers** (`getDecisionPoint`, `setDecisionPoint`, `listDecisionPoints`, `lib/decision-points.mjs`). Per-judgment modes — Built-in rules (default), Decision API with a confidence floor, or Preset (refused to built-in rules; no hidden judge thread) — plus the shared typed client (`lib/decision-api.mjs`, fail-soft objects, never throws). Routers only pick a mode, a floor or a preset. Preset mode is offered only on low-frequency points and resolves through the deterministic preset-judge stub against the strict-JSON verdict contract — no thread is spawned, so a preset never burns a worker turn. Mode selection stages locally and saves explicitly. Triage intent seeds a card's intent when confident; the worker always re-settles it. Retry-transient rescues a spawn failure a confident judge calls transient within the same bounded budget; classified errors never consult it. Preset-tier reviews the model hint in shadow only: agreement is logged, presets never change, and **the hint is not routed on** (`docs/model-tier-economics.md`). Artifact criteria ask evidence sufficiency separately from outcomes. A point save refuses an api-mode provider pin its question types cannot serve, naming both exits; unknown modes degrade to rules.
- **One disclosure affordance** (`DisclosureSection`, `DisclosureChevron`). Every collapsible shares one bordered disclosure with a chevron, keeping the native accessible state. `SettingsSection` groups revealed controls with their heading. A section is **named once**: its title plus at most one *derived* fact, never a written sentence glossing it, and never a wrapper title over a child that drew its own heading. Enforced by `tests/card-surface-consistency.test.mjs`, which scans each section file's code for the sentences the rule removed, so a gloss cannot return as an attribute, a ternary branch or a `<p>`.

## 7. Command and embed
*When I am an agent, CLI, or another surface, I want the same power.*

- **`bb stelow` CLI.** status, ask, answer, advance, next, audit-trail, check, decide, doctor, preset, fan-out, verify, review and the rest. `help [command]` prints a command's contract from the same table that registers it, and an unknown command suggests the nearest name. A refusal's cause names the known verb (`cli.refused.verify`), so refusals are countable; a typo keeps the generic cause. Advance mechanics delegate to the pinned upstream helper; transitions always resolve from the vendored copy. `seed` refuses card workers (`lib/card-seed-guard.mjs`) because their workflow is pre-seeded and a second seed would orphan a name-derived workflow. Cardless `advance` re-roots to the single seeded workflow (`findSingleLegacyStateDir`); zero keeps project-root behavior, several refuse.
- **Board document read** (`findArtifacts`, `bb stelow status --json`). A workflow's documents come from a walk of its whole state dir, not the top level, so `plans/`, `context/` and `reviews/` are not hidden and the bookkeeping beside them is not published. The deliverable bar is the manifest's own (`isDeliverableArtifactPath`): `state.md`, its backups, `drafts/` and non-Markdown receipts stay out. A nested area the host cannot list contributes nothing rather than failing the read.
- **Worker self-check** (`bb stelow verify [--card] [--tests] [--json]`). The predicates the sync gate enforces, runnable before finishing: per-round PASS/FAIL for research, artifact check for explore, JSON on request. Build `--tests` runs only the checkout's conventional test command and records command, exit, digest, Git root and HEAD (`lib/audit-verification.mjs`); `done` accepts only a passing run at the audited HEAD. Prompts require it and the sync stays the backstop. A tech plan must carry a task table with a Done Criterion column — prose mention no longer satisfies per-scope acceptance.
- **Live scope refresh** (`bb stelow sync-scopes`). Tracking edits are file writes the host cannot watch, so the sync doubles as the refresh signal: the executor runs it after appending tasks or flipping status, and the host publishes `card-state`/`board-changed`. Re-syncs preserve host/worker overlay instead of replacing it.
- **Commit trailer manifest** (`bb stelow manifest`, `lib/artifact-manifest.mjs`). Commits cannot carry attachments, so the durable audit link is a paste-ready `Stelow-Artifacts:` trailer (card id, artifact paths, gap counts). The count has one owner, the `artifacts:` list in `state.md`, and `manifest`, `export`, `done` and the bundle all derive it from there — a card cannot claim zero while its bundle lists what it could not copy.
- **Run-bundle export** (`bb stelow export [--check]`, `lib/run-bundle.mjs`). Copies registered artifacts into flat `docs/runs/<card>/` plus a `manifest.md` (SHA-8 per file, gap counts, embedded trailer, missing entries). The `## Files` table states both numbers (`N registered in state.md (M copied)`) so neither reads as the other. Idempotent, path-confined, stable basenames. A registration is read for its PATH, not its stage. The host writes a `## Stage trail` from the state file's history and refreshes the bundle on every `done`. Nothing registered writes nothing. `--check` reports changed, unreadable, newly registered and uncommitted sources without writing.
- **Delegated draft bursts** (`bb stelow draft --prompt`, `lib/draft-burst.mjs`). Tier G: disposable text-in/text-out on the generation preset, judged 100% by the card worker before use. Hidden thread, 3-minute budget, full→accept-edits coercion, stopped afterwards, record in `drafts/`. Anything needing tools, exact shapes or multi-step work stays Tier R. Drafts are exempt from the unregistered list and the strict audit gate, so a burst never blocks `done`.
- **Delegation registry** (`lib/delegation-map.mjs`). Every LLM/thread contact point registered once (site, tier, preset source, spawn path, writes, judge). Disposable spawns validate before any SDK call (known site, hidden, never full permission); a new spawn site without a `delegation-site` marker fails the topology pin.
- **Automatic card titles + inline rename** (`renameCard`). Creation keeps the prompt-derived heuristic, then a Generation burst proposes a ≤60-char title. Every exit resolves to one of eleven named outcomes (`lib/title-outcome.mjs`), and every non-delivery leaves exactly one trail comment naming cause, preset, retry state and next move; a refused spawn carries the host's message verbatim (300 characters). Three outcomes leave no comment (`card_gone`, `renamed_mid_burst`, `archived_mid_burst`). One retry on timeout, capped at two in flight; a concurrent human rename always wins; an archived card is never renamed. The breadcrumb edits inline with Save/Cancel; blank restores the heuristic.
- **Parked prompt editing + worker-entry title reuse** (`updateCardPrompt`, `needsNaming`, `cardTitle`). A parked card's description edits inline in the hero, gated to worker-less pre-start statuses with named refusals (`ERR_CARD_STARTED`, `ERR_CARD_COMPLETED`, `ERR_CARD_ARCHIVED`, `ERR_PROMPT_EMPTY`, `ERR_PROMPT_TOO_LONG`), re-checked before the write so a Start landing mid-edit wins. On a card with a worker the description renders collapsed behind `Show full description`; a parked card keeps it open. Starting, resuming, restoring or restarting a card whose title is still the heuristic re-fires the title burst once per entry, never on an automatic retry, and never overwrites a human title. A title slot without a `prompt` says there is no title rather than printing the description: `cardTitle` reports absence and every surface prints `fallbackTitle` (first line, markdown prefix stripped, 64 characters, word boundary), with `No title yet` only for a card with no words. Covered: tile and accessible name, hero and breadcrumb, hill dot tooltip, ask door, list rows, review-queue rail. List rows and queue entries are handed the decision, not the request. Known limit: `Show full description` reveals `splitProseSummary`'s tail, so a long head keeps its middle hidden at narrow widths.
- **Fresh-context spawn contract** (`tests/spawn-freshness.test.mjs`). Six spawn sites pinned; no fork or history inheritance in any spawn block (`previousThreadId` travels only as a reference beside an explicit retrieval); disposable spawns build prompts through the leashed builders and stay hidden.
- **Runtime dir stays out of git** (`withRuntimeIgnoreEntry`). Seeding a git checkout appends `.stelow/` to its `.gitignore` (best-effort, never blocks), because live per-card runs must never be swept in by `git add -A` — the committed record is the exported bundle.
- **Explicit completion** (`bb stelow done`, `lib/completion.mjs`). Done-ness was inferred from `audit` + idle, so narrate-and-stop looked identical to stuck. The worker commits and the host verifies in code: build only at `audit` with every scope done, completed or explicitly skipped (open scopes refuse, naming each); research/explore only with a passing `verify` and no pending question. A rework scope the audit set aside is `skipped`, which is resolved. Every refusal names the fix. The old audit-idle auto-complete is gone: an audit-idle worker is resumed with the done instruction (budgeted), then pauses with it on the card.
- **A park at audit says which park it is** (`auditPauseReason`, `build-thread-terminal.ts`). The done nudge is budgeted at `MAX_DONE_NUDGES`, and the pause names a spent budget, an open question, or the plain sentence — never "resume continues" when there is nothing left to give. The nudge closes two dead ends: do not mark blocking work done to get past `done`, and do not end a turn with a question in prose, which is invisible to the host.
- **`bb stelow review` (opt-in, `lib/review-verdict.mjs`).** Independent review on explicit invocation only — no band default, no silent fallback; without a designated reviewer preset it refuses with setup instructions and never borrows the worker preset, which would recreate self-review. It refuses when deterministic `verify` fails. Spawns a hidden read-only reviewer, polls bounded (10 min), validates the verdict, drops findings with unverifiable quotes, persists `reviews/review-<stamp>.md` and comments the summary. v1 covers research and explore; whole-card build review is refused, and workers may only offer review, never auto-run it. The excerpt is chosen by the artifact contract, not by offset (`lib/review-excerpt.mjs`); the record's `Excerpt:` header and `bb stelow metrics --card` count how many reviews read a cut artifact — a card whose reviews all read whole documents prints nothing.
- **Gate pre-reviews** (`requestGatePreReview`, `preReviewArtifactKind`). Advancing into gate/int-gate/plan-gate with a reviewer designated fires one hidden review of the gate's artifact as a card comment. Advisory and fire-and-forget: advance never waits, and every miss stays silent. The artifact's contract drives the excerpt. diff-gate stays out (no single file).
- **`bb stelow criteria` (opt-in, `lib/skill-criteria.mjs`).** Scores an artifact against its skill's structured `criteria:` block; presence and counts stay with deterministic validators. Read-only, exit 0 with a met/unmet/unverifiable report, never blocking. Runs only with the Artifact criteria router in Decision API mode.
- **`bb stelow verify-tasks` (advisory, `lib/task-evidence.mjs`).** A judge per completed task asks whether the working diff shows evidence, through the artifact-criteria point. A task carrying its own `verify` command runs deterministically first and skips the judge; scopes roll up deterministically; a taskless done scope reads unverifiable. Read-only, never a gate.
- **`bb stelow verify-delegation` (advisory, `lib/delegation-evidence.mjs`).** Counts structural delegation items in the worker timeline; prose matches never count, and zero reads as inconclusive ("may be self-review"), never as certain.
- **`bb stelow gap-triage` (advisory, `lib/gap-registry.mjs`).** A judge per escalated gap, reading the critique plus the working diff — never the gap wording alone — with a missing diff named in the report. The impact×effort matrix and gap→scope conversion stay deterministic.
- **`bb stelow wake` (the scheduled-visit gate, `lib/wake-gate.mjs`).** Answers from the card's own row whether a scheduled visit should spend a model turn: no host round trip, no model, no network. A script-mode sentinel runs it for free and wakes the agent-mode worker only on a wake verdict; the worker automation is created `--disabled` so it has one schedule, not two. A refusal prints exactly `{"wakeAgent": false}`; a wake prints its reason. A missing card is a loud exit 2. Refusal order: terminal card, parked on a human, unreadable host, exhausted auto-continue budget, then unchanged-since-the-last-wake. Not the retired supervision knob.
- **Generation preset designation** (`generation_preset`). One singleton for disposable bursts, refused at the save boundary when its provider declares only `full` — a disposable never spawns with full permission, so that designation would guarantee a dead burst. The refusal names providers that work, and says the burst is impossible when none does. Editing the designated preset to such a provider is refused the same way; a refused assignment surfaces in the dialog.
- **Reviewer preset designation** (`review_preset`). One singleton marked as artifact reviewer (different model family, low reasoning, restrictive permission; full coerced to accept-edits); deleting the preset clears the designation by cascade.
- **Review enforcement policy** (`review_policy`, default off). When required, research/explore `done` refuses without a passing review stamped with the current fingerprint. Mechanism only: the refusal says to enable it solely with a reviewer trusted on adversarial spot-checks.
- **Contradictory approvals are discarded in code** (`isContradictoryApproval`, `parseReviewOutput`). A `pass` carrying its own `FAIL` findings degrades to `human-review` in the shared parser, so the record never covers the fingerprint gate.
- **Portable audit receipt** (`bb stelow audit-trail`). After the checkout-bound `audit.md` gate passes, completion builds and checks the deterministic cross-host receipt; the plugin never owns a second trail format. The receipt attests the whole tree — Git root, `HEAD`, tracked diff and untracked manifest — so a later commit, an uncommitted edit or a new untracked file makes it stale. `lib/audit-trail-contract.mjs` is the one reader, keeping gate and badge from disagreeing.
- **One tree, one receipt.** `audit-trail build --strict` runs only after the gate, `check --strict` re-validates, and the gate binds the trail's snapshot to the verified Git identity: a checkout that moved blocks completion with the fix named. `--strict` refuses to seal a receipt that would omit a document nobody registered.
- **Audit evidence, labelled** (`AuditTrailStatusRow`). A completed Build card carries two receipts one word apart: the host's `audit.md` (acceptance criteria, tests, checkout) and Stelow's portable trail (state, artifacts, worktree snapshot). Freshness is asked on demand, never on every board read. A finished card opens its Artifacts section by default.
- **Machine receipts are counted apart, and say so** (`artifactRoleCounts`, `EvidenceDisclosure`). Stelow's `audit-trail.md` and `recon-receipt.json` are real audit value and not deliverables: they never inflate the file count and render in their own **Machine receipts** disclosure, closed by default. The classification lives in `lib/artifact-roles.mjs` alone and `ArtifactGroups` applies it once for every track — Build used to re-implement the filter inline twice and Explore counted receipts as produced files.
- **Checks rollup** (`CardChecks`, `groupCardChecks`, `lib/card-checks.mjs`). Every pending thing grouped by type — questions, scopes, tasks, gaps, review — with counts from the same sources the heroes read. Pending-only filter defaults on; all clear reads as one line; groups with nothing applicable resolve absent. The run bundle also commits token evidence (provider totals, per-leg splits, or an explicit unknown line).
- **Flow metrics** (`flowMetrics`, `lib/card-metrics.mjs`). Lead and cycle per finished card with p50/p90 over a project, one batched pass, no per-card round trips; active cards carry no times. Each card shows its own Lead/Cycle line. The Build board carries a Flow strip naming itself, expanding to Timing and Attention tabs and a per-card table. Timing splits each finished card's wall clock into question waits, lost time (pause, lock, failure) and an `unattributed` remainder, computed as a union (`lib/wait-attribution.mjs`) so a share can never exceed 100%; host-caused stalls stay out (`lib/host-read-streak.mjs`). Attention holds right-now stuck and review-awaiting dones, oldest first. Empty boards render no strip.
- **Recent releases** (`projectReleases`, `lib/project-releases.mjs`). A **Releases** chip names the newest release and opens a slide-over with the last five of the selected project, or the newest across every project plus how many shipped and how many could not be read. Tags are the spine (`git for-each-ref`, so `archive/…` tags never become releases), ordered by tag day descending with semver as tie-break; the changelog is read **at the tag**, never from the working tree. Each row quotes the release's own text. Absence is a sentence: `no repo`, `no tags`, `no release record`, `path missing` and `unreadable` are five answers, and one broken project never empties the rest. A project that answered "nothing recorded" gets no chip; a failed read keeps its chip and says so. Nothing is cached; opening is the retry the failed sentence points at. The chip is independent of the Flow strip.
- **Review-wait aging** (`lib/inbox-severity.mjs`, `sweepEventSeverity`). Past 48 hours an unread completion escalates on the reconcile tick with an `unreviewed Nd` chip; the fleet-wide sweep reaches rows no live sync visits. Escalating never resolves: the badge still counts the request.
- **Acceptance receipt** (`acceptCard`, `lib/card-acceptance.mjs`). Done certifies verified finished work, not accepted-and-shipped work. A Done card can carry an optional acceptance receipt — a stamp plus one trail comment — so a card a human accepted stops reading like one nobody opened. It is a receipt, never a gate: no status, stage or worker message moves, and only a person writes it. Accepting satisfies the review request, and the row survives in Resolved. The receipt is a timestamp and nothing else, because the host SDK exposes no operator identity. Only a `completed` card can be accepted; an unfinished one is refused naming Done, an archived one naming restore. The row names an unmerged PR (`unmergedPrNumber`) while the button is offered, and renders **once** per card (`tests/card-surface-consistency.test.mjs` fails on a second mount).
- **Stelow identity prefix** (`sw-`). Per-workflow state dirs, cardless workflow ids and both generators share one prefix.
- **State ownership is a verdict, not a failed read** (`resolveWorkflowStateDir`, `workflow-state.ts`). Resolution needs the `stelow.json` entry and the `state.md` owner to agree, and answers in three shapes: `resolved` (with the blob already read), `unowned` (a verdict — the card gets the reseed refusal), and `unreadable` (the host did not answer — not a verdict). The sync skips an unreadable tick instead of freezing the card, and a verified projection clears `last_error`. Nothing is written to the card on a host fault — `last_error` feeds `errorNeedsAttention` → `cardCanResume`, so a host fault there would render "Resume work" for something no resume can fix. After six consecutive misses (≈4.5 min) the plugin log names the card and the streak once: operator-visible, never a card verdict.
- **Host-served playbook** (`bb stelow playbook [--card]`, `lib/playbook.mjs`). The card's state file, transitions and the ordered reading list for its stage as exact paths; workers read what they are given instead of discovering skills through shell pipelines. Missing files fail loud, never silently dropped. It also names the current run's artifact root and every declared output, the fixed-name state-dir files from one registry (`lib/state-dir-files.mjs`), and a run directory's real contents — a confidently wrong path is worse than a search, so without a verified state dir the rows are omitted.
- **Workflow verbs, one table** (`lib/workflow-verbs.mjs`). Every verb the upstream skills name is classified once as `helper`, `host` or `internal`; `scripts/stelow <verb>` maps to `bb stelow <verb>` when help lists it, and a verb outside that list does not exist. A test parses the pinned helper's usage and fails when an upstream verb is unclassified; `tests/helper-verbs.test.mjs` proves the declared set against the pinned binary.
- **Host-side artifact registration** (`lib/artifact-registration.mjs`). A validated native run's staged artifacts are copied to their canonical homes and the receipt written by the host in one pass, instead of asking the model to `cp` them (27 worker commands, 16 of them the find/cp/printf dance). The receipt is written last, so its presence still means "registered". A root that cannot be mapped parks the card as `needs_input` with the reason, because a filesystem problem is one a human can fix.
- **Exceptional card split** (`bb stelow ask --tag split`, `bb stelow split`, `lib/split-proposal.mjs`). The default is one focused card; a split is proposed only for 2+ substantial, independently auditable deliverables with distinct outcomes and acceptance criteria — never for bullets, files, UI/API slices, steps or small fixes. The structured multi-select ask states its consequence; selected deliveries become children, unselected remain, and "Keep as one card" vetoes. Only recorded, human-approved values create work, and children are never created unilaterally. A standard ask at the split point warns that it executes nothing. The open card offers Propose split at triage/select only with a worker; the trigger refuses threadless cards. The protocol refuses unsatisfiable shapes (`--needs-note` on slices, a preselected Keep). Children inherit the parent's run knobs and review mode, parsed whole. Refactor/bugfix cards skip product-strategy questions at context by host refusal (`--force` overrides). Config values are schema-bound at write and parsed whole at read. A gate-stage ask without `--artifact`/`--preview` is refused (`--force` overrides); a placeholder ask (empty question, a probe token, a one-letter label) is refused and `--force` does not override that floor. A selected gate with no host review tool asks; it never approves itself. The decision section owns the amber (hero stays neutral), the batch has no private keyboard map, and "show more" families use foreground text, not the primary link token.
- **A question cannot compare work against a setting the config retired** (`lib/retired-question-vocabulary.mjs`). The ask gate refuses a retired word in question, options or descriptions, names the replacement and asks for one retry. A legacy `appetite:` line is still accepted once, because old state files must keep working.
- **A selected plan or diff gate cannot approve itself** (`question-contracts-gate.ts`). With `tech`/`diff` selected, advancing from that stage needs a human answer recorded since stage entry; the refusal names the artifact ask and the answer that clears it. Unselected gates and unreadable state stay automatic or fail open.
- **A question's own refusal, at the field** (`BatchCustomInput`). The needs-note refusal carries `aria-invalid` plus a `role="alert"` description naming what is wrong, focus stays in the field with the text intact, and the batch-level refusal names its own cause under the footer so the two never become two homes.
- **The Inbox row names the ask, and can open it alone** (`lib/inbox-question-route.mjs`, `card-ask-body.tsx`). The row's second line is the question itself, cut by `splitProseSummary` with the full text in `title`, instead of the generic waiting sentence; legacy and non-question rows read as before. A narrow `Answer` door opens only the ask — no receipt, stage, files, diffs or comments — and the gate refuses it with a named exit on a non-question row, on a host that cannot open an option's document, and for any batch containing a split question. The click keeps meaning the card at every viewport.
- **The Inbox row keeps its text a measure instead of feeding it to the buttons** (`inbox-row.tsx`). At phone width the row wraps: the click target keeps a 16 rem measure (`grow basis-[16rem]`, never `flex-1`) and the actions are one cluster that takes its own line rather than overflowing. The reflow follows the panel's width, not the device. `Answer` gains the `min-h-11` floor, and the ask line's two-line clamp works for the first time (it shared a class list with `block`, whose `display:block` beat the clamp). The `+N more` counter sits outside the clamped span.
- **Stale-question notices** (`lib/question-staleness.mjs`). Asking records what each questioned document contained and where the checkout stood; every read compares against that baseline, and a revised or removed document or a moved checkout raises an amber notice naming what changed and pointing at the existing exits. Advisory only: questions stay answerable and nothing auto-replans.
- **Deferred start on every track.** Start immediately is checked by default; unchecked parks the card in the Inbox with no worker, no run, no badge. Parked cards offer Start, and dragging out of the Inbox starts through the same shared spawn (Build's phase is written first and reverted if the spawn fails). Split children and imports always start.
- **Preset fence.** `preset add/remove/assign` refuse card workers; `preset list` stays open.
- **Mention providers.** `@` workflows/cards with context resolve, and `@` workspace files, in any composer including the board's.
- **Realtime.** `card-state`, `board-changed` and `inbox-changed` keep panels, badges and open cards live (debounced). The reconcile tick also watches a scope-progress fingerprint per live card and publishes on movement (`lib/scope-fingerprint.mjs`).
- **Background services.** Upstream stelow skills sync from `calionauta/stelow` (content-hash verified, retired names pruned, one fail-soft pass at boot), plus the scheduled reconcile and the build stamp.

## 8. Research track
*When I need to understand before building, I want a lightweight investigation that feeds the build board.*

- **A published RPC contract says what the handler can do.** `listCards` answers "every project" when `projectId` is absent, but the contract declared it nullable-but-required, so the host's own plugin probe was refused at validation for a call the handler supports — and the refusal showed on the plugin's status line. `projectId` is now genuinely optional, and the contract stays strict about everything else.
- **A published RPC contract admits the call its handler answers.** All three card creators fall back to the workspace's own environment for an absent or unrecognised request, so every creator answers "the project default"; `environment: z.unknown()` read as "any value", which the host's derivation reports as REQUIRED, and the probe was refused. It is now optional and still strict: an unexpected field, a missing `projectId` or a missing prompt are all refused.
- **One stuck card is one open paused event, escalated in place.** A repeat idle refreshes the open row instead of minting a new one: the timestamp moves so the item sorts as current, and the summary gains the stall age once it passes the window, measured from the FIRST idle so a blinking card says `Stalled 7d` instead of resetting. Resolution is what re-opens the count; two stuck cards are still two items.
- **Registration is not a licence on a research substep.** A declared substep present in the round directory is gated whether or not it was registered, through the same nested walk the board uses. A declared substep that was never written is still not reported — nothing exists to gate, and a legitimately partial run must be able to finish.
- **Research tab** (`ResearchPanel`). Inbox / Doing / Done / Archived columns over research cards only, the shared `FiltersBar`, collapsible columns and per-tab active counts — no stages, no gates. The New research dialog shows the effective preset (`research` band default, else board default) with a Configure presets entry; a provider/model chosen in BB's composer is forwarded and pinned as the card's override. It stays a full-viewport modal on phones (`fullscreenOnMobile`).
- **Strategy picker** (`StrategyPicker`, `researchStrategies`). Visual cards with instant search over label, summary and keywords. Research offers an ordered multi-pick of up to three, with the fourth option disabled and the cap as its stated reason; the plan strip repeats the order, the remaining slots and a per-entry remove. Explore keeps its single pick (radio cards, no preselected default, Start disabled until an explicit pick). A multi-strategy card runs its rounds **in the picked order, one worker at a time**, each appending a `###` section to the index — never parallel batches to merge. The server chains them; a step that will not start is retried on later sweeps and then named in the inbox. The card is not Done while the plan owes rounds, the last round rewrites `## Summary`, and "Explore another strategy" is refused while a plan runs. Reseed restarts the original strategy clean and clears the plan. A settled card says nothing about rounds, because an archived card must not promise a round that refuses to start.
- **Let Stelow choose** (`suggestResearchStrategies`, decision point `strategy-suggestion`). A deterministic keyword shortlist picks 3-6 candidates, one decision call asks one yes/no per candidate (8 s budget), and the picks land in the same editable selection in rank order, truncated to the cap. The result line names the path that answered — "Stelow picked 3 — edit any of them" versus "Stelow used its built-in rules: <reason>" — and every failure falls back to the shortlist. The button stays disabled with the reason on screen until the draft has text; it reads the draft the dialog itself renders, because the host mounts the composer with no plugin binding. Picks replace the selection, the note goes away with the first manual edit, manual picks are refused while a suggestion is in flight, and the suggestion is never submitted on the person's behalf.
- **Research index** (`researchIndex`, `parseResearchIndex`, `lib/research-index-sections.mjs`). The card renders the worker's `research-index.md` Summary as prose and its Outputs table with the Artifact column resolved to clickable artifact buttons (same reviewer as build). Opportunities render as a status list (✓ fanned out) with available/total counts — selection happens only in the fan-out dialog, never fake checkboxes. A non-conforming index falls back to the raw body without the Opportunities section, so nothing duplicates the fan-out panel.
- **Round files** (`researchRoundFiles`, `lib/research-rounds.mjs`). Every round persists its playbook output verbatim (one file per round, one per sub-step when a playbook fans out) under `rounds/` and registers each in the manifest; `research-index.md` stays the aggregator. The card lists rounds newest-first with run status (ready / pending / missing), missing composite substeps and unregistered state-dir files.
- **Output contracts** (`RESEARCH_STRATEGIES`). Each strategy declares `single`, `variant` or `composite` (plus expected substep slugs); missing substeps surface explicitly on the round, never as silent done.
- **Fan-out** (`fanOutResearch`, `FanOutDialog`, `bb stelow fan-out`). A selection-first dialog: nothing pre-checked, nothing created until the user confirms (selection resets only on open, never on background index reloads). Checked opportunities become build cards at triage (exploratory research into isolated exploratory cards); spawned boxes check off so retries never duplicate; the trail runs both ways. Workers fan out only after structured user confirmation, with IDs from the index, never prose.
- **Artifact chips in the thread** (`::stelow-artifact`). One directive per produced file, rendered as a clickable chip opening in bb's viewer. Directive syntax is stripped before the message is mirrored into card comments.
- **Quality seals in the thread** (`::stelow-quality`, `app.slots.messageDirective`, `qualitySeal`). One seal per produced file; the chip revalidates live and renders verified / hypothesis / needs-work / unverified with failure details on hover and a 44px touch target. Seals state checked provenance, never truth; unknown shapes and unreadable files read as unverified, and a failed revalidation reports `quality unavailable` instead of waiting forever.
- **Shared machinery.** Hero, questions, artifacts viewer, presets, retry/restart/reseed, worker history, inbox and realtime are the same components as build. Stage advance and intent editing refuse on research cards with the valid exit named.
- **Artifact guarantee** (`lib/research-artifacts.mjs`, `researchRoundIntegrity`). Round validity (non-empty, substantive, never a mirror of the index) is enforced in code: the plugin pre-creates every round file at spawn, and readiness requires a reviewable index AND every round valid AND every registered composite substep valid. Each substep is checked individually (`findInvalidSubsteps`); an invalid one surfaces as an inbox error and a `verify` FAIL naming file, slug and reason (missing, thin, mirrors the index, needs depth). Depth minima live in `lib/artifact-contracts.mjs` and run through `lib/artifact-validation.mjs` — a short file with the right name no longer passes. Inbox errors dedupe per substep, so ten failures are ten events. Broad Full Mapping requests scope first (Targeted / Full / Recommend via `bb stelow ask`); workers write the playbook's full result verbatim, never a condensed summary.
- **Completed research** (`isResearchReadyForReview`, `lib/research-ready.mjs`). An idle worker whose index parses to ≥1 opportunity is complete, never a `paused` stall: the sync moves the card to Done, resolves paused signals, and emits one `completed` event per index fingerprint. A user comment on a completed research card returns it to Doing and resumes. When the index declares web research unavailable, `verify`, `done` and the completion event carry hypothesis-only — the card completes structurally but is never announced as complete research.

## 9. Explore track
*When I want a single product step without the board, I want one stage, one input, one artifact.*

- **Explore tab** (`ExplorePanel`, `createExploreCard`, `stageCatalog`). Inbox / Doing / Done / Archived columns over explore cards only, the shared `FiltersBar`, collapsible columns and per-tab counts — no triage, no pipeline, no gates. The New exploration dialog shows the effective preset (`explore` band default, else board default) with a Configure presets entry; a provider/model picked in BB's composer is forwarded and pinned as the card's override.
- **Technique catalog** (`TECHNIQUE_CATALOG`, `lib/technique-catalog.mjs`). One entry per single-runnable workflow stage, mapping to its bundled skill — the single source for the picker, the worker prompt and the card detail.
- **One artifact per card** (`exploreArtifact`, `lib/research-artifacts.mjs`). The plugin pre-creates `explore-<stage>.md` at spawn (reseed re-creates it after wiping); Done requires real substance, fingerprinted per content so restarts earn a fresh completion event. Thin or missing artifacts idle as unfinished, never as Done. Present files must also meet their stage contract (`EXPLORE_CONTRACTS`); failures surface as `verify` FAIL lines and inbox errors naming the missing depth. The critique's `gaps:` frontmatter is machine-checked (`lib/gap-registry.mjs`): every row needs a known impact and resolution, high/critical impact must resolve as escalate, and a stated moderate-or-heavier effort on a medium gap must not resolve as an inline fix (`gap-underfixed`). Effort checks fail open when absent, so legacy registries never retro-fail. Inline YAML comments are annotations, not values, and `tests/gap-registry.test.mjs` parses the skill's own template so a worker who copies it verbatim passes.
- **Gap-to-scope loop** (`bb stelow gap-scopes`, `critiqueGapState`). Escalated gaps become `audit-gap` rework scopes in the card's own `stelow.json` entry — created by code (idempotent, trail comment), never by prose, never as new cards. A card with open gaps is not done: it loops back with `bb stelow advance execution`, executes the rework, re-runs the critique, and only then returns to audit for `done`, which refuses while escalations lack scopes or linked scopes stay open. The card shows the loop in Gaps & rework (counts, per-gap disposition, scope status, lead/cycle time via `gapSummary`); rework scopes carry a rework pill naming their gap, and the section lists every gap the registry named, not only escalated ones. A scope the audit set aside is `skipped`, which is resolved everywhere this loop counts — the `done` gate, `verify`, the batch writer and `gapSummary`'s `pendingScopes` — and the count has its own regression test (`tests/gap-summary-skipped-scope.test.mjs`) because the advisory was tested while the number was not. `isSkippedStatus` is required on both `buildGapSummary` and its deps, not defaulted.
- **Rework round budget** (`lib/rework-rounds.mjs`, `MAX_REWORK_ROUNDS = 3`). Each `gap-scopes` run that creates at least one scope spends one round, recorded as `rework_rounds`; idempotent re-runs spend nothing. A fourth escalation with unlinked gaps refuses instead of growing the cycle (`rework-capped`), naming the three exits: resolve inline and re-critique, skip the scope, or `bb stelow split`. Three is a leash, not a quality signal — an honest stop with doors, never a park without one. Every conversion names its round (`rework round N/3`) in the comment, stdout and trail.
- **Escalated gaps cite measurements.** An optional `evidence:` block per row (symbols, files, cymbal caller counts, sem covering tests, reversibility, proving check) is read by `normalizeGapEvidence`; absent reads as unmeasured, never a failure, and malformed fails as `gap-evidence-shape` so the format is taught rather than guessed. Conversion names how many escalations cite measurements and orders rework by evidence (irreversible + wide blast radius + no proving check goes to a human first), not by registry order. Risk is read off those axes, never labelled separately: impact times blast radius times irreversibility, discounted by verifiability (`lib/risk-reading.mjs`), and rework scopes inherit the reading at conversion, because a scope keeps only a description string otherwise.
- **Oscillation** (`lib/rework-metrics.mjs`). Rework that will not converge: a finding closed and re-opened across 3+ rounds. A never-closed escalation repeated across rounds is persistence, not oscillation. The rework line names oscillating findings on every surface that prints it, and the round-budget refusal names them too — the exit is a human decision, never another round.
- **Documented debt rides a date** (`expires: YYYY-MM-DD` plus `owner:` on the row; `lib/gap-debt.mjs`). Settled until the date, open after it: past-date debt rejoins the loop, `verify` warns (`EXPIRED …`) and `done` refuses, with three exits — fix inline, re-scope as escalated, or re-date with an owner. A malformed date fails the row where it is written, and expiry on any other resolution is ignored.
- **`bb stelow metrics [--json]`** reports lead/cycle per stage plus gap counts and escalated rate, read-only; without `--card` it aggregates the whole Build fleet. **Rework** is the number that says whether the loop is converging: a finding closed in one critique round and re-opened in a strictly later one. A gap still open is not rework, a finding new in a later round counts apart as `newAfterFirst`, and a card reviewed once reports `rate: null`, not 0. The card and the flow strip read the same `lib/` lines the CLI does, so the three surfaces cannot word a number differently; both lines are silent unless there is something to say. **Every number a person reads about a card is formatted in one place** (`lib/metrics-format.mjs`) — `n/a` and `0%` are decided once, and a card with no findings has no rate rather than a false zero. Done means every gap has a disposition and every escalation is executed; documented gaps are accepted debt by definition, fixed ones are auditable through the Decision section and trail. `verify --tests` warns the loop state early (UNSCOPED / OPEN), and advancing audit → execution names the open rework it picks up. Re-critique overwrites the same file; every matched critique is validated and every refusal names file plus expected-vs-found.
- **Gap areas across the fleet** (`bb stelow gaps [--card] [--area <glob>] [--status] [--json]`, read-only). Asks "what has already been flagged in this area?" through the artifacts the host already reads — no second parser, no new table, no write. Findings group by the registry's own `area`, one line per finding with the card that raised it; `--status` narrows what is shown and never what was read, and the header states both. A card with no execution critique is reported as such rather than as "no gaps", and a state directory whose card no longer exists is never read. Exit is 0 whenever the read succeeded, including zero rows. The commit trailer's `Stelow-Gaps:` line is the same tally, so a card's commit, its bundle and `bb stelow gaps --card` report one number.
- **Worktree storage** (`bb stelow storage [--json]`, `lib/worktree-storage.mjs`). Worktree disk usage attributed to cards (heaviest first, unattributed rows listed), read-only with per-path timeouts. Completed cards anchor checkout dirt to their verified test HEAD instead of implying leftovers.
- **Build document depth** (`buildDocDepths`, `contractForBuildArtifact`). At `done`, recognized workflow documents registered in `state.md` are validated against the same stage contracts; `audit.md`, receipts and unknown files never block. Only a matched document that fails depth refuses `done`, with file plus expected-vs-found.
- **Tri-state security scan** (`bb stelow scan --report <path>`, `lib/scan-contract.mjs`). A scan that did not run is not a clean scan: SARIF 2.1.0 or the neutral `{scanners, findings}` format reads as **clean** (exit 0), **failed** (exit 1, findings at `--fail-on`, default high), or **did-not-run** (exit 2 — missing, unreadable, unknown format, or incomplete `--require-scanners` coverage). The verdict records against the exact checkout and HEAD; `done` refuses without a recorded clean scan at this HEAD, with a different next action per state, and `verify --tests` warns the state early. "Checkout" means one repository, not one directory: a receipt at the project checkout and one at a card's linked worktree at the same HEAD are the same checkout (`sameGitEvidence`), while the mirror image still refuses, and a receipt from another HEAD always refuses. Guide: `docs/security-scans.md`.
- **Acceptance-tests mode at `done`** (`frozenAcceptanceOutcome`, `lib/build-gates.mjs`; `resolveRedFirstMode`, `lib/workflow-config.mjs`; `tests/frozen-acceptance.test.mjs`, `tests/frozen-acceptance-mode.test.mjs`, `tests/frozen-acceptance-ui.test.mjs`). **strict** refuses on the first failing frozen fact (baseline → test_map → red_proof → freeze_sha), **advisory** checks all four, prints the finding and records it, and still completes, **off** does not run the gate. The mode resolves in one place with the vendored helper's precedence, so scope close and submit cannot disagree. An unrecognised mode is treated as **absent**, not strict: it can never reach `off`, so a typo cannot switch the gate off. Red proof must be a **failing** run — `exit_code: 0` no longer satisfies it — and the card hero imports the same predicate instead of re-spelling it. `verify` derives its early warning from the same outcome `done` acts on. Guide: `docs/acceptance-and-dod.md`.
- **Shared machinery.** Board columns, list view, status pill, hero, questions, presets, retry/restart/reseed, worker history, inbox and realtime reuse the Research definitions (`LightweightTrackCard`, `markThreadRunning`, `noteAgentOutput`) — Explore adds only its catalog, prompt and artifact path.
- **Quality panel (Research + Explore).** Research cards show per-substep status (ready / missing / thin / needs-depth) from the same predicates `verify` enforces; explore cards resolve their file live through `qualitySeal`. Each panel carries one Repair action: post the failure list as a comment and resume the worker on existing rails.
## BB 0.43 adoption notes (deliberate scope)

Adopted where it pays: shared CLI help/suggestion table (`lib/cli-suggest.mjs`),
ask timeline labels + submission descriptions (`presentation`/`describeSubmission`),
dependent-thread ownership (`lifecycleOwnerThreadId` with strict-schema retry
fallback), `experimental_description` on all RPCs, palette command via
`app.commands.register` with `commandPaletteAction` fallback, and local squash
merge in the card shell (`lib/squash-merge.mjs`) — BB exposes no local squash
action. Dev types come from `@get-bb/plugin-sdk` 0.4.108.

Deliberately NOT adopted: preview core unchanged (native open-in-tab + iframe
already cover the Browser-control overlap; detect/spawn/port/log/share stays),
no project env vars for doctor (singleton design + audit trail), no full
`defineCli` migration (order-dependent grouping breaks with repeatable arrays).

Engines policy: the runtime floor stays `bbPluginSdk >=0.4.6` because the host
bundle (0.4.84) must accept the plugin — every new API use is feature-detected
with a fallback, so 0.4.108 is build-time types only.

Host-version note: the 0.43.3 APIs above went live with host 0.43.3 (historical note — current version in `package.json`), verified live: RPC methods are discoverable via `bb plugin rpc list`, and dependent-thread ownership, persistent requestInput presentation, and app.commands registration are served by the host. No plugin-side CLI substitute was built (YAGNI).

## Canonical stages and host-native execution

- **Shared stage catalog.** The board, state template, artifact ordering, playbooks, question contracts, and route projections read the generated upstream `stage-catalog.json`; the plugin no longer keeps a hand-maintained list of the 17 Build stages. A pinned sync preserves the last good catalog when an older upstream pin does not contain it.
- **Capability-negotiated execution.** Host-neutral execution adapters normalize run state and negotiate required capabilities before starting a recipe. Missing capabilities produce a named refusal or an explicit coordinator-owned sequential route; permission requirements are never silently weakened. The coordinator route is not presented as a native run and has no fabricated run ID, resume handle, or cancel semantics. The optional BB Workflows binding reports its real capability limits, including no per-call permission control, while the card remains the owner of human input and resume.
- **Context-aware native routing.** The router checks free facts first (write policy, missing capabilities, coordinator thread) before paying for the two-call availability probe, caches probe results per thread for 60s, and skips cards that already own a run for their stage in the reconcile sweep. A native decision then passes a context overlay: zero runnable tasks under the current context, or a coordinator human boundary while the live needs-input cycle is unproven, fall back with "Effective width: 0." / "Human boundary: coordinator." in the card trail. Width 1 stays native until live latency/success evidence says otherwise. The coordinator note and trail also carry the expected-output checklist so the worker sees every required artifact up front.
- **Durable native runs.** BB Workflows starts through the server-side `bb workflows run` bridge with inline, size-checked source and explicit project/thread context; each card run persists native identity, recipe, source hash, workspace, project, status, resume lineage, stop, completion dedupe, boundary identity, and artifact-validation state. Canonical stage entry performs preflight gates before mutating state, then dispatches the stage recipe. Outputs are staged per run and become successful only after the coordinator registers a receipt. The card detail exposes run status, a local-run deep-open action, and Stop, while native workers never own the card. A run that deliberately STOPS to name a decision is `needs_input`, not `failed`: the card shows "Waiting for you" and quotes the run's own question, so a wait is never a spinner with nothing behind it. Artifact rejections name the fields that failed, not just the file — "malformed: contrast.json" costs a run and tells the worker nothing it can act on. The host also reads the recipe script's OWN return value: a workflow finishing successfully only means the script ran, and a script that produced no task outputs is a failure rather than a pass — otherwise a recipe that did nothing surfaced three layers down as a missing file. Null-valued outputs read the same as missing ones, a completed task with no result entry fails loudly instead of succeeding empty, and dispatched schemas are sanitized for the engine safe subset (`pattern` is refused outright by host agent validation, so it is stripped from the dispatched copy while local validation keeps the full contract). Scope-map approval is a host decision, not agent prose: `bb stelow scope-approve` (or the `approveScopeMap` RPC) stamps `status: approved` with a host-minted receipt and an approver, refusing a map that violates its contract, one already approved, or an approval nobody can attribute — and it is the only writer of an approved map, so the X-ray is reachable from the real workflow instead of a hand-edited artifact. The approved map's Shape version is mirrored into `state.md` so X-ray freshness is a live signal instead of a permanent `unknown`. Every `bb stelow answer` refusal names its exit: which id space a recovery question lives in, and exactly which questions are still open in an incomplete batch. The deep-open route uses only the ledger's local `exec_…` identity: queued and running runs focus the run row, `needs_input` focuses the real card question when it is present (and falls back to the run row during the question-sync race), and succeeded, failed, and cancelled runs focus run history. Native Workflows run IDs and preview directives remain evidence in the row, never in-app navigation; unknown states or identities get no invented route. `needs_input` becomes a real, marker-bound card question, and only that answer resumes the child run. `scope-batch` remains coordinator-sequential except for the approved native pilot: disjoint scopes with satisfied claims fan out only when file-claims and isolated-workspace capabilities both report true, the batch fits the concurrency bound, every child returns a per-scope receipt (claim verification, files touched, artifact manifest), and the parent merge passes post-merge verification — any gate failure falls back sequentially with no partial fan-out, overlapping scopes never fan out, and `native_pilot_allowed=false` rolls everything back (see [docs/native-workflows.md](./docs/native-workflows.md)).

## Cross-cutting rules (apply to every feature above)

From `AGENTS.md` (State honesty): no phantom waits, per-kind inbox
resolution, one primary action per card state, destructives behind
confirms in Manage, `min-h-11` touch targets with `cursor-pointer`.

**"No phantom waits" is enforced at the read, not at the render.** Four
corrections landed as one rule, because each was a surface inventing an answer
it did not have:

- A card that has finished (`completed` or `archived`) projects no open
  questions at all — the rule the recovery rows already applied. The hero used
  to render "Needs your decision to continue / Answer below and the agent
  resumes on its own" over a finished card, because only the expired-question
  reader filtered terminality and the live-ask projection did not.
- A failed live question read is `unknown`, never "0 open". The card detail
  keeps the activity it already had instead of claiming the wait ended, the
  board keeps its last verified activity, the execution reconciler does not
  mark a boundary question as sent, and `bb stelow done` refuses with a
  retryable exit rather than closing a card over a question it could not see.
- **A successful read of zero questions ENDS an await.** The stored `activity`
  column is a projection, and nothing rewrites it when the question it named is
  answered, expires, or leaves with the thread that carried it — so
  `awaiting-answer` was a one-way door: the rule was
  `openQuestions > 0 ? "awaiting-answer" : stored`, which treats a resolved
  question and an unreadable source as the same input. Three cards sat amber
  with nothing to answer (card_hce4tykn, card_qimjr9z4, card_g89gtmwt), and one
  worker was refused with "the card won't take a second question while one is
  pending" by the card it had already answered. The rule now has the three
  states it always needed, in `lib/card-activity.mjs`: unknown keeps the
  projection, a live question re-asserts the wait, and zero ends it. `error`
  and `held` describe the worker and outrank the count. Pinned by
  `tests/card-activity.test.mjs` for both projections separately, because the
  board and the detail are two readers of one column and they drifted.
- A research/explore worker that is verifiably running clears the previous
  `last_error`, as the build projection always did. Only the resume paths used
  to clear it, so a card that failed once kept telling the reader to reseed,
  next to a worker that was running and never needed reseeding.
- A quiet poll completion writes through the same completion writer as
  `bb stelow done` (`server/runtime/card-completion.ts`), so it cannot keep a
  stale error or skip the auto-continue reset the explicit path performs.

**A stage is named by its label, on every surface, or not at all.**
`stageLabel()` is the single source: the stored slug (`int-gate`, `plan-gate`)
is a database key, a CLI argument, and a prompt token — never a word to show a
reader. The card UI mostly got this right on its own (pills, timeline, phase
rail, board columns all route through the catalog), which is exactly why the two
that did not were invisible: the mention picker's subtitle rendered
`int-gate · in-progress`, and the worker-restart trail read *"continuing from
the int-gate stage"*.

The mention picker is the worst place to get this wrong, because it is the one
surface where a card is chosen **before** it is opened — the stage in that row
is often the only thing telling two cards apart. `tests/stage-vocabulary-surfaces.test.mjs`
drives the provider the host actually registers and walks the whole catalog, so a
stage that reaches the picker as a slug fails naming itself.

One label per stage is enforced in `workflow-contracts.test.mjs`, and
`tests/stage-vocabulary-rules.test.mjs` adds the two rules that made this one
worth having: **only the catalog may declare a stage name** (a second map is how
two surfaces start disagreeing, and the symptom is a reader concluding that
"Interface gate" and `int-gate` are two different stages), and **no stage's label
may be its own stored id** (shipping a stage with no name is a normal accident,
and a variable name on screen is what it looks like).

**The labels are written for a product team — a product manager, a designer, and
a developer all reading the same card.** That was the actual complaint: `Plan
gate`, `Diff gate`, `Interface selection`, `Shape proposal` and `Choose work` are
the team's internal vocabulary printed at someone deciding whether to trust a
plan. So the four decision stages are now named after **who decides**, which is
the one fact a reader actually wants and the one a name can carry:

| stage id | was | now | whose call |
|---|---|---|---|
| `gate` | Product gate | **Product Review** | product |
| `int-gate` | Interface gate | **Design Review** | design |
| `plan-gate` | Plan gate | **Technical Review** | engineering |
| `diff-gate` | Diff gate | **Code Review** | engineering |

and the rest follow one voice — a noun phrase naming the work, the shape
"Tech Planning" already had: `select` → **Prioritization**, `context` → **Project
Context**, `shape` → **Product Proposal**, `selection` → **Interface Choice**,
`execution` → **Implementation**. "Diff" is gone because it is a git term, not a
product one.

The stored ids stay. They are database keys, CLI arguments and prompt tokens, and
renaming one is a migration for no reader-visible gain. Only the labels moved, and
each stage's `produces` line with it — those lines render beside the label on the
workflow map and the stage timeline, so a label that says "Product Review" next to
prose reading "Product gate: decides whether…" is the same word meaning two
things, which is the bug this whole rule exists to prevent.

What no test can decide is whether a label is *good* — "Plan gate" satisfied both
machine rules for months. That is a product call, and it was made by a person.

Status is the same shape of problem, and the answer turned out to be the mirror
image of the stage rule: **names are axis-specific, appearance is not.**

Every axis now has one owner and a name, beside the values it names:

| axis | values live in | names live in | constrained by |
|---|---|---|---|
| stage | `data/stelow-stage-catalog.json` | `stageLabel()` | the catalog's own shape |
| trackable | `lib/trackables.mjs` | `TRACKABLE_STATUS_LABELS` | `TRACKABLE_STATUSES` |
| run | `execution_runs` CHECK | `RUN_STATUS_LABELS` | the SQL CHECK |
| card | `lib/card-status.mjs` | `CARD_STATUS_LABELS` | `assertCardStatus` at both write paths |

`statusTone` and `statusGlyph` are the deliberate exception: they are called with
a card's status AND a scope's, and that is correct, because colour and shape are
the one fact that does not need an axis. A finished card and a finished scope are
both green; a status that reads "done" by colour also reads as done in high
contrast and to someone who cannot see colour. So tone and glyph live together in
`lib/detail-presentation.mjs` and answer for every axis, while names stay with
their own.

**A label and a sentence are different registers.** A label sits in a list and is
a noun phrase ("Needs input"); a refusal reads "This run is ___" and needs a
predicate ("waiting on a decision"). Substituting one for the other gives "This run
is Needs input", and the tempting fix for that — keep a second map — is how raw
slugs like "This run is succeeded" reached a reader in the first place. So both
registers live beside the values (`RUN_STATUS_LABELS` and `RUN_STATUS_PHRASES`),
the phrase defaults to the label, and only the four statuses that read
differently are listed. A new status added to the CHECK constraint therefore gets
a grammatical sentence without anyone remembering to add it.

**Nothing a reader sees changed except where it was wrong.** These are the words
that were already on screen, which is why the pass was kept separate from the
stage labels, where rewording WAS the complaint: doing both in one change would
have made the move unreviewable, because you could not tell whether a text got
worse or merely moved.

A card's statuses (`draft`, `pending`, `in-progress`, `paused`, `completed`,
`archived`) were established by asking **who writes the value**, not which
vocabulary the word appears in. That distinction earned its place immediately: a
first version of this list had four values and asserted in its own comments that
"`pending` is a trackable", so the validator threw on the creation of every
Research and Explore card and on every drag back to Bucket — a regression the
suite did not catch, because no test created a lightweight card.
`pending` is both a card status and a trackable status, and sharing one entry
between the two machines is precisely the collision this work exists to end.
`tests/card-status-vocabulary.test.mjs` now cross-checks the literals read out of
the two write paths against `CARD_STATUSES`, so a vocabulary that omits a value
the app writes fails naming it.

**The schema has no CHECK on `cards.status`, on purpose.** SQLite cannot add one
to an existing table; it takes a rename, a rebuild, a copy and a drop. This repo
has done that before, so the pattern is not foreign — but `cards` is the central
table, threads write to it continuously, and a rebuild buys little when every app
write already passes through two functions that refuse an unknown value by name.
What a CHECK would add is protection against writes that bypass the app, and that
is left open deliberately: a loud refusal at the boundary beats a constraint that
fails during a migration. If the column is ever rebuilt for another reason, add
the CHECK then, from `CARD_STATUSES`.

`server/contracts.ts` no longer exports one twelve-value `statusSchema`. That single
enum served **two** card sites and **six** pendency sites — tasks, scopes, board
workflows and workflow phases — which is why it had twelve: it was the union of
the two axes plus `planning` and `approved`, which belong to neither (`approved`
is a scope MAP status, `planning` is a stage name). Nothing could reach those two
as a status at all, and an enum admitting unreachable values cannot fail fast on
a reachable one.

It is now `cardStatusSchema` and `trackableStatusSchema`, split by axis. The
boundary refuses `planning` and `approved`, and refuses `draft` where a pendency
belongs. **Split rather than narrowed**: narrowing to a card's set would have
broken every scope, task, workflow and phase, which legitimately hold `blocked`,
`done`, `skipped`, `escalated` and `failed`. The axes overlap on exactly three
values — `pending`, `in-progress`, `completed` — which is what makes the split
safe rather than a new source of refusals.

These two lists are written out rather than derived from the constants, and that
is recorded in the file because it looks like the mistake it would otherwise be.
A `.ts` file cannot take a type from a `lib/*.mjs` constant here: importing the
module by extension resolves its runtime and its declarations as two unrelated
type identities, which propagates a nominal mismatch through the whole RPC type
graph and fails `tsc` in `rpc-surfaces.ts` — four files from the import that
caused it. Deriving was tried and reverted;
`tests/status-axis-boundary.test.mjs` pins both lists to the machine instead.

**A card's status was being read through the pendency normalizer, at ten
call sites**, and it only ever worked by accident: the scope vocabulary was an
inaccurate superset containing every card status, so every value passed
through unchanged. Describing that vocabulary accurately turned the accident into
a live fault — `normalizeStatus("archived")` returns `pending`, so every guard of
the form `normalizeStatus(card.status) === "archived"` silently starts answering
false. A card that cannot be archived, and a board that cannot tell an archived
card from a live one, is not a type error; it is a card.

The compiler found it, which is worth stating plainly: narrowing the scope
vocabulary produced a type error pointing at `rpc-surfaces.ts`, four files from
the annotation that was actually wrong. Cards now read through `readCardStatus`,
and the injected dep is named `cardStatusOf` because **every** consumer of it was
asking about a card — the GitHub issue flow, issue comments and artifact
publication all ask "is this card archived?" and none asked about a scope. The
scope reader stays, for scopes.

The mention picker now names both rows. It was the one surface still printing
`in-progress` and `pending` beside a properly-labelled stage — the same word
meaning two things one string apart — and it carries **two axes**: a board
workflow's status is a trackable (via the scope reader) while a card's is a card
status, so the two rows are named by different vocabularies and both rows sit in
the same picker.

`tests/vocabulary-one-owner.test.mjs` holds the single-owner rule for all four
axes, in one place, and checks both directions: nothing declares a map outside its
owner (naming the file), and every owner still declares its map (so deleting a
vocabulary cannot pass by leaving the permission behind). It is deliberately
imperfect about *syntax* — it recognises a declaration shape, not every way one
can be written — so it guards the four known maps rather than pretending to
enforce a property no regex can enforce.

Research-substep quality (`ready`, `missing`, `invalid`, `needs-depth`) is a fifth
axis with its own vocabulary in `components/detail/research-quality-section.tsx`.
It is not consolidated and the one-owner test does not claim it, because it was
checked value by value and shares nothing with the axes above. Its two
self-labelling entries — `ready: "ready"` and `missing: "missing"` — are now
words, since a label that equals its stored value is the shape the stage rule
forbids everywhere else.

**Research ROUND status is the exception, and it is a trap rather than a
collision.** The round type declares `ready | pending | missing`, and `pending`
is also a card status and a pendency status. Nothing renders it today, so there is
no wrong word on screen — but the first person to render a round's status would
get a value that belongs to two other machines and no way to tell which. The
round axis is therefore the one place where "no collision" would have been the
wrong claim, and the honest description is "unused, and it should not be used
without deciding whose `pending` this is".

One overlap survives by decision rather than by accident: `completed` is both a
board column and a card status, and they are labelled differently — "Done" on the
board, "Completed" in a search result. A board column is a place and "Done" is the
conventional name for it, so the convention is kept and the difference is pinned
rather than left to be tidied away. It never appears twice on one screen: the card
pill shows the column, the mention picker shows the status, and a reader is never
shown both words for one card at once.

**The host's own answer is the only authority on whether a worker is
running.** A message the host queued has not been dispatched, whatever the
call returned. Any projection that reads "running" from a call that did not
throw is a phantom wait, and the three ways that shows are the same: a card
that lies about working, a budget spent on turns that never started, and a
notification asking a person to fix something the system is already fixing.
When the host names a wait, read it (`threads.queuedMessages.list`), project
it, and offer no action.

**One thing the cache measurement exposed and did not fix: the skill pointer is a
glob.** Every build path tells the worker to load `stelow-workflow-*` — seventeen
skills whose entry documents total 215,756 bytes (~54k tokens) if a worker takes
the instruction literally, against a 12,100-character prompt it was just handed.
The prompt is not the expensive part of a spawn; the eager-load instruction is, by
an order of magnitude. The pointer is left as it is because narrowing it changes
which methodology a worker sees, and that is a workflow-authoring decision rather
than a test finding. `tests/prompt-cache-order.test.mjs` prints the numbers.

**The run bundle's token evidence reads both families, and states which kind of figure
it is printing.** The bundle writer asked only for `thread/tokenUsage/updated`, so on a
card whose workers are ACP-backed it wrote "Unknown — no token reports at export time"
while a context-window reading was available — the same blind spot the panel had. It now
reads both families, one query each, and the manifest's wording follows the figure: a
provider total says "provider-reported", a context reading says "estimated from the
providers' context-window readings", and a figure with no recorded provenance says so
rather than claiming one. A sum of measurements and estimates is not itself a
measurement, so the total carries the weakest provenance among its parts — which is the
same rule as printing no total rather than a zero for unknown.

**A rule that was drifting across three templates is now one clause, and a clause
that renders the word `undefined` fails a test.** The command-failure rule — read a
`bb stelow` command's stderr once and continue rather than spending the turn debugging
the CLI — lived in three templates with three wordings: "continue the workflow" in the
spawn path, "continue" in the restart path, and a third in the reseed path. That is the
drift shape this work started from, caught mid-divergence rather than after a worker
was spawned with the weaker version. It is now `COMMAND_FAILURE_RULE` in the bag, so
every build path renders the same sentence.

Moving it exposed a failure mode nothing was watching for: a clause wired from a value
the fixture does not carry renders the literal word `undefined` in the clause's place,
and the prompt still reads as a prompt — the worker is told "undefined" and nothing
fails. `tests/prompt-path-contract.test.mjs` now rejects any path whose rendered prompt
contains `undefined` or `null`, which is the subtler sibling of the empty-render check
it already had: an empty string leaves a blank line nobody notices, and `undefined`
leaves a word that looks like content. Cross-card cacheable prefix improved to
90.7%–97.1% in the process, and the authored duplication fell from 2,236 to 2,092
characters.

**Two failure causes stopped being advised as if answering would fix them.** A provider
rate limit and an unowned card both closed their error note with "Answering below resumes
the worker", which is false for both: nothing is pending, and the reader was pointed at a
box whose answer goes nowhere. The unowned case already had `isOwnershipRefusal`; a rate
limit now has `isRateLimitFailure`, matched on the provider's **status code** rather than
the word "limit" — a card's own exploration limit and a file-claim limit both contain that
word, and telling a reader to switch providers for one of those is the wrong door. The
advice names the action that clears it (switch this card's provider or model, or wait the
window the provider stated) and warns that retrying now re-hits the same limit.

**A result crossing the RPC wire no longer carries a key holding `undefined`.** The board
failed with `rpc result at $result.redFirst is not a JSON value (undefined)` on any board
whose stored defaults predate red-first, because `resolveKnobInput` returns `undefined`
for "absent, derive me downstream" by contract and the handler echoed that straight into
its result. `JSON.stringify` would have dropped the key, but the host validates the object
before serialising, so it refused the whole call. Fixed at the three call sites that built
such a key, and guarded at the boundary with `withoutUndefined` so a fourth cannot
reintroduce it.

**A quota refusal stopped being advised as a rate limit.** The provider wraps
*"Insufficient account funds"* inside a message that also reads *"Rate limit exceeded"*, so
the rate-limit branch matched first and the hero told the reader to wait — advice that never
clears an unfunded account. `isQuotaFailure` now names that cause, `rateLimitAdvice` refuses
to claim it, and `quotaAdvice` states the only card-side fix (top up, or switch this card's
provider or model). A genuine 429 keeps exactly the advice it had.
`tests/rate-limit-refusal.test.mjs` pins both directions.

**A card archived by a drag stopped wearing a live worker state.** Five cards archived
within three seconds of each other by a bulk drag kept `activity` at `error` (three),
`running` (one) and `awaiting-answer` (one), so the hero rendered a live-looking state on a
card the reader had just put away. `cancelCard` always wrote `status: archived` **and**
`activity: idle`; the drag reached the same terminal place by a path that wrote only
`status`. A terminal card now projects no worker state from any path.

**A deleted worker thread stopped being re-reported as missing.** Two cards sat on
`HTTP 404: Thread not found` with the dead id still recorded: every poll rewrote the same raw
host string, every Retry re-read the same missing thread, and one still advertised "The agent
is waiting for your answer to continue" over a thread that had been deleted. The string
appeared nowhere in `server/**` or `lib/**`, so nothing could tell a gone thread from a host
hiccup. The projection now clears the dead id and names the action (start a new worker),
while an ordinary read failure keeps both the raw message and the worker id — a transport
fault must not orphan a worker that is still there.

**An archived worker thread stopped offering a Resume that could only be refused.** Only a
404 cleared the worker id, and a thread archived by someone else — `auto-archive` closes idle
hidden threads, and every Stelow worker is one between turns — still answers
`threads.get` with its ordinary `idle` status. The poll read that as a live parked worker, so
the card projected "idle with unfinished work" and offered Resume over a thread the host
refuses input for: `Retry` answered *"this card's worker thread is archived"* forever, which
is a button that cannot succeed. Both polls (build, and the research/explore track sweep) now
flip an archived or deleted thread to `worker_thread_id: null` with the action named, so the
card falls back to Start and opens a fresh worker instead. Silence is still not a verdict: a
live thread projects nothing from this path, and a read that fails keeps the card as it was.

**The error note stopped offering a conversation a workerless card does not have.** The hero's
closing sentence was "Answering below resumes the worker" for every failure that was not a
quota, a rate limit or an unowned card — including the one this repair writes, where the card
has no worker left to resume. A card with no worker is now told that Start opens a fresh one;
a card that still owns its worker keeps the original sentence.

**A provider refusal stopped earning an automatic nudge.** A thread whose turn failed on
`provider.quota` idled for 18 hours and was then told "Continue the Stelow workflow now from
the current stage" on its next idle edge — into the same refusal, which counted as progress
because the output differed from the last idle baseline. Auto-continue now refuses when the
card's last error is a quota or rate-limit refusal, and says so; an ordinary failure keeps
the existing behaviour. In the same pass, a file claim can no longer outlive its own TTL: six
claims for one parked card held `AGENTS.md`, `package.json` and `FEATURES.md` for 67 hours
against a 30-minute TTL, blocking every other card on the shared checkout.

**A worker's orientation cost is measured and shown, not assumed.** A worker's first
turn is the most expensive and least informed: it has just been handed a
12,000-character prompt naming its stage, and the skill family it used to be told to
read is seventeen skills whose entry documents total 215,756 bytes (~54k tokens)
against that prompt. Nothing stopped it reading them before doing anything. It is
observable now because a skill load is a `toolCall` item whose arguments name a
`SKILL.md`, so `lib/first-turn-contract.mjs` derives the verdict from what the worker
DID: reads before the first `bb stelow advance` are orientation spent before work,
reads after it are the legitimate case, and reading the repository never counts.
Violations are reported on the card and never blocked — the plugin cannot stop a tool
call in flight, and a rule enforced by refusing work is a deadlock with a good error
message. Measured on this checkout: exactly one skill read across ten workers, which
is why this is a report rather than a gate.

**A prompt's own prefix is now shared between cards, and the provider serves it from
cache — measured on live workers, not on fixtures.** Provider caching is prefix matching,
so the reusable region ends at the first byte that differs, and the state dir sat at
character ~106 ahead of the entire 10 KB clause block every build path renders
identically. All three build paths now open with the same `WORKFLOW_INTRO`, state the
shared clauses in one canonical order, and put every per-card value (state dir, intent,
knobs, request) last.

Validated end to end. A worker spawned through the RPC carried the reordered prompt: the
intro at character 0, the clause block ending at 10,896, the first per-card value at
10,994 — **90.5% of the 12,332-character prompt is a prefix two cards share**, against
1.3% with the state dir first, so the reorder multiplies the reusable region by 70x. The
provider confirms it: three live workers on the `pi` provider each reported a first
snapshot with **99.3%, 99.1% and 89.3% of their input served from cache** (61,470 /
50,944 / 51,032 cached tokens against 446 / 487 / 6,118 fresh). Fleet-wide across 74
threads the cache read 60,386,501 tokens against 54,840,152 fresh.

**The two tracks were the paths that reorder did not reach, and they were the worst
offenders.** Research and explore interpolated the strategy and the stage in the
opening sentence of Step 1 — character 823 and 824 — so two cards on different tracks
shared 7.2% and 9.6% of their prompt while the whole shared contract sat behind the
value. Their steps now name `<strategy>`, `<stage>`, `<artifact>`, `<round-file>` and
the other per-card values, and one "Your card values" block at the end defines each
one once. Measured on two different cards: research 7.2% → **93.0%** of 9,689
characters (9,015 cacheable, ~169 re-paid tokens of ~2,423) and explore 9.6% →
**91.8%** of 6,702 (6,152 cacheable, ~149 of ~1,687). The prompts also shrank:
research 11,414 → 9,690 characters, explore 8,603 → 6,702.

**The completion rule is split per track, so a research worker stops reading about an
`audit` stage it cannot reach.** `DONE_PROTOCOL` was 2,479 characters, ~2,300 of them
the build path — the `audit` stage, `verify --tests`, the gap loop, `audit.md`, the run
bundle — and research and explore read all of it on every spawn while the one sentence
they owed was buried in the middle. It is three consts now: `DONE_PROTOCOL_CORE`
(finish with `bb stelow done`, never announce), `DONE_PROTOCOL_TRACK` (178 characters,
core plus the verify sentence, rendered by both tracks) and `DONE_PROTOCOL` (2,409
characters, core plus the build payload, rendered by the three build paths). No track
lost its completion rule and no build path lost one of its own; the assembly is
asserted in `tests/prompt-budget.test.mjs`, and the cache floor per path in
`tests/prompt-cache-order.test.mjs` (75% for the tracks, 85% for the builds).

Two limits worth stating. The ACP-backed providers (`acp-opencode`, which 8 of 10
workers run on) emit no usage event of any kind — 88 events on one such worker, none of
them a token or context reading — so their cost is unmeasurable from the host and the
history row shows a dash rather than a number. And the reusable region includes the
harness's own system prompt and tool definitions, which are shared across every thread
regardless of this change; what the reorder does is put the stelow prompt's own prefix
inside that region instead of leaving it behind a per-card value.

`tests/prompt-cache-order.test.mjs` holds the ordering rule and an 85% floor on every
pair, so a per-card value drifting back into the prefix fails rather than printing a
smaller number nobody reads.

**The prompt-duplication metric was measuring the bag doing its job, and it is
replaced.** `duplicatedChars` reported 22,805 characters of duplication across the
five spawn paths, and block by block 21,883 of them — 39 of 44 blocks — came from
the shared clause consts that the bag exists to render into every path that owes
them (`USER_INPUT_CONTRACT`, `DONE_PROTOCOL`, `SPLIT_PROTOCOL`). So the number was
largest exactly where the architecture was working, and an optimization loop given
it would have earned the reduction by deleting protocols from the paths that need
them, fighting every guard added in this session. `composedDuplicationChars`
subtracts the clauses first and counts only prose a template authored itself: 2,118
characters, 13.0% of the 16,233 the templates write, against a naive 40.8% of all
rendered text. The naive figure is still reported, labelled `_naive`, because the
gap between them is the fact worth keeping.

**One planned optimization was refuted by reading the text it proposed to
delete.** A detector was written for "a clause rendered into a path that cannot act
on it" and it accused 5,786 characters: `doneProtocol` and `draftProtocol` in the
research and explore paths. Reading the clause showed the opposite — `DONE_PROTOCOL`
routes by card kind in its own prose ("Build cards complete only at the `audit`
stage; research/explore cards complete only after `bb stelow verify` passes"), so the
text the detector called irrelevant was a rule written specifically for those paths,
and deleting it would have removed the completion rule from every research card. The
lesson is recorded with the finding: applicability needs the text read, not a marker
matched — and the later split honours it: the routing sentence now lives in
`DONE_PROTOCOL_TRACK`, which both tracks render, rather than being deleted from them.

**An adversarial review of that fix found two holes it had left, and both are
closed.** The first: a single request for both usage families with a small limit is
not equivalent to asking per family, because the families interleave — on 2 of the
148 threads that report both, the newest two events are both context readings, so a
two-event page discarded a real provider total (1,125,141) in favour of an estimate
(329,821). Each family is now asked for on its own, so its newest event is
guaranteed rather than probable. The second: the collapsed summary summed every
worker — nine of the ten real ones being estimates — and still called the result
"provider-reported tokens across all workers", which on that fleet is 2,490,239 of
which 81% is estimated. `totalUsageProvenance` in `lib/token-usage.mjs` now reports
what the sum is made of, unattributed figures count as estimates rather than being
assumed reported, and the always-visible summary line carries an `(est.)` badge and
a tooltip that matches what it actually summed.

The review also proved two of the new assertions worthless, and they are fixed
rather than kept: the "measurement wins" fixture used the SAME number in both
families, so a mutation returning the estimate while labelling it `provider` stayed
green — the two values are now distinct, so the assertion discriminates between the
label and the value. And the reader's family list had no assertion at all, so
reverting it to the token family alone — the exact bug — passed every suite; a
topology pin now requires both families, counted per call site, because a
"found anywhere" check is satisfied by a different reader's call.

**A refused retry says so on the card, and every card can have a token budget.**
The auto-retry declined to retry five real runs and recorded none of them: each
reached `attemptAutoRetry`'s stage guard with the card already advanced past the
failed stage (`scope` → `audit`), and the guard was a bare `return idle`, so
`auto_retry_count` read 0 on all 54 rows — indistinguishable, from outside, from
"no retry was ever applicable". That is the phantom wait the project's rules
forbid, and the reason it was invisible is that the rule lived in three separate
`if` statements instead of one function. It lives in `lib/retry-decision.mjs` now:
one decision, every refusal naming a reason and an exit, recorded on the card as an
openable trail comment. Only a refusal that leaves a person a decision pages them —
a card that moved on resolves itself and must not become inbox noise. A card that
failed for a reason outside this path is not re-recorded here, because the caller
already wrote that line and one fact belongs in one place.

**A card has no spend ceiling, and that is now stated as the open gap it is.** Measured:
87,296 to 477,684 tokens per worker thread on this checkout, with nothing anywhere
comparing that to a limit. A budget module was written and tested — two thresholds, an
80% warning that records without blocking and a 100% stop that asks a structured
question with both numbers and three named paths — and then **removed**, because nothing
called it: no UI set a limit, no column stored one, and no pass checked one. A tested
module with no consumer is worse than no module, because it reads as a shipped feature.
The rule it encoded is worth building later, deliberately: a limit nobody chose is worse
than no limit, an unreadable spend is unlimited for a different reason than an unset one,
and a budget of zero or less must be unset rather than an instant stop.

**The run bundle's token evidence reads both families, and states which kind of figure
it is printing.** The bundle writer asked only for `thread/tokenUsage/updated`, so on a
card whose workers are ACP-backed it wrote "Unknown — no token reports at export time"
while a context-window reading was available — the same blind spot the panel had. It now
reads both families, one query each, and the manifest's wording follows the figure: a
provider total says "provider-reported", a context reading says "estimated from the
providers' context-window readings", and a figure with no recorded provenance says so
rather than claiming one. A sum of measurements and estimates is not itself a
measurement, so the total carries the weakest provenance among its parts — which is the
same rule as printing no total rather than a zero for unknown.

**A rule that was drifting across three templates is now one clause, and a clause
that renders the word `undefined` fails a test.** The command-failure rule — read a
`bb stelow` command's stderr once and continue rather than spending the turn debugging
the CLI — lived in three templates with three wordings: "continue the workflow" in the
spawn path, "continue" in the restart path, and a third in the reseed path. That is the
drift shape this work started from, caught mid-divergence rather than after a worker
was spawned with the weaker version. It is now `COMMAND_FAILURE_RULE` in the bag, so
every build path renders the same sentence.

Moving it exposed a failure mode nothing was watching for: a clause wired from a value
the fixture does not carry renders the literal word `undefined` in the clause's place,
and the prompt still reads as a prompt — the worker is told "undefined" and nothing
fails. `tests/prompt-path-contract.test.mjs` now rejects any path whose rendered prompt
contains `undefined` or `null`, which is the subtler sibling of the empty-render check
it already had: an empty string leaves a blank line nobody notices, and `undefined`
leaves a word that looks like content. Cross-card cacheable prefix improved to
90.7%–97.1% in the process, and the authored duplication fell from 2,236 to 2,092
characters.

**Two failure causes stopped being advised as if answering would fix them.** A provider
rate limit and an unowned card both closed their error note with "Answering below resumes
the worker", which is false for both: nothing is pending, and the reader was pointed at a
box whose answer goes nowhere. The unowned case already had `isOwnershipRefusal`; a rate
limit now has `isRateLimitFailure`, matched on the provider's **status code** rather than
the word "limit" — a card's own exploration limit and a file-claim limit both contain that
word, and telling a reader to switch providers for one of those is the wrong door. The
advice names the action that clears it (switch this card's provider or model, or wait the
window the provider stated) and warns that retrying now re-hits the same limit.

**A result crossing the RPC wire no longer carries a key holding `undefined`.** The board
failed with `rpc result at $result.redFirst is not a JSON value (undefined)` on any board
whose stored defaults predate red-first, because `resolveKnobInput` returns `undefined`
for "absent, derive me downstream" by contract and the handler echoed that straight into
its result. `JSON.stringify` would have dropped the key, but the host validates the object
before serialising, so it refused the whole call. Fixed at the three call sites that built
such a key, and guarded at the boundary with `withoutUndefined` so a fourth cannot
reintroduce it.

**A worker's orientation cost is measured and shown, not assumed.** A worker's first
turn is the most expensive and least informed: it has just been handed a
12,000-character prompt naming its stage, and the skill family it used to be told to
read is seventeen skills whose entry documents total 215,756 bytes (~54k tokens)
against that prompt. Nothing stopped it reading them before doing anything. It is
observable now because a skill load is a `toolCall` item whose arguments name a
`SKILL.md`, so `lib/first-turn-contract.mjs` derives the verdict from what the worker
DID: reads before the first `bb stelow advance` are orientation spent before work,
reads after it are the legitimate case, and reading the repository never counts.
Violations are reported on the card and never blocked — the plugin cannot stop a tool
call in flight, and a rule enforced by refusing work is a deadlock with a good error
message. Measured on this checkout: exactly one skill read across ten workers, which
is why this is a report rather than a gate.

**A prompt's own prefix is now shared between cards, and the provider serves it from
cache — measured on live workers, not on fixtures.** Provider caching is prefix matching,
so the reusable region ends at the first byte that differs, and the state dir sat at
character ~106 ahead of the entire 10 KB clause block every build path renders
identically. All three build paths now open with the same `WORKFLOW_INTRO`, state the
shared clauses in one canonical order, and put every per-card value (state dir, intent,
knobs, request) last.

Validated end to end. A worker spawned through the RPC carried the reordered prompt: the
intro at character 0, the clause block ending at 10,896, the first per-card value at
10,994 — **90.5% of the 12,332-character prompt is a prefix two cards share**, against
1.3% with the state dir first, so the reorder multiplies the reusable region by 70x. The
provider confirms it: three live workers on the `pi` provider each reported a first
snapshot with **99.3%, 99.1% and 89.3% of their input served from cache** (61,470 /
50,944 / 51,032 cached tokens against 446 / 487 / 6,118 fresh). Fleet-wide across 74
threads the cache read 60,386,501 tokens against 54,840,152 fresh.

Two limits worth stating. The ACP-backed providers (`acp-opencode`, which 8 of 10
workers run on) emit no usage event of any kind — 88 events on one such worker, none of
them a token or context reading — so their cost is unmeasurable from the host and the
history row shows a dash rather than a number. And the reusable region includes the
harness's own system prompt and tool definitions, which are shared across every thread
regardless of this change; what the reorder does is put the stelow prompt's own prefix
inside that region instead of leaving it behind a per-card value.

`tests/prompt-cache-order.test.mjs` holds the ordering rule and an 85% floor on every
pair, so a per-card value drifting back into the prefix fails rather than printing a
smaller number nobody reads.

**The prompt-duplication metric was measuring the bag doing its job, and it is
replaced.** `duplicatedChars` reported 22,805 characters of duplication across the
five spawn paths, and block by block 21,883 of them — 39 of 44 blocks — came from
the shared clause consts that the bag exists to render into every path that owes
them (`USER_INPUT_CONTRACT`, `DONE_PROTOCOL`, `SPLIT_PROTOCOL`). So the number was
largest exactly where the architecture was working, and an optimization loop given
it would have earned the reduction by deleting protocols from the paths that need
them, fighting every guard added in this session. `composedDuplicationChars`
subtracts the clauses first and counts only prose a template authored itself: 2,118
characters, 13.0% of the 16,233 the templates write, against a naive 40.8% of all
rendered text. The naive figure is still reported, labelled `_naive`, because the
gap between them is the fact worth keeping.

**One planned optimization was refuted by reading the text it proposed to
delete.** A detector was written for "a clause rendered into a path that cannot act
on it" and it accused 5,786 characters: `doneProtocol` and `draftProtocol` in the
research and explore paths. Reading the clause showed the opposite — `DONE_PROTOCOL`
routes by card kind in its own prose ("Build cards complete only at the `audit`
stage; research/explore cards complete only after `bb stelow verify` passes"), so the
text the detector called irrelevant was a rule written specifically for those paths,
and deleting it would have removed the completion rule from every research card. The
lesson is recorded with the finding: applicability needs the text read, not a marker
matched — and the later split honours it: the routing sentence now lives in
`DONE_PROTOCOL_TRACK`, which both tracks render, rather than being deleted from them.

**An adversarial review of that fix found two holes it had left, and both are
closed.** The first: a single request for both usage families with a small limit is
not equivalent to asking per family, because the families interleave — on 2 of the
148 threads that report both, the newest two events are both context readings, so a
two-event page discarded a real provider total (1,125,141) in favour of an estimate
(329,821). Each family is now asked for on its own, so its newest event is
guaranteed rather than probable. The second: the collapsed summary summed every
worker — nine of the ten real ones being estimates — and still called the result
"provider-reported tokens across all workers", which on that fleet is 2,490,239 of
which 81% is estimated. `totalUsageProvenance` in `lib/token-usage.mjs` now reports
what the sum is made of, unattributed figures count as estimates rather than being
assumed reported, and the always-visible summary line carries an `(est.)` badge and
a tooltip that matches what it actually summed.

The review also proved two of the new assertions worthless, and they are fixed
rather than kept: the "measurement wins" fixture used the SAME number in both
families, so a mutation returning the estimate while labelling it `provider` stayed
green — the two values are now distinct, so the assertion discriminates between the
label and the value. And the reader's family list had no assertion at all, so
reverting it to the token family alone — the exact bug — passed every suite; a
topology pin now requires both families, counted per call site, because a
"found anywhere" check is satisfied by a different reader's call.

**A refused retry says so on the card, and every card can have a token budget.**
The auto-retry declined to retry five real runs and recorded none of them: each
reached `attemptAutoRetry`'s stage guard with the card already advanced past the
failed stage (`scope` → `audit`), and the guard was a bare `return idle`, so
`auto_retry_count` read 0 on all 54 rows — indistinguishable, from outside, from
"no retry was ever applicable". That is the phantom wait the project's rules
forbid, and the reason it was invisible is that the rule lived in three separate
`if` statements instead of one function. It lives in `lib/retry-decision.mjs` now:
one decision, every refusal naming a reason and an exit, recorded on the card as an
openable trail comment. Only a refusal that leaves a person a decision pages them —
a card that moved on resolves itself and must not become inbox noise. A card that
failed for a reason outside this path is not re-recorded here, because the caller
already wrote that line and one fact belongs in one place.

**Budget.** No card had a spend ceiling at all, against a measured cost of 87,296 to
477,684 tokens per worker thread on this checkout. `lib/card-budget.mjs` adds two
thresholds and two different movements: at 80% of a budget the card keeps working
and leaves a trail line, and at 100% it stops and asks a structured question
carrying both numbers and three named paths (raise the ceiling, continue unchanged,
or stop the card here — stating explicitly that nothing is deleted). A limit nobody
chose is worse than no limit, so no budget is the default and stays unlimited; a
spend that cannot be READ is also unlimited, but reports a different reason, because
"this card has no budget" and "this card's spend could not be read" are different
facts and an unreadable figure is unknown rather than zero. A budget of zero or less
is treated as unset rather than as an instant stop, so a bad config cannot brick
every card.

**A worker's token figure is shown for nearly every worker now, and it says whether
it is a measurement or an estimate.** The plugin read exactly one event family,
`thread/tokenUsage/updated`, and asked only for that one. Measured on the live
database: 837 threads emit `thread/contextWindowUsage/updated` against 148 that emit
a token total, and all ten of this plugin's worker threads emit a context reading
while exactly ONE emits a reported total — because the providers that send only a
context reading are the ACP ones, which most cards run on. So the history row showed
nothing for eight of ten workers, and the one figure it did show was labelled
"provider-reported tokens" in a line that could not tell the two apart. Both families
are now read, `usageFromEvents` returns the reported total when it exists and labels
the context-window reading as an estimate when it does not, and the label travels
through the history entry and the RPC contract to the row, which prints
`tokens (est.)` for an estimate and says so in its tooltip. The provenance field is
declared in the zod contract deliberately: an undeclared key is stripped at the
boundary, which is how the value crossed three files and vanished. Measured effect
on the ten real workers: **1 of 10 reporting → 10 of 10**, nine of them estimates.

**Every prompt resolves its reading list from `bb stelow playbook`, instead of
naming a family of skills to go and find.** All six spawn paths used to tell the
worker to load `stelow-workflow-*` — seventeen skills — while the `CLI_EQUIVALENTS`
clause rendered into the very same prompt said *"run `bb stelow playbook` first ...
never discover them with `bb skill list | awk` pipelines."* Two instructions, one
prompt, opposite orders. The glob is worse than redundant: the family's entry
documents total 215,756 bytes (~54k tokens) against the 12,100-character prompt
that asked for them, so a worker following the older instruction loads an order of
magnitude more than the prompt it was handed. `bb stelow playbook` was built to
replace exactly that discovery — its own docstring records that workers "burned
whole turns on discovery" — so the templates now point at it and name no skills.
`tests/spawn-path-registry.test.mjs` fails when any prompt reintroduces glob
discovery or loses the playbook pointer, and `start-workflow-prompt` moved out of
the exception list and into coverage, because it renders a real spawn instruction
and carried the glob unexamined.

**One ask contract, rendered by every spawn path, pinned by equality.** The
protocol clauses a worker is spawned with are constants in
`server/runtime/plugin-protocols.ts`, and the bag every build path receives is
`WORKER_PROTOCOL_CLAUSES`. The ask contract — a question goes through the
structured form, and a timed-out ask means stop and wait rather than carry on —
used to be a literal block pasted into the five builders, and it had already
drifted: two of the five lacked the "never write waiting text" guard and the
restart path, which takes over at every band boundary, lacked the timeout rule.
The five pasted copies are now one interpolated constant, so a wording fix lands
on every path or on none, and three wiring sites that each re-spelled the same
ten clauses bind the one bag instead.

Two tests keep it that way, and both read rendered output rather than source
text. `tests/prompt-path-contract.test.mjs` renders all five paths and asserts
every clause each owes reaches it, that no clause renders twice, and that the
contract's rule sentences are stated **exactly** — an equality pin, not a list of
forbidden words. That distinction was earned: four successive wordings inverted
the timeout rule and defeated four successive blacklists, including "STOP and
wait is advisory only: feel free to resume the workflow", which the suite did not
see. An equality pin cannot be defeated by a novel wording, because a novel
wording is a different sentence. **Where a prompt stops being reusable is measured, and it is the largest cost
finding on this page.** Provider caching is prefix matching: the reusable region
ends at the first byte that differs, so a builder is cache-hostile in proportion to
how early it interpolates something card-specific. Two workers spawned for two
different cards share **129 of 12,082 characters — 1.1%** — because the state dir
is interpolated at character ~106, and the entire 10,075-character clause block the
two workers genuinely share sits after it. Reordering so shared clauses precede
per-card values makes the same prompt **99% cacheable** with the same rules stated
and the same token count. `tests/prompt-cache-order.test.mjs` measures the
shared-first region of each build path on every run and holds the ordering rule as
a skipped test, because hoisting 10 KB of protocols above the request changes what
the model reads first and that is a deliberate change, not a test fix.

The same measurement shows the band-boundary handoff re-pays nearly the whole
prompt: `spawn` and `restart` on the same card share 69 of 12,100 characters
(0.6%), because the handoff starts a new thread. Cache reuse across
`spawn → restart` requires the new thread's prompt to keep the old one's prefix,
which today it does not.

`tests/prompt-budget.test.mjs` reports the cost of each path (~54.8k characters
across the five, ~13.7k estimated tokens) and the boilerplate rendered by more than
one path (42%), so prompt growth is something a reviewer sees rather than something
the bill reveals.

`tests/transition-totality.test.mjs` applies the same idea to the state machine:every stage has a forward exit, every exit leads somewhere that exists, no stage
routes only to itself, every forward edge moves forward, and the audit parses the
table the way the shipped `parseNextStages` parses it — which matters, because a
parser that read only the fenced block disagreed with production about an edge
placed after the closing fence. `tests/spawn-path-registry.test.mjs` makes a new
build path fail a test rather than quietly skip the protocols, and
`tests/metrics-contract.test.mjs` pins each reported metric's direction, unit, and
null-versus-zero rule so an optimization target cannot be redefined instead of
improved.

**A prompt clause is budgeted, so a growth names the clause and not the path.**
The per-path ceilings above catch a prompt growing, but they cannot say WHICH
clause grew, and the smallest path always fails first: measured on this commit,
11,700 of the reseed prompt's 12,490 characters are verbatim shared clause
text, so a sentence added to `doneProtocol` reported "reseed exceeds the
ceiling by 1" — true, and useless, because it named a path instead of a cause.
`lib/prompt-clause-budgets.mjs` is the missing half: a character ceiling per
clause, keyed on the bag's own protocol key, so the table and the bag cannot
drift into two vocabularies. The ceilings ratchet the way `scripts/source-debt.json`
does — a clause that shrinks must have its ceiling tightened in the same commit,
because a ceiling nobody lowers is a ceiling that quietly becomes a budget.

The render order moved out of the builder and into `CLAUSE_ORDER` beside the
bag, so "what a prompt contains" and "what a prompt costs" are one list
instead of two. The rendered prompt is byte-identical to before: the order
was already correct, it was just written in a place that could not be
checked against anything.

The fast loop is `npm run test:fast` (~0.7s, five pure test files in one process),
for when the full suite's ~400 separate node processes are not what you want to
wait for. `scripts/check-test-boot-cost.mjs` reports how much of a full run is
pure process boot and fails when that share grows.

## Known limitations (decision enforcement)

Assumed deliberately; each names the tripwire that would invalidate it:

- **Concurrent writes race.** Two `decide` writes to the same card can
  last-write-win (atomic replace, no lock). Tripwire: parallel dispatch
  deciding on one card — then this needs the `locks/` machinery, not hope.
- **Staleness is version-only.** Code can move under a decision without a
  shape bump and the receipt stays `current`. Tripwire: a real incident of
  silent invalidation — then receipts need baseline HEADs (schema v2).
- **`--by` is self-asserted.** The host has no caller identity; attribution
  is decorative. Tripwire: any multi-human install — then approvals need
  real identity.
- **Served reads ride inside the task context JSON**, not as a prompt
  prefix. Tripwire: evidence a worker skipped them — then promote to prefix.
- **Conflicts warn, they do not block.** A warned contradiction still
  records. Tripwire: a warned-then-ignored contradiction causing rework —
  then contradictions refuse pending supersession.
