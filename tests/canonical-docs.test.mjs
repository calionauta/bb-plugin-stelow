// Four guides exist twice: the stelow site owns the user-facing page, this repo
// keeps an operator summary. The plugin copy opens by naming the canonical page,
// which is what keeps the split honest — a summary that does not say where the
// real page is reads as the real page. Any doc added here that has an upstream
// twin belongs in this list; `docs-index` checks the links that do resolve.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const PAGES = ["decision-routing", "github-issues", "native-workflows", "team-playbook"];

for (const page of PAGES) {
  const body = readFileSync(`docs/${page}.md`, "utf8");
  const canonical = `https://calionauta.github.io/stelow/docs/plugin/${page}/`;
  assert.ok(body.includes(canonical), `docs/${page}.md names its canonical page: ${canonical}`);
  assert.match(body, /Operator summary/, `docs/${page}.md says which layer it is`);
}

console.log(`canonical docs ok: ${PAGES.length} operator summaries name the page they summarise`);
