# Critique decisions receipt — pass 3

Asked on the card 2026-10-24, answered 2026-10-28. Nine questions, one batch, every
answer the recommended option. These are binding input to the shape rework (v3);
none of them is re-openable by the implementation.

Source of record: `expired_questions` rows `qexp_p5yaizky` … `qexp_ljw6rc9w`
(card `card_g89gtmwt`), answers delivered on card 2026-10-28.

| # | Question | Answer | Consequence carried into v3 |
|---|----------|--------|------------------------------|
| 1 | How the done criterion stays honest when no records ship | **State the truth for both cases** | The criterion names what must be visible when records exist *and* what must render when none do, exercised against a committed corpus holding at least one active record plus the record it retires. A panel with no row cannot satisfy it. |
| 2 | How the reader reports its result | **One state plus details** | Disjoint discriminant `unreadable \| empty \| populated` with sibling `detail`, `head`, `records`, `refusals`. No `ok`, no boolean-plus-state. Mirrors `auditTrailStatus` (`server/lifecycle-rpc-contract.ts:313-319`). |
| 3 | What decides a record is in force | **Status decides; conflicts are refused** | `active` is the only visible status; `superseded` and `withdrawn` are dropped. A `supersedes` item resolving to no declared id is a refusal naming file and item. Two records with one id resolve to a fixed winner and the disagreement is reported. |
| 4 | Where an unreadable file appears | **A visible row above the list** | A refusal is a row (tone, file, field, value, door), counted in the hint, rendered above the list — visible even when every record is refused. |
| 5 | Which surface comes off | **Cut the agent path from this slice** | No agent-facing transport ships. The resolver still returns structured data; the panel is the only consumer. AC-12 and its DoD line are removed. |
| 6 | Three unpinned behaviours | **Take all three defaults** | Re-read on every open with the commit shown; register the section in both enforced lists (`SECTION_FILES`, `UNEARNED`) in the same commit; one shared git helper with an explicit strictness flag. |
| 7 | Which repository state is the corpus, where fixtures live | **The card workspace repo, commit shown** | Read the repository the card works in, show its resolved commit in the subtitle, label the view when it differs from the commit the card recorded. Fixtures move to `tests/fixtures/decisions/` so exclusion rests on a path prefix, not directory depth. |
| 8 | What the records are called | **Settled decisions under `docs/settled/`** | Records live at `docs/settled/`, the section is titled for settled decisions, and the word *decision* stays with the routing subsystem and the card's pending choice. |
| 9 | How the kill criteria become checkable | **Add an author field to the record** | The grammar gains a required `author` field, making a hand-written record observable from the corpus; the panel criterion moves to a corpus-side trigger instead of an open counter. |

## What these decisions close

- **CRIT-01** — closed by #1: the clause now states its truth per corpus state instead of implying it.
- **CRIT-02** — closed by #2: the enum is a discriminant plus siblings, so `ok` no longer marks a set and an axis at once.
- **CRIT-03**, **HIGH-01**, **HIGH-02** — closed by #3: one drop mechanism, dangling edges refused, a pinned dedup winner with a conflict report.
- **HIGH-03**, **MED-04** — closed by #4: refusals have a carrier and a count.
- **HIGH-04**, **HIGH-07** — closed by #5: the surface with no interface leaves, and the cut candidate is explicit.
- **HIGH-05**, **HIGH-06**, **MED-01** — closed by #6.
- **HIGH-09**, **MED-06** — closed by #7.
- **HIGH-08** — closed by #8.
- **MED-07** — closed by #9.

Still owed by the rewrite, with no open question attached: **MED-02** (the ceiling is
`maxBuffer`, ~30k paths), **MED-03** (quoted scalars, multi-line indentation,
`frontmatterBlock` named), **MED-05** (four registration points for the panel's own
RPC), **MED-08** (AC-7 cannot fail — replace with a visible omission statement),
**LOW-01** (interaction states and work pattern, deferred to interface),
**LOW-02** (imprecise citations; the naming measurement is re-carried here as 75
paths at HEAD).
