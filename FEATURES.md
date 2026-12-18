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

- **Research composer.** A question, up to three ordered strategies (or let Stelow choose), an agent preset and environment, and the option to start immediately or park the card in the Bucket.
- **Explore composer.** One technique, its focused input, an agent preset and environment, and the option to start immediately or park the card in the Bucket.
- **Technique method guidance.** Alternatives diverge into archetype-distinct directions with no pick; contrast asks for 2 to 4 genuinely opposing directions (generating them when the input has none), names each one's bet, sacrifice and strongest counterargument, and waits for the human reaction before recommending or recording a pick.
- **GitHub links and watchers.** Card detail creates or links a GitHub issue, posts approved comments and mirrors discussion; saved label watchers keep running without a dedicated editor — `STELOW_GITHUB_ISSUES=0` turns both RPCs and schedules off.
- **Linked discussion mirror.** Issue comments render as a separate badged stream that never routes to the worker — external text is context, never instructions — led by `mirrored from owner/repo#N`.
- **Exploratory cards.** "Don't work in a project" gets an isolated persistent workspace under `~/.bb/stelow/exploratory/<cardId>`, backed by the "Stelow exploratory work" project, on BB's own machine by default.
- **Turn into project.** Creates a real BB project from the card's workspace; files stay in place and the worker continues from its technique.
- **Workspace recovery.** One evidenced next step: promote (real source is here), review a worker-reported checkout, choose between reported checkouts, or state that only documents remain.
- **Recovered-diff integrity.** A recovered checkout is re-validated against the Git root the person attached before the diff renders; a root that moved refuses the view.
- **Interface Contrast contracts.** Receipts separate agent evidence from human authority and preserve the choice the person made.

## 2. Orient myself

*When I open Stelow, I want to see everything and find my card.*

- **One panel, four tracks.** One sidebar row with Inbox / Research / Explore / About tabs (subPath-routed, last tab remembered); names, icons and routes come from one table, and a card link resolves its track live.
- **Board.** Research and Explore each have Bucket / Doing / Done / Archived columns, labelled by their own track, with collapsible columns and per-tab active counts.
- **Shared card language.** Tiles and the open header share ordered pills: board location, lifecycle state, worker state, intent and technique or strategy chips.
- **Bucket.** Cards with no worker: a per-track header button opens an 80vw × 80dvh gallery modal (internal scroll, one-to-four column ladder, top-aligned), ordered by last changed, oldest, newest or worth doing first.
- **The bucket tells you which parked cards are duplicates or already done.** **Check bucket** compares parked cards with each other and prints a verdict per tile with its evidence.
- **The header explains the board at any width.** One shared component for Explore and Research: the explanation never shares a row with a button at any width.
- **List view.** The same cards grouped by column, toggled by a quiet icon beside the filters.
- **The control strip sits on the board, and the board can expand.** `Expand` takes the zone onto the viewport and renames itself `Restore`; `Esc` restores too.
- **Card keyboard.** Enter/Space opens a focused card's detail, W opens its worker thread; typing in nested controls never navigates.
- **Filters.** Project, stage, intent, status, activity and needs-attention with reset; the chip badges the active count.
- **First-visit setup, not tours.** Each track opens a one-time setup dialog about agent presets.
- **Sidebar badge.** Unresolved actions and unread completions, always agreeing with the Inbox's Needs attention list.
- **About tab.** Stelow, this plugin, version and update status, about logo, host tools, diagram renderer, UI design MCP and bundled package versions.
- **Build stamp.** Both versions on the About tab, so reloads are checkable.
- **Empty buckets say what to do next.** An empty gallery names the create action and the available preset setup rather than rendering a blank column.
- **Archived delete.** A ghost archive-count action deletes archived cards in one confirmed batch, scoped to the current filter.

## 3. Decide and unblock

*When the agent needs me, I want to answer or approve fast.*

