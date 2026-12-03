---
id: card-design-rules-live-with-their-tests
title: A card design rule lives in AGENTS.md beside the test that enforces it
status: active
author: deploy
date: 2026-09-28
supersedes:
  - card-design-rules-live-in-a-design-doc
---

A UI rule earns its place in `AGENTS.md` only with a named test in the same
commit. Mutation is the check: if removing the test leaves the rule true and
nothing red, the rule was a preference and belongs in review, not in a file that
reads like a contract.

The long-form reasoning stays in the docstring of the test that fails, which is
where a change actually meets it. It never moves back into a second document:
the `DESIGN.md` that held it was measured at ~80% duplicated of those docstrings
and was deleted for being a copy that could drift.
