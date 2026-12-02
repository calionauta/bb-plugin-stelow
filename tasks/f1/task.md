# Fixture f1 — parseKey

Add `lib/fixture-parse.mjs` to the repository with one default-less named export:

```js
export function parseKey(input) -> { scope: string, name: string }
```

Rules:

- input shape `"scope:name"`, both halves non-empty
- scope is lowercased, name keeps its case
- surrounding whitespace on either half is trimmed
- a missing colon, an empty half, or a non-string argument throws `TypeError`
  with a message that names the offending input
- no other exports; no default export

Add `tests/fixture-parse.test.mjs` using `node:test` and `node:assert/strict`
covering: the happy path, the lowercasing rule, both halves trimmed, and the
three rejection cases.

Do not touch any other file. Do not add dependencies.
