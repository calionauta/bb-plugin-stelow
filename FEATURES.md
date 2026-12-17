# Stelow plugin — feature inventory

One line per feature, grouped by the job the user hires it for, not by file. A
line states what the person sees, or the refusal or limit it names — not the
symbol that implements it: a citation rots on the next refactor and nothing
fails, so the evidence lives in the test or the doc that owns the behaviour. The
two exceptions are the entries whose wording a test pins (the preset environment
and worker sections), which keep the sentences that state their limits.

Update rule: `AGENTS.md` (Feature inventory).

## 1. Capture

*When I have an idea, problem, or issue, I want it tracked as a card.*

- **New card composer.** Prompt + file/image attachments, intent, run knobs, review gates and an analysis-band preset, with compact rows that expand in place.
- **GitHub issues.** One Build entry point with Import now and Auto-import tabs sharing one matcher, one intent heuristic and one creation path with a `github_imports` dedupe claimed before work starts, so manual and automatic never draft the same `repo#number` twice, even racing.
- **Automation rules.** Per-project label watchers (all labels required, exact case), optional author allowlist (explicit logins only — the plugin cannot see GitHub roles), optional worker-instructions template and start policy.
- **GitHub completion write-back.** A completed imported card offers one explicit Manage action posting a factual summary as an issue comment, optionally closing the issue behind the same confirm.
- **GitHub issue creation at card birth.** One opt-in checkbox: the card is created first, then `gh` creates the issue with a hidden marker and the link lands in `github_imports`.
- **Done-note draft for GitHub.** "Draft GitHub comment…" drafts from the card's scopes on dialog open, fully editable, with artifacts as a detachable checklist; Post uses the human-gated comment RPC.
- **Linked discussion mirror.** Issue comments render as a separate badged stream that never routes to the worker — external text is context, never instructions — led by `mirrored from owner/repo#N`.
- **A finished card says whether it still owes the repository.** Completed project cards read Not committed, Local commit only, or PR not merged / Pushed, not merged — from the `publication_events` ledger, never a live git call.
- **A stopped card says it stopped.** An error border outranks attention rather than falling through it; the card, list row and detail carry a **Stopped with an error** chip.
- **Publication actions follow the card, not just the git state.** The panel reads the card's `kind` and `intent`: an investigation, research or explore card keeps only Commit, with one sentence saying why, and hiding rather than disabling is deliberate.
- **Manual Git changes from Done.** A completed card inspects its worker checkout and makes a host-local commit.
- **Push now, tracked in the panel.** The confirmed action runs `git push` in the card's environment and streams it into Push shells: Pushed, failed (exit), Running, Waiting (legacy), Ended.
- **Git changes layout.** Saved → Publish → On GitHub, one status line each, buttons in their own rows.
- **On GitHub links.** The remote is parsed from git's own `To <url>` push line. View branch always; Open pull request when the base differs.
- **Sync & push.** A rejected push offers `pull --rebase` then `push` in the card's checkout (linear history, no merge commits).
- **Local commit outcome and review.** After a local commit, Done cards show a success state, current HEAD, copyable SHA and a read-only BB commit diff with collapsible files, plus what remains (push in a watched terminal, PR via the provider).
- **Interface Contrast contracts.** Receipts separate agent evidence from human authority, preserve Shape and Scope Map versions and carry disposition routes.
- **Decision enforcement (receipts as permission).** Native start carries `decisionReads` (capped at 5, omitted ids named, empty when nothing covers).
- **`bb stelow decide` (host-minted decision receipts).** The worker proposes, the host records: `--selected`, `--rejected`, `--scopes`, `--reason`, `--supersedes`, `--challenge`.
- **Scope Mapping in Explore.** Explore runs the method as one focused technique: `explore-scope-map.md` first, optional validated `scope-map.json` evidence.
- **Interface Contrast in Explore.** A bounded comparison against a preserved first reaction, ending in a recorded pick.
- **One deliverable filename per technique.** The prompt asks the same resolver the checks ask, so a technique cannot switch its own verification off by naming its own file.
- **The first reaction comes before the interface synthesis.** The gate pick is a decision after the comparison, never a substitute for the reaction the comparison answers.
- **An option's letter never routes it to a different option's section.** The letter fallback fires only on a bare option marker, never on a heading that describes an option.
- **When a stage registers several documents, the one that names the options wins.** Candidates are scored by how many of the ask's options they contain, with manifest order as the deterministic tie-break.
- **Exploratory cards.** "Don't work in a project" gets an isolated persistent workspace under `~/.bb/stelow/exploratory/<cardId>`, backed by the "Stelow exploratory work" project. It lives on the machine running BB, so the environment row's host is honoured (BB's own machine by default) and a different machine is refused by name.
- **Turn into project.** Creates a real BB project from the card's workspace; files stay in place and the worker continues from its stage.
- **Workspace recovery.** One evidenced next step: promote (real source is here), review a worker-reported checkout, choose between reported checkouts, or state that only documents remain.
- **Recovered-diff integrity.** A recovered checkout is re-validated against the Git root the person attached before the diff renders; a root that moved refuses the view.
- **Recovery audits are real Build cards.** One idempotent Build card in the registered project; the original exploratory card stays an immutable mismatch record and both cross-link.

## 2. Orient myself

*When I open Stelow, I want to see everything and find my card.*