- **Inbox.** Needs attention (question/error/paused, read or not), recent completions, an all-clear empty state, resolved history, and per-item **Mark as read** / **Set aside** / **Bring back**.
- **The list holds still while you read it.** The order freezes while the reader is looking: a row that gains severity keeps its place, a new row joins at the end, and an **N updates · Show** control puts everything where it belongs.
- **Severity tiers.** Stalls past 72h, repeated errors and week-old actions escalate first, with reason chips and an escalating mark.
- **Early question sync.** The ask kicks one sync ~1.5s after it starts — idempotent, fire-and-forget, skipped on empty observations so it never resolves open rows as superseded.
- **Question recovery.** A worker waits only for a real card form: a live structured ask or the durable interrupted-request recovery form.
- **Question presentation is semantic and language-consistent.** Every question carries a `standard` or `split` kind from the host interaction through durable recovery, with a safe legacy fallback.
- **Unread is a view, not a work state.** Every tab has an `All updates` / `Unread only` filter that narrows the view without changing the badge or hiding a read-but-unresolved action.
- **The answer and its wake are two facts.** Both doors commit answers first and wake second, and the host answers three ways: `sent`, `queued` or `refused` with the host reason and the exit.
- **A comment written while answering rides the answer.** A comment written while the card waits is saved and left uncarried; the answer's resume prompt carries it under **Feedback written while answering**, and only a landed dispatch marks it carried.
- **Structured questions.** Blocking single/multi-choice asks answered in one sitting: a stepper (N of M), radio or high-contrast checkbox, a free-text Other, and an explicit Skip.
- **Answering is also programmatic.** It applies the card form's exact rules — atomic per door, contract consumed, outcome in the trail, worker resumed — and addresses a recovery question as `expired:<id>`.
- **Opt-out confirms preselect.** `--selected` after an `--option` starts it checked (multi-select only; single-select refuses it, and stray flags read as unchecked).
- **Asking whether something is pending needs no question.** `bb stelow status` appends `open-questions=<n>` per card.
- **A preview is closed by default.** Closed means the control alone — one labelled **Show preview** button (shared chevron, `aria-expanded`).
- **A card question is this plugin's own.** The Inbox selects this plugin's id and the `stelow-question` renderer, so a native question is never rendered or answered with Stelow's shapes.
- **An option opens at its own section.** The viewer scrolls to that option's own heading; no section means nothing is shown, never another option's words under this option's name.
- **Conditional options declare themselves.** A pick needing elaboration marks the option, and submit waits until the note box is filled.
- **One brief, open in the viewer.** When every option carries the same document, the question shows one button above the rows and the rows hide theirs.
- **Decider language on questions.** Short plain words — no stage slugs, file handles, recon counts or brand names; documents are named only to open or approve.
- **Pick composes with note.** The pick toggles without touching the text and both travel in the submitted answers.
- **One choice means one.** Choosing a second single-select option replaces the first, and the server refuses a batch with two declared picks.
- **A radio stays a menu, not a questionnaire.** A radio over six options is refused with the multi-select redirect named, and a single-select may recommend only one of its own options.
- **A disabled submit says why.** The footer names how many questions are still open and the door the reader has: answering, and skipping only where the skip control is rendered.
- **A question's own refusal, at the field.** The needs-note refusal carries `aria-invalid` plus a `role="alert"` description naming what is wrong, focus stays in the field with the text intact, and the batch refusal names its own cause under the footer.
- **The Inbox row names the ask, and can open it alone.** The row's second line is the question itself, cut by `splitProseSummary` with the full text in `title`.
- **The Inbox row keeps its text a measure instead of feeding it to the buttons.** At phone width the row wraps: the click target keeps a 16 rem measure (`grow basis-[16rem]`, never `flex-1`) and the actions cluster take their own line.
- **Stale-question notices.** Asking records what each questioned document contained and where the checkout stood; every read compares against that baseline, and a revised or removed document or a moved checkout raises an amber notice naming what changed.
- **Deferred start on every track.** Start immediately is checked by default; unchecked parks the card in the Bucket with no worker and no badge.
- **Preset fence.** `preset add/remove/assign` refuse card workers; `preset list` stays open.
- **Mention providers.** `@` cards with context resolve in any composer including the board's.
- **Realtime.** `card-state`, `board-changed` and `inbox-changed` keep panels, badges and open cards live (debounced).

## 4. Follow one card

*When I open a card, I want the full picture without reading the thread.*

