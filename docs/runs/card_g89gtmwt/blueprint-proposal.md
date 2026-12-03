# Upstream blueprint proposal — committed-record reader surface

Status: **proposed, not landed.** AC-25 asks for the matching blueprint edit to be proposed in the
upstream `calionauta/stelow` checkout as a separate commit. This repo has no
`docs/host-plugin-blueprint.md`, and publishing to another repository needs the owner's
confirmation, so the text is drafted here and named in the delivery commit instead of being
pushed silently.

## Section to add (after the artifact and inbox patterns)

### Committed-record surfaces

A host that already commits artifacts also needs to say **what is still in force**. That is a
different question from "what happened", and it fails in a different way: a list of events read
as a list of decisions makes a retired choice look live, and a failed read rendered as an empty
list makes a broken corpus look like a clean one.

A committed-record surface has five properties, and each one is the answer to a mistake a naive
implementation makes:

1. **A file format with one grammar home.** One committed file, one record or one refusal. The
   parser validates shape only; identity is a declared id, never the path.
2. **Status decides what is in force.** A `status` field on the record, filtered before anything
   is listed. Cross-record edges (`supersedes`) are evidence, not mechanism, because a record
   read from a commit carries no guarantee about the writer that produced it. A reader that
   instead resolves edges inherits the writer's bugs.
3. **Four disjoint states, from one precedence function:** `unreadable`, `empty`, `refused`,
   `populated`. "Nothing could be read" and "nothing is recorded" are different answers, and a
   `0` rendered over a failed read is the false-absence bug.
4. **Refusals above the list, each with a door.** A defect names its files, field, value and the
   action that clears it. A refusal with no door is a dead end with a good error message.
5. **Commit-addressed reads, no cache.** Read at a named commit — the live workspace HEAD when it
   resolves, the recorded commit otherwise — and re-read on open. Reopening is the refresh; a
   cache is a second answer to "what is current".

Also worth naming upstream: the read is one shared, strictness-flagged subprocess runner (never a
per-surface runner), the corpus is path-scoped so a host's own state directory can never be read
as a corpus, and the section mounts closed with a summary that carries the count only when the
read succeeded.

## Why it belongs upstream

The pattern is host-portable and already implemented once (this plugin, card `g89gtmwt`). The
failure it prevents — asserting a retired decision as live, or a failed read as an empty one — is
not specific to this host; any agent IDE with committed artifacts will grow this surface
eventually, and the second implementation should not rediscover the four-state rule.
