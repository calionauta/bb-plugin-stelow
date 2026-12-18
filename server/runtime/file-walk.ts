import { isAbsolute } from "node:path";
import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { array, record, text } from "./values.js";
import { join } from "./root-paths.js";

type FilesApi = BbPluginApi["sdk"]["files"];
type DirEntry = { path: string; directory: boolean };
const MAX_WALK_DEPTH = 4;

async function listDir(files: FilesApi, dir: string): Promise<DirEntry[]> {
  const result = await files.listPaths({ path: dir, includeFiles: true, includeDirectories: true }).catch(() => null);
  return array(record(result).paths).map((entry) => {
    const raw = typeof entry === "string" ? entry : text(record(entry).path);
    if (!raw) return null;
    return { path: isAbsolute(raw) || raw.startsWith(`${dir}/`) ? raw : join(dir, raw), directory: record(entry).kind === "directory" };
  }).filter((entry): entry is DirEntry => entry !== null);
}

function insideDir(dir: string, path: string): boolean { return path.startsWith(`${dir}/`); }

export async function listNestedFiles(files: FilesApi, dir: string, depth = 0): Promise<string[]> {
  if (depth > MAX_WALK_DEPTH) return [];
  const entries = await listDir(files, dir);
  const nested = await Promise.all(entries.filter((e) => e.directory && insideDir(dir, e.path)).map((e) => listNestedFiles(files, e.path, depth + 1)));
  const direct = entries.filter((e) => !e.directory && insideDir(dir, e.path)).map((e) => e.path);
  return [...new Set([...direct, ...nested.flat()])];
}