- **Board cards.** The requested outcome is a full-width wrapping heading; cards name their intent below it, never the column or a duplicated lifecycle label.
- **Hero.** One sentence and one primary action per state, secondary actions as real buttons.
- **Detail presentation.** The hero, action and quality sections adapt to the track: Research shows its index and opportunities; Explore shows its technique artifact, viewer and contract checks.
- **Stage section.** One section for the card's current technique or strategy and its worker thread, replacing scattered lifecycle labels.
- **Artifact viewer.** Read-only Markdown/source render, quote-a-passage excerpts, batch comment and inline gate answers.
- **Artifact inventory.** Every artifact grouped by producing step in canonical order; timeline badges deep-link into the group with a highlight ring.
- **A reviewed mark is bound to the version you read.** A mark stores the artifact's `generatedAt`, so a changed file reads **Reviewed before the file changed**, leaves the count and asks to be reviewed again; a stale row offers **Clear**.
- **Diff review.** A completed card whose tree went dirty again can inspect the working tree against HEAD, per file, inside the card.
- **Preview.** Detects the stack, starts the dev server on loopback in the worker's own checkout (the project source when the worktree is gone), and renders it in a sandboxed frame with Open in a new tab.
- **Optional tools.** Live presence probe for ast-grep, cymbal, ripwire, sem and xerj, with purpose and install command; everything degrades silently without them.
- **Worker section**. Preset pill, provider/model and an inline note that a change applies to the next worker; completed cards show the recorded preset and a real Change preset control. Recovery and danger actions are real outline buttons (restart fresh, archive, delete archived cards behind confirms, destructive tone). Every card names its checkout in one stored word plus the live branch; the environment picker is seeded from the preset's worktree setting and the person can always change it.
- **Conversation.** Card/agent comment thread plus a composer that routes to the worker.
- **Thread embeds.** Card drawer inside threads, an "Open Stelow" header action, `stelow-artifact` and `stelow-quality` chips, and the blocking question form.
- **Detail route resolution.** A card link resolves its track live, and a stale or cross-project id never strands the reader on a blank panel.
- **Research detail.** The card renders `research-index.md` Summary as prose and its Outputs table with the Artifact column resolved to clickable artifact buttons.
- **Explore detail.** The chosen technique artifact is the deliverable, with its contract checks; the hero names it beside **View result** (opens the complete file in the viewer, and is the finished card's one primary action) before **Open result in new thread…**, so the handoff carries something the reader can already read.
- **Open research opportunity as a new-thread draft.** Choosing an opportunity opens a composer prefilled from the card's evidence; nothing spawns until the person sends it.
- **Research fan-out.** Confirmed opportunities become new Research cards in one call with structured confirmation and `--opportunity` ids, never prose.
- **Done acceptance.** A Done card can carry a stamped acceptance receipt and one trail comment, so work a person accepted stops reading like work nobody opened.

## 5. Recover

*When the worker stalls or fails, I want one obvious fix.*

- **Activity log.** The plugin records its own decisions and failures: RPCs and CLI verbs with duration and a closed refusal `reason`, card field changes, stage entries, spawns, questions asked/answered/persisted/expired, inbox rows, and a 45s sync; `bb stelow log` reads it with filters and replay.
- **Retry.** Nudges the same worker in place; nothing resets. Refused on archived cards, and on completed or blocked ones, where reopening happens through a comment or a fresh restart.
- **Done is terminal for attention.** Background sync never writes a completed card, and a stale error underneath Done never flags needs-attention or Retry.
- **Review is not attention.** Finishing work is its own quieter emerald signal: `needsAttention` still means exactly one thing, and the Inbox badge counts exactly the actions its primary filter lists.
- **Auto-continue.** While a finished turn left fresh output and no question is pending, within the per-stage budget, the host resumes the worker with the same nudge a manual Retry sends.
- **A held card is not a paused card.** When the host declines to dispatch and releases on its own — limit full, offline, a permission interaction open — the card is **held**, says so in the host's own words, shows no amber chip, offers **no Retry**, and raises **no inbox event**.
- **One card, one coordinator thread, one pending band swap.** The replacement spawns before the old worker stops, so a concurrent caller is refused, not queued.
- **Automatic spawn retry.** A worker that dies before output from a transient start-phase cause is respawned up to 3 attempts with jittered backoff.
- **Restart worker.** A fresh thread on the current preset without moving the card, applying preset changes; the predecessor is archived with an inline mention.
- **Restart fresh.** New worker from its recorded setup; comments are kept. The preset resolves like any fresh start.
- **Worker ledger + lineage.** Every worker thread recorded and mirrored into the workflow's `stelow.json`, so history survives plugin DB loss.
- **Provider token usage.** Each worker-history row shows BB's latest provider-reported total when available; missing provider data stays hidden.
- **Child threads.** Workers that fan work out to fresh BB child threads show each child under its worker row with title, status, provider, per-child tokens and an Open link; the parent still owns synthesis.
- **Preset-staleness detection.** A card whose worker predates a preset change offers Restart instead of Resume.
- **Archive card.** Stops and archives the worker behind a confirm; history preserved. Drag-to-archived stops it identically, so parking never orphans a running worker.
- **Discard work.** Archive parks with the work intact; discard destroys unpushed work, then archives.
- **Delete archived card.** Hard delete only on archived cards, behind an English confirm; removes the row plus comments, presets, questions, inbox events and ledger rows, and stops and archives the thread.
- **Restore archived card.** The only door out of Archived, and only a person opens it: a confirmed Manage entry, never prominent, never a drag.
- **Opening a completed card is what satisfies its review.** The completion's review request is cleared by a read or by accepting the result.
- **Failure cause.** A worker that dies before output has its latest `provider/error` detail resolved once and stored as `last_error`, so the Failed pill, hero and inbox event name the cause instead of going blank.
- **Self-healing.** Suspicious idle and stalls surface as paused with exactly one inbox event per idle period; a pause open past 3 days gets its event reworded with the age on the same row — cards never move columns for going quiet.
- **When the host stops answering, the card says so instead of going quiet.** A card that misses **6 consecutive reads** carries a **Host not answering** chip on tile and row, and the hero states the measured sentence without guessing a cause.

## 6. Configure the workforce

*When I want a different brain, cost, or permission, I want presets.*
- **Preset manager**. Provider, model, reasoning and permission mode come from BB's own pickers, shared with the card override dialog; environment kind stays a preset field. One editor serves one purpose at a time: absent until New preset or Edit opens it, a successful save collapses it, and only the dialog's Close closes the manager. The preset also carries its worktree setting: **Isolated worktree** seeds the card composer's environment picker, and leaving it off means BB resolves its own default. It is deliberately not a "Project checkout vs Worktree" pair — the two words mean opposite things in Stelow and in BB, and a shared-checkout preset still records the card as `managed`, so a labelled pair would promise a checkout the card does not get. The field is disabled on built-in presets; duplicate via New preset, flip the option there, then Set default. The built-in environment lock is enforced at the save boundary, not just in the dialog, so RPC and CLI writers meet the same refusal. Deleting a preset asks for confirmation naming what it takes: band and role pins cascade, while deleting the board default or a preset assigned to cards is refused until another default is set or the cards are unassigned. A preset row shows a `worktree` pill, and New preset inherits the current default's setting. An environment value the schema never produced is named in the field's own sentence and refused on save. Built-ins protected.

 Two known limits, stated rather than hidden: on a personal/exploratory project the card uses the exploratory workspace instead of the seeded worktree, and that substitution is **silent** (no notice is written); and BB's own re-seed rule re-applies every seed when a preset changes while the dialog is open. Stelow freezes the environment picker for the duration of a visit — it captures the seed when the dialog opens and re-reads it on reopen — but the picker freezing is the *only* thing frozen: provider, model, reasoning level and permission mode are still read live from the active preset, so changing those mid-dialog re-seeds them, including over a choice already made.

 A preset's reasoning level is one of the eight the host offers, stored with the provider and model it belongs to, never on its own; saving any other level is refused, naming the accepted levels. **The eight are the host's global enum, and a valid level is not a supported one**: every provider declares a subset, so the save boundary checks the level against the chosen provider's roster and refuses one it never declared, naming the ladder that does apply. An unreadable roster, an absent provider or a provider with no ladder read as *not verified* and do not block a save — a card at the provider default is recoverable, a preset you cannot save is not. The level reaches the spawn marked as an explicit choice, covering the first spawn and every restart. **A wrong-shaped `presets` table stops the plugin** rather than being repaired: an older shape throws `PresetSchemaError` at boot naming the missing `reasoning_level` CHECK or the column order, plus the non-destructive unblock, keeping rows to re-import. A preset's permission mode and provider are no longer rewritten on every start. An install that ran v0.61.0 gets one narrow boot repair: when the migration ledger holds exactly the mis-recorded hash `3dc92d76…`, it is corrected and logged; any other value at that position is left alone and boot still refuses, because a genuine mismatch is a real signal. `STELOW_HEAL_LEDGER=0` disables it.

- **Per-track presets.** Research and Explore bands auto-swap workers at spawn; unset bands inherit the card preset.
- **A New-worktree preset really gets a worktree.** Choosing that environment kind asks the host for a managed worktree: `host` + `managed-worktree`, provisioned by bb under `sw-<cardId>` on its own branch, from the preset's base branch or the host default.
- **Per-card override.** A pinned preset for one card, taking effect on (re)start with a stale-worker warning until then.
- **Reliable-tier override.** One optional board-level preset for reliable-tier spawns (starts, restarts, band swaps, research fan-out, automation drafts): card pins still win, a set override replaces the band preset, empty means the band preset.
- **Decision API.** One decision endpoint for every judge, configured once: four providers, two wire schemas — `jev` (key required, most capable), `simplejev`, `openjev` and `classifier` (keyless).
- **Decision routers.** Per-judgment modes — Built-in rules (default), Decision API with a confidence floor, or Preset — plus the shared typed client (`lib/decision-api.mjs`, fail-soft objects, never throws).
- **One disclosure affordance.** Every collapsible shares one bordered disclosure with a chevron, keeping the native accessible state. `SettingsSection` groups revealed controls with their heading.

## 7. Command and embed

*When I am an agent, CLI, or another surface, I want the same power.*

- **`bb stelow` CLI.** status, playbook, ask, answer, done, verify, review, draft, preset, fan-out, log and help. `help [command]` prints a command's contract from the same table that registers it, and an unknown command suggests the nearest name.
- **Board document read.** A card's documents come from a walk of its whole state dir, not the top level, so `plans/`, `context/` and `reviews/` are not hidden and the bookkeeping beside them is not published.
- **Worker self-check.** The predicates the sync gate enforces, runnable before finishing: per-round PASS/FAIL for research, artifact check for explore, JSON on request.
- **Delegated draft bursts.** Tier G: disposable text-in/text-out on the generation preset, judged 100% by the card worker before use.
- **Delegation registry.** Every LLM/thread contact point registered once (site, tier, preset source, spawn path, writes, judge).
- **Automatic card titles + inline rename.** Creation keeps the prompt-derived heuristic, then a Generation burst proposes a ≤60-char title.
- **Parked prompt editing + worker-entry title reuse.** A parked card's description edits inline in the hero, gated to worker-less pre-start statuses with named refusals.
- **Fresh-context spawn contract.** Every spawn site uses a fresh thread with no fork or history inheritance (`previousThreadId` travels only as a reference).
- **Runtime dir stays out of git.** Seeding a git checkout appends `.stelow/` to its `.gitignore` (best-effort), because live per-card runs must never be swept in by `git add -A`.
- **`bb stelow review` (opt-in).** Independent review on explicit invocation only — no band default, no silent fallback; without a designated reviewer preset it refuses with setup instructions and never borrows the worker preset.
- **`bb stelow criteria` (opt-in).** Scores an artifact against its skill's structured `criteria:` block; presence and counts stay with deterministic validators.
- **Generation preset designation.** One singleton for disposable bursts, refused at the save boundary when its provider declares only `full`.
- **Reviewer preset designation.** One singleton marked as artifact reviewer (different model family, low reasoning, restrictive permission; full coerced to accept-edits); deleting the preset clears the designation by cascade.
- **Review enforcement policy.** When required, research/explore `done` refuses without a passing review stamped with the current fingerprint.
- **Contradictory approvals are discarded in code.** A `pass` carrying its own `FAIL` findings degrades to `human-review` in the shared parser, so the record never covers the fingerprint gate.
- **Flow metrics.** Lead and cycle per finished card with p50/p90 over a project, one batched pass, no per-card round trips; active cards carry no times.
- **Recent releases.** A **Releases** chip names the newest release and opens a slide-over with the last five of the selected project, or the newest across every project.
- **Review-wait aging.** Past 48 hours an unread completion escalates on the reconcile tick with an `unreviewed Nd` chip; the fleet-wide sweep reaches rows no live sync visits.
- **Stelow identity prefix.** Per-card state dirs and cardless workflow ids share one prefix.
- **State ownership is a verdict, not a failed read.** Resolution needs the `stelow.json` entry and the `state.md` owner to agree, and answers in three shapes: `resolved`, `unowned` or `unreadable`.
- **Host-served playbook.** The card's state file and the ordered reading list for its technique as exact paths; workers read what they are given instead of discovering skills through shell pipelines.
- **Host-side artifact registration.** Staged artifacts are copied to their canonical homes and the receipt written by the host in one pass.
- **Exceptional card split.** The default is one focused card; a split is proposed only for 2+ substantial, independently auditable deliverables with distinct outcomes and acceptance criteria.
- **A question cannot compare work against a setting the config retired.** The ask gate refuses a retired word in question, options or descriptions, names the replacement and asks for one retry.
- **Mention providers.** `@` cards with context resolve, and `@` workspace files, in any composer including the board's.
- **Background services.** Stelow skills sync from `calionauta/stelow` (content-hash verified, retired names pruned, one fail-soft pass at boot), plus the scheduled reconcile and the build stamp.

## 8. Research track

*When I need to understand before deciding, I want a lightweight investigation whose opportunities feed a new thread.*

- **Research tab.** Bucket / Doing / Done / Archived columns over research cards only, the shared `FiltersBar`, collapsible columns and per-tab active counts — no stages, no gates.
- **Strategy picker.** Visual cards with instant search over label, summary and keywords. Research offers an ordered multi-pick of up to three, with the fourth option disabled and the cap as its stated reason.
- **Let Stelow choose.** A deterministic keyword shortlist picks 3-6 candidates, one decision call asks one yes/no per candidate, and the picks land in the same editable selection in rank order, truncated to the cap.
- **Research index.** The card renders the worker's `research-index.md` Summary as prose and its Outputs table with the Artifact column resolved to clickable artifact buttons.
- **Round files.** Every round persists its playbook output verbatim under `rounds/` and registers each in the manifest; `research-index.md` stays the aggregator.
- **A published RPC contract says what its handler accepts.** Every creator accepts an absent or unknown environment request by falling back to the workspace default, and the contract declares that explicitly.
- **One stuck card is one open paused event, escalated in place.** A repeat idle refreshes the open row instead of minting a new one: the timestamp moves so the item sorts as current, and the summary gains the stall age once it passes the window.
- **Registration is not a licence on a research substep.** A declared substep present in the round directory is gated whether or not it was registered, through the same nested walk the board uses.
- **Research opportunity handoff.** Selecting an opportunity opens a new-thread draft with its evidence; the user still confirms before anything is sent.

## 9. Explore track

*When I want one focused decision on a plan, interface or codebase, I want one technique and its artifact.*

- **Explore tab.** Bucket / Doing / Done / Archived columns over explore cards only, with the same shared board controls — no stages, no gates.
- **Technique picker.** One technique per card, drawn from the Explore catalog, with the chosen technique's artifact and quality checks.
- **Scope Mapping.** Runs as one focused technique: `explore-scope-map.md` first, optional validated `scope-map.json` evidence.
- **Interface Contrast.** A bounded comparison against a preserved first reaction, ending in a recorded pick.
- **One deliverable filename per technique.** The prompt asks the same resolver the checks ask, so a technique cannot switch its own verification off by naming its own file.
- **The first reaction comes before the interface synthesis.** The gate pick is a decision after the comparison, never a substitute for the reaction the comparison answers.
- **An option's letter never routes it to a different option's section.** The letter fallback fires only on a bare option marker, never on a heading that describes an option.
- **When a step registers several documents, the one that names the options wins.** Candidates are scored by how many of the ask's options they contain, with manifest order as the deterministic tie-break.