- **One panel, five tracks.** One sidebar row with Inbox / Build / Research / Explore / About tabs (subPath-routed, last tab remembered); names, icons and routes come from one table, and a card link resolves its track live.
- **Board.** Columns are the phases of the synced catalog plus Done/Archived, labelled by `PHASE_LABELS`; the Bucket is not a column.
- **A drop that changes nothing changes nothing.** A move to the position a card already holds is a silent no-op, and a move into a phase the card is already inside refuses, naming the stage it is at and the stage re-entry would impose.
- **One state language.** Tiles and the open header share ordered pills: board location, lifecycle state, worker state, workflow type.
- **Bucket.** Cards with no worker: a per-track header button opens an 80vw × 80dvh gallery modal (internal scroll, one-to-four column ladder, top-aligned).
- **The bucket is ordered by what the reader came to find.** Last changed (default), oldest, newest, and worth doing first, in one `<select>` with a native control underneath; the choice persists per reader in `localStorage`.
- **The bucket tells you which parked cards are duplicates or already done.** One **Check bucket** button compares the parked cards with each other and with master and prints a verdict per tile with its evidence.
- **The header explains the board at any width.** One shared component for Build, Explore and Research: the explanation never shares a row with a button at any width.
- **List view.** The same cards grouped by column, toggled by a quiet icon beside the filters.
- **The control strip sits on the board, and the board can expand.** The strip is the last row before the columns. `Expand` takes the zone onto the viewport (`fixed inset-0`, below dialogs and drawers) and renames itself `Restore`; `Esc` restores too, except while select mode is armed or a dialog or the filters popover owns the…
- **Card keyboard.** Enter/Space opens a focused card's detail, W opens its worker thread; the handler is bound to the card surface, so typing in nested controls never navigates.
- **Filters.** Project, stage, intent, status, activity and needs-attention with reset; the chip badges the active count.
- **Review queue.** A board-chrome trigger (count and oldest wait) opens a fixed rail, so no column narrows.
- **First-visit setup, not tours.** Each track opens a one-time setup dialog about agent presets; Build adds run knobs and review gates as board defaults.
- **Sidebar badge.** Unresolved actions and unread completions, always agreeing with the Inbox's Needs attention list.
- **About tab.** Two sections — Stelow (upstream) and this plugin — each with its paragraph, repo link and version.
- **BB Workflows status.** About and first-visit setup report the built-in plugin as installed, disabled, starting or ready, naming durable native execution, resume, cancellation, structured outputs and safe fan-out.
- **Open on an execution run lands where you can see it.** Each run's Open deep-links into the card and now brings the run to the middle of the viewport with a ring on the opened row.
- **A run's row can answer why it failed.** A row carries a disclosure with the host's run id, failure reason, start and end times, retry lineage and adapter; a run a deep link just opened starts expanded and stays closable.
- **A stopped run says so in the card's words, and offers its retry there.** A stopped run reads as one sentence in place of its status label, on the row and outside the disclosure, from a family in `lib/run-failure.mjs` — a verifier with no report, a cancelled run and a failed build have different remedies.
- **Empty agent dispatches get one retry, then a named cause.** An empty resolution is re-dispatched once; a rejection is recorded per task and folded into the thrown error, so the worker reads the cause.
- **Every fact on the card has exactly one home.** The hero's title is the authoritative state line, the question section owns its decision count, and the progress hint is the scope tally with its action button.
- **A scope row is the one place its work is read.** A scope row nests, closed until opened: the runs started while it was open (`ExecutionRunsSection` on that subset, so retry, cancel and deep links work), the files written then, and — for a rework scope — the finding it amends with its disposition.
- **The stage reference is a dialog, not seventeen rows of page.** It opens from one compact control in the stage section's header and renders in the shared `Dialog`; `stageSummary` stays its only source, so chip and dialog cannot drift.
- **Finished runs are history, so they collapse.** The run list is a disclosure: open while work is in flight, closed once nothing runs, open again when a deep link names a run.
- **A named vocabulary, and a design system that is a list of tests.** Three disclosure families (SECTION, ROW, LINK) and five named type steps replace seven summary paddings and two different constants called `DISCLOSURE_SUMMARY_CLASS`. `TEXT_SECTION` sits at 11px, below `TEXT_META` at 12px, because uppercase letter-spaced…
- **One surface, and one rule for opening.** `SECTION_SURFACE` is a token, not a convention: sections differ by TONE, never by a different border.
- **History does not get the first screen.** `startsOpen({ live, blocking })` in `components/disclosure.tsx` names the only two exemptions; everything else is history the reader asks for — the files the request named, the workflow map, past gaps, a "nothing to report" quality panel.
- **Review tools lead a finished card.** The diff and publication panel lead a completed card; an in-flight card keeps them below, where there is nothing yet to review.
- **A failure reaches the card as the reason the host gave.** The signature carries the reason, the code stores it once, and the log reads back the row it wrote — no more "failed with native status queued".
- **The card holding your file is a link, not a sentence.** The lock record is the truth; the sentence is derived from it and the holder's id rides alongside, so the inbox row links the blocker.
- **The card log is named for what it is.** "Notes for the agent" appends a note the worker reads on its next poll — there is no live channel, and the thread (the real conversation) moved into the section header.
- **Catch up.** A deterministic delta over rows the card already wrote, anchored on its newest read or its creation, and the surface says which.
- **Build stamp.** Both versions on the About tab, so reloads are checkable.

## 3. Decide and unblock

*When the agent needs me, I want to answer or approve fast.*

