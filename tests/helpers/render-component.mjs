/**
 * Render a .tsx component to a plain tree, with no DOM, no bundler and no
 * runtime React.
 *
 * `ts.transpileModule` compiles the JSX and `createElement` is the only React
 * the output needs. This is the precedent `tests/preset-execution-picker.test.mjs`
 * established, extracted here so a structural claim about markup can be asked
 * OF the markup rather than of the source text that produced it.
 *
 * The reason it matters: a regex can be satisfied by an edit that changes what
 * the component does. A tree cannot. Every guard that had to be written as a
 * source grep because there was no other way to ask the question now asks it
 * here, and the mutation it refuses is one a human could make in ten seconds.
 */

import { readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

// This helper lives one level down from the repository root, so the root is
// resolved from here rather than assumed.
export const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

const React = {
  createElement: (type, props, ...children) => ({ type, props: props ?? {}, children }),
  Fragment: "fragment",
};

/** The real file a relative specifier names, or null when there is none. */
function modulePath(fromFile, specifier) {
  if (!specifier.startsWith("./") && !specifier.startsWith("../")) return null;
  const base = join(dirname(fromFile), specifier);
  for (const suffix of ["", ".tsx", ".ts", ".mjs", ".js"]) {
    try {
      if (statSync(base + suffix).isFile()) return base + suffix;
    } catch {
      // Not this suffix; try the next.
    }
  }
  return null;
}

/**
 * Compile one module and its siblings, sharing a per-load cache so a cycle sees
 * the same exports object CommonJS would give it.
 */
function loadModule(filePath, stubs, modules) {
  if (modules.has(filePath)) return modules.get(filePath);
  const module = { exports: {} };
  modules.set(filePath, module.exports);
  const compiled = ts.transpileModule(readFileSync(filePath, "utf8"), {
    compilerOptions: {
      jsx: ts.JsxEmit.React,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const requireFrom = (specifier) => {
    if (specifier in stubs) return stubs[specifier];
    // A sibling the test did not stub is the real file. A component that grows a
    // small child of its own should not force every caller to stub it — and a
    // stub that re-spelled the child's markup would assert nothing about it.
    const sibling = modulePath(filePath, specifier);
    if (sibling) return loadModule(sibling, stubs, modules);
    throw new Error(`Unexpected import: ${specifier}`);
  };
  new Function("exports", "require", "module", "React", compiled)(
    module.exports,
    requireFrom,
    module,
    React,
  );
  return module.exports;
}

/**
 * Compile one component out of a .tsx file and return it as a plain function.
 *
 * `stubs` maps a module specifier to what `require` should hand back, so a test
 * can substitute a dependency (a Pill, the shared logic module) without dragging
 * in its real import graph. A relative import that is not stubbed loads the real
 * sibling file; a bare one that is not stubbed throws, because a missing stub
 * there is a broken test rather than a green one.
 */
export function loadComponent(relativePath, exportName, stubs) {
  const exports = loadModule(join(root, relativePath), stubs, new Map());
  const component = exports[exportName];
  if (typeof component !== "function") {
    throw new Error(`${relativePath} exports no component named ${exportName}`);
  }
  return component;
}

/**
 * Depth-first over a rendered tree, rendering components as it goes. A JSX
 * element holds its type as an unevaluated function, so without this a `<Pill>`
 * stays an opaque node and no claim about it can be asked.
 */
export function walk(node, visit, depth = 0) {
  // JSX children nest as arrays, so a list of rows sits one array deep. Walking
  // the array as a node would visit it (it has no `type`) and then look for
  // `children` on it, which arrays do not have — every row inside a mapped list
  // was invisible to every lookup built on this.
  if (Array.isArray(node)) {
    for (const child of node) walk(child, visit, depth);
    return;
  }
  if (!node || typeof node !== "object" || depth > 20) return;
  if (typeof node.type === "function") {
    walk(node.type(node.props ?? {}, ...(node.children ?? [])), visit, depth + 1);
    return;
  }
  visit(node);
  for (const child of node.children ?? []) walk(child, visit, depth + 1);
}

export function findElementByType(node, type) {
  let found = null;
  walk(node, (current) => {
    if (!found && current.type === type) found = current;
  });
  return found;
}

export function findElementByClass(node, className) {
  let found = null;
  walk(node, (current) => {
    const value = current.props?.className;
    if (!found && typeof value === "string" && value.split(/\s+/).includes(className)) {
      found = current;
    }
  });
  return found;
}

/** The classes on a node, as a set-friendly array. */
export function classesOf(node) {
  const value = node?.props?.className;
  return typeof value === "string" ? value.split(/\s+/) : [];
}

/**
 * Render a JSX tree the way React does: children reach a component through its
 * props. `walk` calls a component with children as positional arguments, which
 * a component that destructures `children` from props never sees — this is the
 * variant that resolves children first, so the output is the tree a reader
 * would actually get.
 */
export function renderTree(node) {
  if (Array.isArray(node)) return node.map(renderTree);
  if (node === null || node === undefined || typeof node !== "object") return node;
  const children = (node.children ?? []).map(renderTree);
  if (typeof node.type === "function") {
    return renderTree(node.type({ ...node.props, children }));
  }
  return { type: node.type, props: node.props ?? {}, children };
}

/** Every string a rendered tree carries, joined for a single-text search. */
export function treeText(node) {
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(treeText).join(" ");
  if (!node || typeof node !== "object") return "";
  return (node.children ?? []).map(treeText).join(" ");
}
