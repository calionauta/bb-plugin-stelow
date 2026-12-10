# Requirements — cut the documentation sinks

Source: the card request (intent `refactor`) and `plans/spec-tech.md`.

## Deliverables

1. `FEATURES.md` becomes a feature inventory: one entry per feature, the visible
   behaviour, the refusal or limit it states, and the owner path plus the test
   where one exists. Target about 1,000 lines from 4,946.
2. `AGENTS.md` keeps rules only, incident narratives become one line plus a link
   to `docs/release-incidents.md`, and the file is capped at 1,200 words by a test.
3. `ARCHITECTURE.md` exists as one page of one-line decisions in the shape
   `We do X, not Y, because Z.`, each naming the symbol or path that expires it,
   with a read-only check that reports decisions whose named symbol is gone.
4. The four unreferenced `docs/rfc-*.md` files are deleted by hand. No automatic
   unlinked-doc deletion rule is built.
5. Items 1–3 land in one PR carrying before/after `wc -l` and `wc -w` counts.

## Acceptance

- No refusal shape is lost: removed prose is checked against the surviving tests,
  not by reading the diff.
- `FEATURES.md` satisfies its own rule: every user-facing feature it claims
  exists has an entry.
- The `AGENTS.md` cap and the `ARCHITECTURE.md` symbol check are tests, and both
  fail when the file grows past budget or a decision loses its symbol.
- Gates: `npm run lint`, `npm run quality:shape`, `npm run typecheck`, `npm test`.
- Branch, then PR; never push to `master`.

## Non-goals

No `docs/` reorganisation, no filename migration, no ADR process, no CHANGELOG
surgery, no prose restyling. Only the three sinks and the four dead files.
