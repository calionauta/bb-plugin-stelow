/**
 * ARCHITECTURE.md's expiry mechanism.
 *
 * Every decision names the symbol or path it constrains, and that name is the
 * trigger for deletion: when the symbol is gone, the decision no longer applies.
 * Without this check the sentence "delete the decision" is a hope — nothing
 * notices a symbol that was renamed three commits ago.
 *
 * Deliberately shallow, and honest about it: a path is `existsSync`, an
 * identifier is a word-boundary grep across owned source. An identifier that
 * survives only in a comment or a string still greps green; the check catches
 * deletion and rename, not semantic drift. That limit is the price of a
 * dependency-free check that cannot cry wolf.
 *
 * Read-only. Exported for the test, with a CLI that exits 1 naming every dead
 * name — the same shape as `scripts/check-agents-budget.mjs`.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const REGISTER = "ARCHITECTURE.md";
const SOURCE_ROOTS = ["lib", "server", "components", "hooks", "scripts"];
const SOURCE_EXTENSIONS = new Set([".mjs", ".js", ".cjs", ".ts", ".tsx"]);
const PATH_SHAPE = /\.[a-z0-9]+$/i;

/** The backticked names of every decision line (`- We ...`), in file order. */
export function decisionTokens(text) {
  return text
    .split("\n")
    .filter((line) => line.startsWith("- We "))
    .flatMap((line) => [...line.matchAll(/`([^`]+)`/g)].map((match) => match[1].trim()))
    .filter(Boolean);
}

/** The decision lines themselves, for the shape rule. */
export function decisionLines(text) {
  return text.split("\n").filter((line) => line.startsWith("- We "));
}

/**
 * Decisions that name nothing at all. A decision whose expiry trigger is
 * missing can never expire, so it is the same defect as a dead symbol: the
 * register is only self-cleaning while every line carries a name.
 */
export function namelessDecisions(text) {
  return decisionLines(text).filter((line) => [...line.matchAll(/`([^`]+)`/g)].length === 0);
}

function sourceFiles(root, dirs = SOURCE_ROOTS) {
  const files = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (SOURCE_EXTENSIONS.has(extname(entry.name))) files.push(path);
    }
  };
  for (const dir of dirs) {
    const base = join(root, dir);
    if (existsSync(base)) walk(base);
  }
  return files;
}

/** Every name in the register that no longer resolves. Empty is healthy. */
export function findDeadSymbols(text, { root = ROOT, exists = existsSync, sourceText } = {}) {
  const corpus = sourceText ?? sourceFiles(root).map((file) => readFileSync(file, "utf8")).join("\n");
  const dead = [];
  for (const token of decisionTokens(text)) {
    if (token.includes("/") || PATH_SHAPE.test(token)) {
      if (!exists(join(root, token))) dead.push(token);
      continue;
    }
    const pattern = new RegExp(`\\b${token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`);
    if (!pattern.test(corpus)) dead.push(token);
  }
  return dead;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const text = readFileSync(join(ROOT, REGISTER), "utf8");
  const dead = findDeadSymbols(text);
  const nameless = namelessDecisions(text);
  if (nameless.length > 0) {
    console.error(
      `${REGISTER} has ${nameless.length} decision(s) that name no symbol or path:\n`
      + nameless.map((line) => `  - ${line.slice(0, 120)}`).join("\n")
      + "\nAdd the symbol that expires the decision, or delete it.",
    );
    process.exit(1);
  }
  if (dead.length > 0) {
    console.error(
      `${REGISTER} names ${dead.length} name(s) that no longer exist:\n`
      + dead.map((name) => `  - ${name}`).join("\n")
      + "\nDelete the decision that names it, or rewrite it against the symbol that replaced it.",
    );
    process.exit(1);
  }
  console.log(`architecture register ok: ${decisionLines(text).length} decisions, every name resolves`);
}
