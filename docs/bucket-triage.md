# Bucket triage: what the check can prove, and the numbers that decided it

Two parked cards asked the same question from opposite ends (`card_kbo61p5f`:
"find cards whose request duplicates another, and check new cards against the
bucket"; `card_3j10ju88`: "classify stale requests — already implemented, the
feature is gone, the change would break something"). Both wanted a verdict on
every parked card. This is the record of what could be produced **without a model
call per card**, what had to be refused, and the measurements that separated the
two.

Read this before widening the check. The shapes it refuses were refused for
measured reasons, not for lack of time.

## What ships

| Flag | Produced by | What it proves |
|------|-------------|----------------|
| `duplicate` | token overlap between two cards' title + prompt | those two cards ask for the same thing, and which words they share |
| `present` | `git grep -l -F` on the ref, then `git log -S` **for that file** | the exact string the card quotes is in the product, in *this* file, since *this* commit |
| `removed` | the ref's own `log -S` ancestry | the string was on the ref once and is gone now |
| `unmerged` | `log -S --all`, only after the ref's ancestry is empty | the string is on a branch nobody merged — **not** a deletion |
| `never` | every search came back empty | no commit anywhere carries it |

And the classes it refuses, surfaced as text rather than as findings:

| Class | Status |
|-------|--------|
| duplicate request | **shipped** |
| already implemented | **shipped** as `possibly done` (see the caveat below) |
| the feature the card names no longer exists | **shipped** for quoted strings; a feature named in prose is `unchecked` |
| the change would break something | **not attempted** — see "What is not here" |
| the check that runs when a card is created | **not attempted** — see "What is not here" |

Every flag carries its evidence on the tile, and nothing in the surface archives,
deletes or moves a card: the check classifies, the reader decides.

## One ref, one search

Every verdict is derived from a walk **restricted to the ref it names**, and the
file half is taken from the same hit the commit half is resolved for. This is a
correction, not a design flourish: the first version paired `git grep`'s first
hit (alphabetical, on the ref) with the oldest commit of a separate `log -S` that
had **no ref at all**. On the operator's real bucket that made **4 of 7** `present`
flags unverifiable — the reader ran the flag's own promise, `git show <commit>:
<file>`, and got `fatal: path … does not exist`.

The four-state order is what makes each verdict single-sourced:

1. on the ref (`grep -l`) → `present`; the commit is resolved for **that file**,
   so `git show <commit>:<file>` contains the string.
2. in the ref's own ancestry (`log -S <ref>`) → `removed`, citing the commit that
   took it away.
3. on some branch (`log -S --all`) → `unmerged`, citing the commit that carries
   it.
4. nowhere → `never`.

`unmerged` exists because "not on master" has two meanings and a card is usually
the second. Folding it into `removed` told readers a feature had been deleted and
cited the commit that **added** it — which is how this ticket's own unmerged
commit got named as the thing that removed a string from master.

The search covers the whole tree. The first version hard-coded this plugin's own
directories (`components lib server hooks app.tsx server.ts`), so in any project
laid out differently `git grep` exited 1 with empty output and the check reported
`never committed` about a string the reader could see on screen. bb projects are
arbitrary checkouts, so that was every project not shaped like this plugin.

**One ref is one project's checkout.** `rootFor` resolves a single root, so a
sweep can only answer for cards captured under one project. A bucket read with no
project filter — the board with no project selected — holds every project's cards,
and grepping one checkout for all of them reports another repository's work as
`never committed`: the same false negative the hard-coded pathspec produced, one
level up. So the handler refuses a bucket that spans projects, or holds a card
with no project, and names the exit instead of guessing: *this bucket holds cards
from N projects, and the check reads one checkout per project — open the board on
a project and check there*. Nothing is invented for the cards it did not search:
each carries that reason in `unchecked`, which is what the tile already renders.
With one project the sentence about a missing ref is then true, because there is
exactly one checkout it could have read.

## The measurements

Run against the operator's real store in 2026-12, twelve parked Build cards
(`~/.bb/plugins/stelow/data.db`, `status = 'draft'`), scored with the shipped
`requestWords` and `findRequestDuplicates`. Every number below is reproducible
from those two functions; the gate constants they calibrated live in
`lib/bucket-triage.mjs`, and `tests/bucket-triage.test.mjs` fails if either moves
out of the gap.

### 1. Which signal is even present

| Signal | Cards it matches | Verdict |
|--------|------------------|---------|
| names a repo path (`components/…`) or a backticked symbol | **0 of 12** | dead in this store |
| contains a double quote at all | **6 of 12** | raw material |
| quotes a string that survives the distinctiveness gate | **4 of 12** | the signal to build on |

The ticket's own phrasing — *"the symbol that no longer exists"* — assumes cards
name symbols. They do not. They quote the product's own words: a button label, a
message, a section heading. So the check greps for quoted strings, and `cymbal
refs` / `ripwire` are the wrong tools here for the same reason: there is no
symbol to ask about. Two of the six quoting cards are gated out because their
quotes are bare words (`"open"`, `"next"`) that would match hundreds of files.

### 2. Where the duplicate gate goes

All 66 pairs among the twelve cards, scored as containment of the shorter
request's content words:

| Pair | Score | Shared words | Is it a duplicate? |
|------|-------|--------------|--------------------|
| `kbo61p5f` ~ `r1u468bh` | **0.308** | avaliar, decision, numa, opcao, poderia, saber, valeria, workflow | **no** — shared vocabulary only |
| `kbo61p5f` ~ `81ai9nag` | 0.273 | criar, opcao, algum | no |
| `9wuyvea1` ~ `r1u468bh` | 0.158 | deveria, valeria, opcao, usuario, saber, seja | no |
| the same request filed twice (synthetic) | **1.000** | the full request | yes |

No pair in the real bucket is a duplicate, and the highest-scoring pair that is
**not** one sits at **0.308**. Genuine re-files score **1.000** — a verbatim copy,
a re-ordering, and "the same request with a clause added" all reach 1.000, because
the content words are identical. So the gap is **0.308 → 1.000**, and the gate
lives at **0.55 with a floor of three shared words**, inside it.

**What the gate does not do.** It matches a re-filed request whose *wording* is
close. A paraphrase in different words is not caught:

| Case | Score | Flagged |
|------|-------|---------|
| "Pausar e retomar cards a qualquer momento" vs "criar opcao de pausar card e resumir depois" | 0.250 | no |
| "…pausar e retomar cards" vs "Poder interromper o trabalho do agente e voltar nele mais tarde" | 0.000 | no |
| "mostrar presets customizados na lista" vs "presets customizados devem aparecer primeiro" | 0.500 | no |

This is a **lexical** duplicate check, not a semantic one, and that sentence is
part of the contract. Lowering the gate to chase a paraphrase starts pairing cards
that share only a topic — the 0.500 row above is exactly that — so the limit is
written down instead of tuned away.

The floor of three shared words exists because containment degenerates: two cards
of one distinctive word each score 1.0, and "it scored highest" is not a reason to
send a reader to look.

Measured cost of the whole-bucket pass: **0.49 ms** mean over 200 runs for 66
pairs. It is capped at `TRIAGE_CARD_CAP` (400 cards, 79,800 comparisons) so a
pathological bucket degrades to "not checked" instead of freezing the panel; the
cap returns *no* pairs and the caller reports every card unchecked, because half a
pairwise pass would report the bucket free of duplicates on the strength of
whichever cards it reached first.

### 3. What the string check costs, and what it can say

Against `origin/master` already resolved in this repository:
**~450 ms per string**, ten strings on the twelve cards, ~4.5 s for a full sweep —
once per button press, which is why no timer and no cache was built. `FEATURES.md`
carries the same figure from this section; if the two ever disagree, this one is
the record and that one is the copy.

## The check reads the repository it ships in

One property to know before quoting output from this page: the string check greps
the checkout the project root points at, so **any string written into a tracked
file becomes evidence for itself** on the next run. A card quoting
`"Presets (1)"` is `never` until someone writes that phrase into a doc, and
`present` afterwards — with the doc's own commit as the introducing one.

This is correct behaviour, not a bug: the string genuinely is in the product. It
does mean the block in `FEATURES.md` is a snapshot of one commit, and that a
re-run after editing this page will report different verdicts for the examples
quoted in it. Measure with the command recorded above rather than copying a
number out of prose.

## Why `present` says "possibly done" and not "already done"

A bug report quotes the message it is **about**. If a card says *"the chevron does
not rotate and this message appears twice: 'No other card holds these files.'"*,
then that string being on master is the report's **premise**, not evidence the
report is wrong.

So the flag names the string, the file and the commit, and stops. The wording is
`possibly done: "<string>" is already in the product` — a fact plus a hedge the
evidence cannot lift. Telling a bug report it is finished because the string it
complains about exists is exactly the unverifiable verdict this ticket says is
worse than none.

The same reasoning separates `removed` from `never` from `unmerged`: `never` is
not a stale verdict — it usually means the card describes something never built,
or the quote is the author's paraphrase — and `unmerged` is not a deletion.

One honest limit: when several files carry a string, the flag names **one** of
them (the first `grep` hit), with the commit that introduced it into *that* file.
So the evidence always verifies, but it is one witness, not the whole history. A
string quoted in a doc and a source file may name the doc.

## What is not here, and why

**"The change would break something."** This needs to know what a card intends to
change and what depends on it — `ripwire`'s blast radius — but driving it requires
resolving a card's prose to a symbol first, and §1 measured that as **0 of 12
cards** naming one. Not attempted.

**Checking a new card as it is created.** `card_kbo61p5f` asked for this too:
*"na hora de criar um card, valeria avaliar se algum card de bucket ou card que já
está em processo se assemelha ao mesmo pedido?"*. **Not shipped, and declined
deliberately rather than by oversight.** The duplicate half already runs on the
whole bucket when asked, and a card being created is not in that list yet — so
ship-as-wished needs a check on the create path, against both the bucket *and*
cards already in flight. That is a second call site with its own latency budget
(the create dialog would wait ~0.5 s even with no strings to search), and it was
left out because the bucket-side half answers the same question a click later and
this ticket's acceptance criteria are about what the bucket reports. The in-flight
half is also excluded by construction: `parkable` filters to `status === 'draft'`,
since advising a reader about a card a worker is already running is advice nobody
can act on.

**Feature-level "no longer exists".** A card that describes a missing *feature* in
prose ("the preset dialog should let me delete") names no string to grep for.
Detecting it deterministically would mean mapping prose to code, which is a model
call — and `docs/decision-routing.md` puts that behind the cheap check, not in
front of it.

**A model-backed classifier for the rest.** Refused for now, for the reason the
ticket names: it costs one call **per card**, its verdict cannot be verified by
the reader (there is no commit or file behind "I think this is stale"), and
acceptance criterion 4 requires exactly that evidence. If it is ever added, it
must land as `unchecked` until a deterministic check confirms it — a model may
propose, but only the grep and the history may prove.

**When the check runs.** On a button, in the bucket modal's header, beside the
sort control. Not per card (one sweep answers the whole bucket; a per-tile fetch
would run it twelve times), and not on a timer (it forks git, and a background
result nobody asked for is a stale verdict presented as current). The header line
always says when the sweep last ran, and says **"Not checked yet"** before the
first one — a bucket that has never been checked must never read as a clean one.
The state lives beside `open` and the sort in `useBucketGallery`, so following a
flag into a card and coming back does not throw the result away.

## Constants and their homes

| Constant | Value | Home |
|----------|-------|------|
| `DUPLICATE_THRESHOLD` | 0.55 | `lib/bucket-triage.mjs` |
| `DUPLICATE_MIN_SHARED` | 3 | `lib/bucket-triage.mjs` |
| `TRIAGE_CARD_CAP` | 400 | `lib/bucket-triage.mjs` |
| quoted-string length | 3–60 chars | `lib/bucket-triage.mjs` |

The two gate constants are pinned on both sides in `tests/bucket-triage.test.mjs`,
by assertion **and** by behaviour, and the pins are mutation-checked rather than
merely present. Setting the constant and running the registered pair of test files
(`node --experimental-strip-types --import ./tests/register-ts-source.mjs --test
tests/bucket-triage.test.mjs tests/bucket-triage-evidence.test.mjs`) fails with:

| `DUPLICATE_THRESHOLD` | failing tests |
|---|---|
| 0.20 / 0.30 / 0.305 / 0.308 | 1 |
| 0.31 … 1.00 | 0 |
| 1.01 / 1.5 | 3 |

| `DUPLICATE_MIN_SHARED` | failing tests |
|---|---|
| 0 | 2 |
| 1 | 2 |
| 2 | 1 |
| 6 | 3 |

At or below the measured 0.308 ceiling a gate flags vocabulary; above a perfect
re-file it catches nothing. Anywhere inside 0.308 → 1.000 is a real choice and the
suite accepts it — that is what the pin refuses to decide for the reader.

Removing the cap, the distinctiveness gate on quoted strings, or the evidence line
from the tile each fails a test too. The evidence chain has its own tests against a
real temporary repository, asserting the reader's own check
(`git show <commit>:<file>`) rather than the code's internal bookkeeping.
