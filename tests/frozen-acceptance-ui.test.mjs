import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const rowPath = join(root, "components", "detail", "frozen-acceptance-row.tsx");
const heroPath = join(root, "components", "detail", "build-detail-hero.tsx");
const postbuildPath = join(root, "scripts", "postbuild.mjs");

/**
 * Fase 5 UI e sync espelho (red-first).
 *
 * Acceptance-tecnico congelado (test_map / freeze_sha / red_proof) e
 * Accept-humano (card-acceptance receipt) sao fatos diferentes no mesmo card.
 * Esta suite prova a separacao no codigo: a row congelada nunca importa o
 * receipt humano, e o hero carrega as duas em linhas distintas.
 */
test("frozen row exists and never imports the human receipt", () => {
  assert.ok(existsSync(rowPath), "components/detail/frozen-acceptance-row.tsx exists");
  const source = readFileSync(rowPath, "utf8");
  assert.doesNotMatch(source, /card-acceptance/, "frozen row never imports card-acceptance");
  // TEST-FIX (same intent, reachable): the frozen component is itself named
  // FrozenAcceptanceRow, so a bare /AcceptanceRow/ substring also matches its
  // own name and GREEN was unreachable. Pin the actual reuse shapes instead:
  // no import from the human module and no <AcceptanceRow JSX reuse.
  assert.doesNotMatch(source, /from\s*["']\.\/acceptance-row["']/, "frozen row never imports the human row module");
  assert.doesNotMatch(source, /<AcceptanceRow[\s>]/, "frozen row never reuses the human AcceptanceRow element");
});

test("frozen row badges the gate's verdict per test_map and banners frozen-stale", () => {
  const source = readFileSync(rowPath, "utf8");
  assert.match(source, /test_map|testMap/, "badges derive from test_map");
  assert.match(source, /freeze/i, "frozen sha is referenced");
  assert.match(source, /red_proof|redProof/, "red proof is referenced");
  assert.match(source, /childAriaHidden|aria-hidden|sr-only|glyph/i, "the badge carries text, not colour alone");
  assert.match(source, /frozen-stale|stale/i, "stale-freeze banner exists");
  assert.match(source, /role="note"|role="alert"/, "stale banner is exposed to assistive tech");
});

test("frozen badge helper maps test_map entries without inventing state", async () => {
  const module = await import("../components/detail/frozen-acceptance-row.mjs").catch(() => null);
  if (!module || typeof module.frozenBadgeFor !== "function") {
    const source = readFileSync(rowPath, "utf8");
    assert.match(
      source,
      /export function frozenBadgeFor/,
      "pure frozenBadgeFor helper is exported for the badge mapping",
    );
    return;
  }
  assert.equal(module.frozenBadgeFor(null)?.tone, "missing");
  assert.equal(module.frozenBadgeFor({ test: "x", frozen: false })?.tone, "missing");
  // The certifying shapes: an observed fail, matching the gate's predicate.
  assert.equal(
    module.frozenBadgeFor({
      test: "x",
      frozen: true,
      redProof: { failed_command: "npm test", exit_code: 1, output_excerpt: "not ok" },
    })?.tone,
    "red",
  );
  // A PASSING run certifies nothing, so it must not lock — the row reads the
  // gate's own predicate (`isCertifyingRedProof`), never a second reading of
  // `exit_code`. This was green+🔒 here, one commit after the gate learned to
  // refuse `exit_code: 0`; the badge defended the abandoned rule.
  for (const redProof of [
    { failed_command: "npm test", exit_code: 0, output_excerpt: "ok" },
    { failed_command: "npm test", exit_code: 0, output_excerpt: "not ok" },
    "pass",
    "passed",
    "green",
    null,
    undefined,
  ]) {
    assert.equal(
      module.frozenBadgeFor({ test: "x", frozen: true, redProof })?.tone,
      "missing",
      `a proof that does not certify must not lock: ${JSON.stringify(redProof)}`,
    );
  }
});

test("frozen badge helper maps structured red_proof without inventing state", async () => {
  const module = await import("../components/detail/frozen-acceptance-row.mjs");
  assert.equal(typeof module.frozenBadgeFor, "function");
  // red_proof estruturado {failed_command, exit_code, output_excerpt}:
  // only the FAIL certifies (red); a passing run is not a proof and stays
  // missing, the same reading the gate enforces.
  const red = module.frozenBadgeFor({
    test: "node --test tests/frozen-acceptance-ui.test.mjs",
    frozen: true,
    redProof: { failed_command: "node --test tests/frozen-acceptance-ui.test.mjs", exit_code: 1, output_excerpt: "not ok" },
  });
  assert.equal(red?.tone, "red");
  const passing = module.frozenBadgeFor({
    test: "node --test tests/frozen-acceptance-ui.test.mjs",
    frozen: true,
    redProof: { failed_command: "node --test tests/frozen-acceptance-ui.test.mjs", exit_code: 0, output_excerpt: "ok" },
  });
  assert.equal(passing?.tone, "missing", "a PASSING run certifies nothing and must not lock");
  // Sem red_proof continua missing — ausencia de freeze nunca e red.
  assert.equal(module.frozenBadgeFor({ test: "x", frozen: true, redProof: null })?.tone, "missing");
  assert.equal(typeof module.isFrozenStale, "function");
  assert.equal(module.isFrozenStale({ freezeSha: "abc123", currentHeadSha: "abc123" }), false);
  assert.equal(module.isFrozenStale({ freezeSha: "abc123", currentHeadSha: "def456" }), true);
  assert.equal(module.isFrozenStale({ freezeSha: null, currentHeadSha: "def456" }), false);
});

test("build hero renders the frozen row beside, never inside, the human receipt", () => {
  const source = readFileSync(heroPath, "utf8");
  assert.match(source, /FrozenAcceptanceRow/, "hero imports the frozen row");
  assert.match(source, /from "\.\/frozen-acceptance-row"/, "hero imports from the frozen module");
  assert.match(source, /AcceptanceRow/, "human receipt stays rendered");
});

test("postbuild proves the mirror: dist/skills grep for freeze", () => {
  const source = readFileSync(postbuildPath, "utf8");
  assert.match(source, /dist.*skills|skills.*dist/, "postbuild touches dist/skills");
  assert.match(source, /freeze/i, "postbuild greps the shipped mirror for the freeze marker");
});
