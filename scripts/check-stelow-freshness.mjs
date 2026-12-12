#!/usr/bin/env node
// The vendored copy is frozen at a commit: upstream deleted `scripts/stelow`, so
// nothing breaks when it moves — which is exactly why nobody notices that the
// pin is behind. This asks the one question the pin cannot: is there a newer
// calionauta/stelow release than the one recorded here?
//
// exit 0  pin is current
// exit 10 pin lags (the workflow opens an issue)
// exit 1  the answer is unknown, which is not the same as "current"
import { readFileSync } from "node:fs";

const REPO = "calionauta/stelow";

export function compare(left, right) {
  // shortcut: numeric triples only, because every stelow release is 0.x.y-alpha
  // and a pre-release ordering rule would need a semver dependency. Upgrade when
  // a release is not a plain triple or a suffix decides the order.
  const parse = (version) => version.replace(/^v/, "").split("-")[0].split(".").map(Number);
  const a = parse(left);
  const b = parse(right);
  for (let i = 0; i < 3; i += 1) {
    if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) < (b[i] ?? 0) ? -1 : 1;
  }
  const suffix = (version) => (version.includes("-") ? 0 : 1);
  return suffix(left) === suffix(right) ? 0 : suffix(left) < suffix(right) ? -1 : 1;
}

export async function latestUpstream(repo = REPO, fetchImpl = fetch) {
  const response = await fetchImpl(`https://api.github.com/repos/${repo}/releases/latest`, {
    headers: { accept: "application/vnd.github+json", "user-agent": "bb-plugin-stelow-freshness" },
  });
  if (!response.ok) throw new Error(`${repo}: GitHub answered ${response.status}`);
  const body = await response.json();
  if (typeof body.tag_name !== "string") throw new Error(`${repo}: latest release has no tag_name`);
  return body.tag_name;
}

async function main() {
  const flag = process.argv.indexOf("--upstream");
  const pinned = JSON.parse(readFileSync(new URL("../data/stelow-source.json", import.meta.url), "utf8"));
  const upstream = flag > 0 ? process.argv[flag + 1] : await latestUpstream();
  if (compare(pinned.version, upstream) < 0) {
    console.log(`pin lags: vendored ${pinned.version}, upstream ${upstream}`);
    return 10;
  }
  console.log(`pin current: vendored ${pinned.version}, upstream ${upstream}`);
  return 0;
}

if (process.argv[1] && process.argv[1].endsWith("check-stelow-freshness.mjs")) {
  main().then((code) => process.exit(code), (error) => {
    console.error(`freshness unknown: ${error.message}`);
    process.exit(1);
  });
}