- **Inbox.** Needs attention (question/error/paused, read or not), recent completions, an all-clear empty state, resolved history, and per-item **Mark as read** / **Set aside** with **Bring back**.
- **The list holds still while you read it.** The order freezes while the reader is looking: a row that gains severity keeps its place, a new row joins at the end, and an **N updates · Show** control puts everything where it belongs.
- **Severity tiers.** Stalls past 72h, repeated errors and week-old actions escalate first, with reason chips and an escalating mark.
- **Early question sync.** The ask kicks one sync ~1.5s after it starts — idempotent, fire-and-forget, skipped on empty observations so it never resolves open rows as superseded — and the tick stays the backstop.
- **Severity bump.** With the router in Decision API mode, the sweep judges up to 3 unjudged routine items per tick with one yes/no; confident blockers are promoted with a `model-judged` chip.
- **Concurrency, before it collides.** Two scopes fan out only when their transitive file sets are pairwise disjoint, and a scope with no declared `target_files` **refuses the batch** (`PARTITION_UNDECLARED`, naming the scopes) — an unknown footprint is not a smaller one.
- **Other agents in the same checkout.** A thread outside Stelow never acquires a claim, and the built-in fallback preset points at the shared project checkout — so the same **Shared files** section carries a cross-thread half. **Check for other agents** is a control (~0.6s thread list plus one `git…
- **Question recovery.** A worker waits only for a real card form: a live structured ask or the durable interrupted-request recovery form.
- **File-claim coordination.** Cards sharing one checkout claim files through a workspace-level registry: a card that hits another live card's file parks that scope (no retry loop) and gets a paused Inbox event naming the holder and the automatic unlock; the host resumes exactly the waiting…
- **A lock is visible on the card, not only in the Inbox.** The open card names the files a scope holds and the file another live card holds from it.
- **Split choices are unambiguous.** Candidate deliveries are checkbox cards; **Keep as one card** is separated and mutually exclusive.
- **Question presentation is semantic and language-consistent.** Every question carries a `standard` or `split` kind from the host interaction through durable recovery, with a safe legacy fallback.
- **Unread is a view, not a work state.** Every tab has an `All updates` / `Unread only` filter that narrows the view without changing the badge or hiding a read-but-unresolved action.
- **The answer and its wake are two facts.** Both doors commit answers first and wake second, and the host answers three ways: `sent` (no line, the card's activity is the receipt), `queued` (card on `held` with the host's hold sentence), `refused` (card idle, host reason plus the exit "Resume the card;…
- **A comment written while answering rides the answer.** A comment written while the card waits is saved and left uncarried; the answer's resume prompt carries it under **Feedback written while answering**, and only a landed dispatch marks it carried.
- **A refused resume still settles what was answered.** When a native run's boundary moved on, the door settles the questions, the row and the card, and carries the refusal as the delivery verdict quoting the run's words with the exit.
- **Structured questions.** Blocking single/multi-choice asks answered in one sitting: a stepper (N of M), radio or high-contrast checkbox, a free-text Other, and an explicit Skip.
- **Answering is also programmatic.** It applies the card form's exact rules — atomic per door, contract consumed, outcome in the trail, worker resumed — and addresses a recovery question as `expired:<id>`; live and recovery questions are answered in separate calls.
- **Opt-out confirms preselect.** `--selected` after an `--option` starts it checked (multi-select only; single-select refuses it, and stray flags read as unchecked).
- **Asking whether something is pending needs no question.** `bb stelow status` appends `open-questions=<n>` per card. A card whose live read fails omits the column rather than printing `0`, and a Done card omits it even when `expired_questions` holds a row.
- **A preview is closed by default.** , and closed means the control alone — one labelled **Show preview** button (shared chevron, `aria-expanded`).
- **A question the card already answered is never asked again.** An entry declares the config key that answers it (`answered_by_config`: `quality`, `exploration_count`, `review_mode`), and `requiredForStage({ config })` returns `kind: "skip"` with the reason instead of a question.
- **A card question is this plugin's own.** The Inbox selects this plugin's id and the `stelow-question` renderer, so a native question is never rendered or answered with Stelow's shapes.
- **An option opens at its own section.** The viewer scrolls to that option's own heading, matched on three routes (heading carries the label, label carries the heading, or both name the same letter); no section means nothing is shown, never another option's words under this option's name.
- **Conditional options declare themselves.** A pick needing elaboration marks the option, and submit waits until the note box is filled — one shared rule for the footer gate and the per-note hint.
- **One brief, open in the viewer.** When every option carries the same document, the question shows one button above the rows and the rows hide theirs; genuinely different documents keep per-row buttons.
- **Human titles on question copy.** Templates lead with outcomes and titles while scope IDs stay in artifacts and receipts; the card maps stragglers at render (first title wins, unknown IDs pass through).
- **Decider language on questions.** Short plain words — no stage slugs, file handles, recon counts or brand names; documents are named only to open or approve, and evidence travels in preview/artifact.
- **Pick composes with note.** The pick toggles without touching the text and both travel in the submitted answers; split proposals keep their exclusivity.
- **One choice means one.** Choosing a second single-select option replaces the first (re-picking the current one clears it), and the server refuses a batch with two declared picks — a stale bundle or retried request cannot slip past the UI.
- **A radio stays a menu, not a questionnaire.** Every ask is checked: a radio over six options is refused with the multi-select redirect named, and a single-select may recommend only one of its own options.
- **A disabled submit says why.** The footer names how many questions are still open and the door the reader has: answering, and skipping only where the skip control is rendered (the recovery form shows none, so it never promises one).
- **Gate receipts, one writer.** A gate is approved by its receipt under `.stelow/approvals/<dirHash>/`; the host reads the directory and never writes to it.
- **Workflow classification.** The type is corrected freely while a card is in triage. After triage, **Card actions → Reclassify workflow…** starts a fresh worker from triage on the new route; it never changes only the label beneath an existing plan.
- **A question can name the cell it came from.** The scope stage writes `contrast-matrix.md` in one `stelow-contrast` fence; the host parses it back — a filled matrix asks nothing, a blank cell asks one question, a shared affordance asks whether it is one feature or two.

## 4. Follow one card

*When I open a card, I want the full picture without reading the thread.*

- **Board cards.** The requested outcome is a full-width wrapping heading; Build cards name their stage and workflow type below it, never the column or a duplicated lifecycle label.
- **Hero.** One sentence and one primary action per state, secondary actions as real buttons.
- **Stage section.** One section: the timeline of where the card is plus the runs that belong to no scope, replacing three siblings.
- **Workflow progress.** sits beside the stage section and never pretends to be it. Its scope rows are the one place a scope's work is read.
- **Progress detail.** Scope/task bars with counts, never percentages; "which scope is running" is named once as "Doing now".
- **Scope sync refuses rather than running untracked.** Entering execution with zero synced scopes while the spec carries scope blocks refuses loudly (`diagnoseScopeSync` in `lib/spec-scope-reader.mjs`): human headings are refused with the rewrite plus `bb stelow…
- **Scope evidence and status.** Workers mark scopes through `bb stelow scope <start|done>` (single writer; terminality, containment and dependency order validated before commit).
- **Files named in your request.** Only paths the request spells out that exist in the workspace — never a basename guess — six at most, and nothing when the request names none.
- **Artifact viewer.** Read-only Markdown/source render, quote-a-passage excerpts, batch comment, inline gate answers.
- **Artifact inventory.** Every artifact grouped by producing stage in canonical order; timeline badges deep-link into the group with a highlight ring.
- **A reviewed mark is bound to the version you read.** A mark stores the artifact's `generatedAt`, so a changed file reads **Reviewed before the file changed**, leaves the count and asks to be reviewed again; a stale row offers **Clear**.
- **Diff review.** The working tree vs HEAD, per file, inside the card — at the diff-gate and audit stages on active cards, and on completed cards whose tree went dirty again.
- **Diff test and quality signals.** The Diff panel names the affected tests to run first, pending test obligations and the quality verdict, each one fail-soft line hidden when its tool is absent — a tree with no signal never reads as an error.
- **Preview.** Detects the stack, starts the dev server on loopback in the worker's own checkout (the project source when the worktree is gone), and renders it in a sandboxed frame with Open in a new tab.
- **Optional tools.** Live presence probe for ast-grep, cymbal, ripwire, sem and xerj, with purpose and install command; everything degrades silently without them.
- **Worker section**. Preset pill, provider/model and an inline note that a change applies to the next worker (Resume keeps the current one); completed cards show the recorded preset and a real Change preset control whose Custom catalog is live. Providers with no listed models are not offered, and Apply is enabled by the effective value the dialog shows. Recovery and danger actions are real outline buttons (restart fresh, archive, delete archived cards behind confirms, destructive tone). Worker history collapses inside the section, and GitHub import/completion lives there too. Every card names its checkout in one stored word (`environment_label`: isolated worktree, shared checkout, BB-managed, exploratory) plus the live branch. Project and branch are forwarded unchanged; the environment picker is *seeded* from the preset's worktree setting and the person can always change it — Stelow never overrides a picked environment.
- **Conversation.** Card/agent comment thread plus a composer that routes to the worker.
- **Thread embeds.** Card drawer inside threads, an "Open Stelow" header action, `stelow-artifact` and `stelow-quality` chips, and the blocking question form.

## 5. Recover

*When the worker stalls or fails, I want one obvious fix.*

- **Activity log.** The plugin records its own decisions and failures, not only agent turns: RPCs and CLI verbs with duration and a closed refusal `reason`, card field changes, stage entries, spawns, run retries, questions asked/answered/persisted/expired, inbox rows, and a 45s…
- **Retry.** Nudges the same worker in place; nothing resets. Refused on archived cards, and on completed or blocked ones, where reopening happens through a comment or a fresh restart.
- **Done is terminal for attention.** Background sync never writes a completed card, and a stale error underneath Done never flags needs-attention or Retry.
- **Review is not attention.** Finishing work is its own quieter emerald signal: `needsAttention` still means exactly one thing, and the Inbox badge counts exactly the actions its primary filter lists.
- **Auto-continue.** While a finished turn left fresh output or stage progress, no question is pending and the per-stage budget (10 consecutive resumes without an advance) remains, the host resumes the worker with the same nudge a manual Retry sends. *Fresh* is measured against…
- **A held card is not a paused card.** When the host declines to dispatch and releases on its own — limit full, offline, a permission interaction open — the card is **held**, its own activity value: it says so in the host's own words, shows no amber chip, offers **no Retry**, and raises **no inbox…
- **A card running a workflow is running, not stopped.** A native run outlives the turn that started it, so the sync consults `keepsCardRunning` **above** the auto-continue decision.
- **A failed run holds the stage, and Retry run is the door.** The preflight refuses to leave a stage whose **newest** run failed, and names the door: retry it.
- **A run the host stops answering about eventually fails.** An unanswerable host opens a decaying ten-minute window, an answered poll closes it, and a window that never closes fails the run so the card can show it and Retry can act.
- **One card, one coordinator thread, one pending band swap.** The replacement spawns before the old worker stops, so the window must not overlap a second respawn: a concurrent caller is **refused, not queued**, because queueing reproduces the same orphan one tick later.
- **Automatic spawn retry.** A worker that dies before output from a transient start-phase cause is respawned up to 3 attempts with jittered backoff.
- **Restart worker.** A fresh thread on the current preset from the current stage, applying preset changes; the predecessor is archived with an inline mention.
- **Pause and Resume.** Pause stops a card WITHOUT ending it — worker stopped, stage and checkout kept — offered on Build cards only, because the lightweight tracks have no stage to return to; Reclassify stands down on a paused card.
- **Restart fresh.** New worker from triage; scopes and comments kept. The preset resolves like any fresh start, and the card's run knobs and gate set carry over — a reseed restarts the workflow, not the human's review choices.
- **Worker ledger + lineage.** Every worker thread recorded and mirrored into the workflow's `stelow.json`, so history survives plugin DB loss.
- **Provider token usage.** Each worker-history row shows BB's latest provider-reported total when available; missing provider data stays hidden rather than a misleading zero or an estimate.
- **Child threads.** Workers that fan work out to fresh BB child threads (fresh context, no sibling communication, one owned output file each) show each child under its worker row with title, status, provider, per-child tokens and an Open link; the parent still owns synthesis.
- **Preset-staleness detection.** A card whose worker predates a preset change offers Restart instead of Resume.
- **Archive card.** Stops and archives the worker behind a confirm; history preserved. Drag-to-archived stops it identically, so parking never orphans a running worker.
- **Multi-select is a mode, not a checkbox on every tile.** No selection control until the reader enters the mode from one quiet header control (`ListTodo`, 44px, `aria-pressed`); inside it the whole tile toggles instead of opening.
- **Delete all archived, scoped to the filter.** A ghost button beside the Archived count, hidden when empty, behind a confirm.
- **Discard work.** Archive parks with the work intact; discard destroys unpushed work, then archives.
- **Delete archived card.** Hard delete only on archived cards, behind an English confirm; removes the row plus comments, presets, questions, inbox events and ledger rows, and stops and archives the thread.
- **Restore archived card.** The only door out of Archived, and only a person opens it: a confirmed Manage entry, never prominent, never a drag.
- **Opening a completed card is what satisfies its review.** The completion's review request is cleared by a read or by accepting the result; the inbox row and board chip are two surfaces of one row's read state, so "reviewed" never reads downstream as "closed".
- **Failure cause.** A worker that dies before output (e.g. a provider 400 on the first call) has its latest `provider/error` detail resolved once and stored as `last_error`, so the Failed pill, hero and inbox event name the cause instead of going blank.
- **Self-healing.** Suspicious idle and stalls surface as paused with exactly one inbox event per idle period; a pause open past 3 days gets its event reworded with the age on the same row — cards never move columns for going quiet.
- **When the host stops answering, the card says so instead of going quiet.** A card that misses **6 consecutive reads** carries a **Host not answering** chip on tile and row, and the hero states the measured sentence — how long, that the card is read as stale, and that nothing here needs you — without guessing a cause.

## 6. Configure the workforce

*When I want a different brain, cost, or permission, I want presets.*
- **Preset manager**. Provider, model, reasoning and permission mode come from BB's own pickers, shared with the card override dialog; environment kind stays a preset field. One editor serves one purpose at a time: absent until New preset or Edit opens it, a successful save collapses it, and only the dialog's Close closes the manager. The preset also carries its worktree setting: **Isolated worktree** seeds the card composer's environment picker, and leaving it off means BB resolves its own default. It is deliberately not a "Project checkout vs Worktree" pair — the two words mean opposite things in Stelow and in BB, and a shared-checkout preset still records the card as `managed`, so a labelled pair would promise a checkout the card does not get. The field is disabled on built-in presets; duplicate via New preset, flip the option there, then Set default. The built-in environment lock is enforced at the save boundary, not just in the dialog, so RPC and CLI writers meet the same refusal. Deleting a preset asks for confirmation naming what it takes: band and role pins cascade, while deleting the board default or a preset assigned to cards is refused until another default is set or the cards are unassigned. A preset row shows a `worktree` pill, and New preset inherits the current default's setting. An environment value the schema never produced is named in the field's own sentence and refused on save. Built-ins protected.

 Two known limits, stated rather than hidden: on a personal/exploratory project the card uses the exploratory workspace instead of the seeded worktree, and that substitution is **silent** (no notice is written); and BB's own re-seed rule re-applies every seed when a preset changes while the dialog is open. Stelow freezes the environment picker for the duration of a visit — it captures the seed when the dialog opens and re-reads it on reopen — but the picker freezing is the *only* thing frozen: provider, model, reasoning level and permission mode are still read live from the active preset, so changing those mid-dialog re-seeds them, including over a choice already made.

 A preset's reasoning level is one of the eight the host offers, stored with the provider and model it belongs to, never on its own; saving any other level is refused, naming the accepted levels. **The eight are the host's global enum, and a valid level is not a supported one**: every provider declares a subset, so the save boundary checks the level against the chosen provider's roster and refuses one it never declared, naming the ladder that does apply. An unreadable roster, an absent provider or a provider with no ladder read as *not verified* and do not block a save — a card at the provider default is recoverable, a preset you cannot save is not. The level reaches the spawn marked as an explicit choice, covering the first spawn and every restart. **A wrong-shaped `presets` table stops the plugin** rather than being repaired: an older shape throws `PresetSchemaError` at boot naming the missing `reasoning_level` CHECK or the column order, plus the non-destructive unblock, keeping rows to re-import. A preset's permission mode and provider are no longer rewritten on every start. An install that ran v0.61.0 gets one narrow boot repair: when the migration ledger holds exactly the mis-recorded hash `3dc92d76…`, it is corrected and logged; any other value at that position is left alone and boot still refuses, because a genuine mismatch is a real signal. `STELOW_HEAL_LEDGER=0` disables it.

- **Per-phase presets.** Analysis/planning/execution/review bands auto-swap workers at boundaries; unset bands inherit the card preset.
- **A New-worktree preset really gets a worktree.** Choosing that environment kind asks the host for a managed worktree: `host` + `managed-worktree`, provisioned by bb under `sw-<cardId>` on its own branch, from the preset's base branch or the host default.
- **Per-card override.** A pinned preset for one card, taking effect on (re)start with a stale-worker warning until then.
- **Reliable-tier override.** One optional board-level preset for reliable-tier spawns (starts, restarts, band swaps, research fan-out, automation drafts): card pins still win, a set override replaces the band preset, empty means the band preset.
- **Board defaults.** Run knobs and review gates remembered across cards. Legacy ladder rungs migrate to gate sets explicitly — a saved default never degrades to Auto — and legacy appetite maps once to knobs.
- **Decision API.** One decision endpoint for every router, configured once: four providers, two wire schemas — `jev` (key required, most capable), `simplejev`, `openjev` and `classifier` (keyless).
- **Decision routers.** Per-judgment modes — Built-in rules (default), Decision API with a confidence floor, or Preset (refused to built-in rules; no hidden judge thread) — plus the shared typed client (`lib/decision-api.mjs`, fail-soft objects, never throws).
- **One disclosure affordance.** Every collapsible shares one bordered disclosure with a chevron, keeping the native accessible state. `SettingsSection` groups revealed controls with their heading.

## 7. Command and embed

*When I am an agent, CLI, or another surface, I want the same power.*

- **`bb stelow` CLI.** status, playbook, ask, answer, done, verify, review, draft, preset, fan-out, decide, seed, log, plus the helper verbs (advance, next, audit-trail, check, config, lock, scope, sync-scopes, schema, doctor). `help [command]` prints a command's contract from the same table that registers it, and an unknown command suggests the nearest name.
- **Board document read.** A workflow's documents come from a walk of its whole state dir, not the top level, so `plans/`, `context/` and `reviews/` are not hidden and the bookkeeping beside them is not published.
- **Worker self-check.** The predicates the sync gate enforces, runnable before finishing: per-round PASS/FAIL for research, artifact check for explore, JSON on request.
- **Live scope refresh.** Tracking edits are file writes the host cannot watch, so the sync doubles as the refresh signal: the executor runs it after appending tasks or flipping status, and the host publishes `card-state`/`board-changed`.
- **Commit trailer manifest.** Commits cannot carry attachments, so the durable audit link is a paste-ready `Stelow-Artifacts:` trailer (card id, artifact paths, gap counts).
- **Delegated draft bursts.** Tier G: disposable text-in/text-out on the generation preset, judged 100% by the card worker before use.
- **Delegation registry.** Every LLM/thread contact point registered once (site, tier, preset source, spawn path, writes, judge).
- **Automatic card titles + inline rename.** Creation keeps the prompt-derived heuristic, then a Generation burst proposes a ≤60-char title.
- **Parked prompt editing + worker-entry title reuse.** A parked card's description edits inline in the hero, gated to worker-less pre-start statuses with named refusals, re-checked before the write so a Start landing mid-edit wins.
- **Fresh-context spawn contract.** Six spawn sites pinned; no fork or history inheritance in any spawn block (`previousThreadId` travels only as a reference beside an explicit retrieval); disposable spawns build prompts through the leashed builders and stay hidden.
- **Runtime dir stays out of git.** Seeding a git checkout appends `.stelow/` to its `.gitignore` (best-effort, never blocks), because live per-card runs must never be swept in by `git add -A` — the committed record is the exported bundle.
- **A park at audit says which park it is.** The done nudge is budgeted at `MAX_DONE_NUDGES`, and the pause names a spent budget, an open question, or the plain sentence — never "resume continues" when there is nothing left to give.
- **`bb stelow review` (opt-in, `lib/review-verdict.mjs`).** Independent review on explicit invocation only — no band default, no silent fallback; without a designated reviewer preset it refuses with setup instructions and never borrows the worker preset, which would recreate self-review.
- **Gate pre-reviews.** Advancing into gate/int-gate/plan-gate with a reviewer designated fires one hidden review of the gate's artifact as a card comment.
- **`bb stelow criteria` (opt-in, `lib/skill-criteria.mjs`).** Scores an artifact against its skill's structured `criteria:` block; presence and counts stay with deterministic validators.
- **`bb stelow gap-triage` (advisory, `lib/gap-registry.mjs`).** A judge per escalated gap, reading the critique plus the working diff — never the gap wording alone — with a missing diff named in the report.
- **Generation preset designation.** One singleton for disposable bursts, refused at the save boundary when its provider declares only `full` — a disposable never spawns with full permission, so that designation would guarantee a dead burst.
- **Reviewer preset designation.** One singleton marked as artifact reviewer (different model family, low reasoning, restrictive permission; full coerced to accept-edits); deleting the preset clears the designation by cascade.
- **Review enforcement policy.** When required, research/explore `done` refuses without a passing review stamped with the current fingerprint.
- **Contradictory approvals are discarded in code.** A `pass` carrying its own `FAIL` findings degrades to `human-review` in the shared parser, so the record never covers the fingerprint gate.
- **Portable audit receipt.** After the checkout-bound `audit.md` gate passes, completion builds and checks the deterministic cross-host receipt; the plugin never owns a second trail format.
- **One tree, one receipt.** `audit-trail build --strict` runs only after the gate, `check --strict` re-validates, and the gate binds the trail's snapshot to the verified Git identity: a checkout that moved blocks completion with the fix named. `--strict` refuses to seal a receipt that…
- **Audit evidence, labelled.** A completed Build card carries two receipts one word apart: the host's `audit.md` (acceptance criteria, tests, checkout) and Stelow's portable trail (state, artifacts, worktree snapshot).
- **Machine receipts are counted apart, and say so.** Stelow's `audit-trail.md` and `recon-receipt.json` are real audit value and not deliverables: they never inflate the file count and render in their own **Machine receipts** disclosure, closed by default.
- **Flow metrics.** Lead and cycle per finished card with p50/p90 over a project, one batched pass, no per-card round trips; active cards carry no times.
- **Recent releases.** A **Releases** chip names the newest release and opens a slide-over with the last five of the selected project, or the newest across every project plus how many shipped and how many could not be read.
- **Review-wait aging.** Past 48 hours an unread completion escalates on the reconcile tick with an `unreviewed Nd` chip; the fleet-wide sweep reaches rows no live sync visits.
- **Acceptance receipt.** Done certifies verified finished work, not accepted-and-shipped work. A Done card can carry an optional acceptance receipt — a stamp plus one trail comment — so a card a human accepted stops reading like one nobody opened.
- **Stelow identity prefix.** Per-workflow state dirs, cardless workflow ids and both generators share one prefix.
- **State ownership is a verdict, not a failed read.** Resolution needs the `stelow.json` entry and the `state.md` owner to agree, and answers in three shapes: `resolved` (with the blob already read), `unowned` (a verdict — the card gets the reseed refusal), and `unreadable` (the host did not answer — not a…
- **Host-served playbook.** The card's state file, transitions and the ordered reading list for its stage as exact paths; workers read what they are given instead of discovering skills through shell pipelines.
- **Workflow verbs, one table.** Every verb the upstream skills name is classified once as `helper`, `host` or `internal`; `scripts/stelow <verb>` maps to `bb stelow <verb>` when help lists it, and a verb outside that list does not exist.
- **Host-side artifact registration.** A validated native run's staged artifacts are copied to their canonical homes and the receipt written by the host in one pass, instead of asking the model to `cp` them (27 worker commands, 16 of them the find/cp/printf dance).
- **Exceptional card split.** The default is one focused card; a split is proposed only for 2+ substantial, independently auditable deliverables with distinct outcomes and acceptance criteria — never for bullets, files, UI/API slices, steps or small fixes.
- **A question cannot compare work against a setting the config retired.** The ask gate refuses a retired word in question, options or descriptions, names the replacement and asks for one retry.
- **A selected plan or diff gate cannot approve itself.** With `tech`/`diff` selected, advancing from that stage needs a human answer recorded since stage entry; the refusal names the artifact ask and the answer that clears it.
- **A question's own refusal, at the field.** The needs-note refusal carries `aria-invalid` plus a `role="alert"` description naming what is wrong, focus stays in the field with the text intact, and the batch-level refusal names its own cause under the footer so the two never become two homes.
- **The Inbox row names the ask, and can open it alone.** The row's second line is the question itself, cut by `splitProseSummary` with the full text in `title`, instead of the generic waiting sentence; legacy and non-question rows read as before.
- **The Inbox row keeps its text a measure instead of feeding it to the buttons.** At phone width the row wraps: the click target keeps a 16 rem measure (`grow basis-[16rem]`, never `flex-1`) and the actions are one cluster that takes its own line rather than overflowing.
- **Stale-question notices.** Asking records what each questioned document contained and where the checkout stood; every read compares against that baseline, and a revised or removed document or a moved checkout raises an amber notice naming what changed and pointing at the existing exits.
- **Deferred start on every track.** Start immediately is checked by default; unchecked parks the card in the Inbox with no worker, no run, no badge.
- **Preset fence.** `preset add/remove/assign` refuse card workers; `preset list` stays open.
- **Mention providers.** `@` workflows/cards with context resolve, and `@` workspace files, in any composer including the board's.
- **Realtime.** `card-state`, `board-changed` and `inbox-changed` keep panels, badges and open cards live (debounced).
- **Background services.** Upstream stelow skills sync from `calionauta/stelow` (content-hash verified, retired names pruned, one fail-soft pass at boot), plus the scheduled reconcile and the build stamp.

## 8. Research track

*When I need to understand before deciding, I want a lightweight investigation whose opportunities feed a new thread.*

- **A published RPC contract says what the handler can do.** `listCards` answers "every project" when `projectId` is absent, but the contract declared it nullable-but-required, so the host's own plugin probe was refused at validation for a call the handler supports — and the refusal showed on the plugin's status line.…
- **A published RPC contract admits the call its handler answers.** All three card creators fall back to the workspace's own environment for an absent or unrecognised request, so every creator answers "the project default"; `environment: z.unknown()` read as "any value", which the host's derivation reports as REQUIRED, and the…
- **One stuck card is one open paused event, escalated in place.** A repeat idle refreshes the open row instead of minting a new one: the timestamp moves so the item sorts as current, and the summary gains the stall age once it passes the window, measured from the FIRST idle so a blinking card says `Stalled 7d` instead of…
- **Registration is not a licence on a research substep.** A declared substep present in the round directory is gated whether or not it was registered, through the same nested walk the board uses.
- **Research tab.** Inbox / Doing / Done / Archived columns over research cards only, the shared `FiltersBar`, collapsible columns and per-tab active counts — no stages, no gates.
- **Strategy picker.** Visual cards with instant search over label, summary and keywords. Research offers an ordered multi-pick of up to three, with the fourth option disabled and the cap as its stated reason; the plan strip repeats the order, the remaining slots and a per-entry…
- **Let Stelow choose.** A deterministic keyword shortlist picks 3-6 candidates, one decision call asks one yes/no per candidate (8 s budget), and the picks land in the same editable selection in rank order, truncated to the cap.
- **Research index.** The card renders the worker's `research-index.md` Summary as prose and its Outputs table with the Artifact column resolved to clickable artifact buttons (same reviewer as build).
- **Round files.** Every round persists its playbook output verbatim (one file per round, one per sub-step when a playbook fans out) under `rounds/` and registers each in the manifest; `research-index.md` stays the aggregator.
- **Output contracts.** Each strategy declares `single`, `variant` or `composite` (plus expected substep slugs); missing substeps surface explicitly on the round, never as silent done.
- **Opportunity hand-off.** Clicking a ranked opportunity opens a new-thread draft seeded with its title, rationale, card and research index, in the card's project (or the personal project for exploratory research). Nothing runs until the human sends it, and the used-opportunity checkbox is never flipped by the hand-off.
- **Artifact chips in the thread.** One directive per produced file, rendered as a clickable chip opening in bb's viewer.
- **Quality seals in the thread.** One seal per produced file; the chip revalidates live and renders verified / hypothesis / needs-work / unverified with failure details on hover and a 44px touch target.
- **Shared machinery.** Hero, questions, artifacts viewer, presets, retry/restart/reseed, worker history, inbox and realtime are the same shared components as the other track.
- **Artifact guarantee.** Round validity (non-empty, substantive, never a mirror of the index) is enforced in code: the plugin pre-creates every round file at spawn, and readiness requires a reviewable index AND every round valid AND every registered composite substep valid.
- **Completed research.** An idle worker whose index parses to ≥1 opportunity is complete, never a `paused` stall: the sync moves the card to Done, resolves paused signals, and emits one `completed` event per index fingerprint.

## 9. Explore track

*When I want a single product step without the board, I want one stage, one input, one artifact.*

- **Explore tab.** Inbox / Doing / Done / Archived columns over explore cards only, the shared `FiltersBar`, collapsible columns and per-tab counts — no triage, no pipeline, no gates.
- **Technique catalog.** One entry per single-runnable workflow stage, mapping to its bundled skill — the single source for the picker, the worker prompt and the card detail.
- **One artifact per card.** The plugin pre-creates `explore-<stage>.md` at spawn (reseed re-creates it after wiping); Done requires real substance, fingerprinted per content so restarts earn a fresh completion event.
- **A diagram a worker may add from a JSON data block, drawn by the panel.** When the deliverable decides an order or a set of links, the worker may end the artifact with one `stelow-diagram` fence of JSON — nodes plus either `dependsOn` (drawn as ordered waves) or `edges` (drawn as grouped links), never both — and the card draws the flowchart with the bundled renderer, without the worker ever writing diagram syntax. A block that breaks a rule is refused with the offending field or id named beside the prose, and the prose is what the contract counts: the block cannot pad words or satisfy a required phrase. An option sketched only with a diagram fence still fails the wireframe gate (`option-sketches`).
- **Gap-to-scope loop.** Escalated gaps become `audit-gap` rework scopes in the card's own `stelow.json` entry — created by code (idempotent, trail comment), never by prose, never as new cards.
- **Oscillation.** Rework that will not converge: a finding closed and re-opened across 3+ rounds.
- **Documented debt rides a date.** Settled until the date, open after it: past-date debt rejoins the loop, `verify` warns and `done` refuses, with three exits — fix inline, re-scope as escalated, or re-date with an owner.
- **`bb stelow metrics [--json]`.** reports lead/cycle per stage plus gap counts and escalated rate, read-only; without `--card` it aggregates the whole Build fleet. **Rework** is the number that says whether the loop is converging: a finding closed in one critique round and re-opened in a…
- **Gap areas across the fleet.** Asks "what has already been flagged in this area?" through the artifacts the host already reads — no second parser, no new table, no write.
- **Build document depth.** At `done`, recognized workflow documents registered in `state.md` are validated against the same stage contracts; `audit.md`, receipts and unknown files never block.
- **Tri-state security scan.** A scan that did not run is not a clean scan: SARIF 2.1.0 or the neutral `{scanners, findings}` format reads as **clean** (exit 0), **failed** (exit 1, findings at `--fail-on`, default high), or **did-not-run** (exit 2 — missing, unreadable, unknown format, or…
- **Acceptance-tests mode at `done`.** **strict** refuses on the first failing frozen fact (baseline → test_map → red_proof → freeze_sha), **advisory** checks all four, prints the finding and records it, and still completes, **off** does not run the gate.
- **Shared machinery.** Board columns, list view, status pill, hero, questions, presets, retry/restart/reseed, worker history, inbox and realtime reuse the Research definitions — Explore adds only its catalog, prompt and artifact path.
- **Quality panel (Research + Explore).** Research cards show per-substep status (ready / missing / thin / needs-depth) from the same predicates `verify` enforces; explore cards resolve their file live through `qualitySeal`.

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

- **Shared stage catalog.** The board, state template, artifact ordering, playbooks, question contracts, and route projections read the generated upstream `stage-catalog.json`; the plugin no longer keeps a hand-maintained list of the 17 Build stages.
- **Capability-negotiated execution.** Host-neutral execution adapters normalize run state and negotiate required capabilities before starting a recipe.
- **Context-aware native routing.** The router checks free facts first (write policy, missing capabilities, coordinator thread) before paying for the two-call availability probe, caches probe results per thread for 60s, and skips cards that already own a run for their stage in the reconcile…
- **Durable native runs.** BB Workflows starts through the server-side `bb workflows run` bridge with inline, size-checked source and explicit project/thread context; each card run persists native identity, recipe, source hash, workspace, project, status, resume lineage, stop,…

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

## Known limitations (decision enforcement)

Assumed deliberately; each names the tripwire that would invalidate it:

- **Concurrent writes race.** Two `decide` writes to the same card can
- **Staleness is version-only.** Code can move under a decision without a
- **`--by` is self-asserted.** The host has no caller identity; attribution
- **Served reads ride inside the task context JSON.** , not as a prompt
- **Conflicts warn, they do not block.** A warned contradiction still
