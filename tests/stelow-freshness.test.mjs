// The freshness check exists because the pin cannot fail on its own: upstream
// deleted the file it vendors, so a stale pin looks exactly like a current one.
// Its comparison is the whole judgement, so it is tested without the network.
import assert from "node:assert/strict";
import { compare } from "../scripts/check-stelow-freshness.mjs";

assert.equal(compare("0.88.12-alpha", "v0.88.13-alpha"), -1, "a later triple is newer");
assert.equal(compare("0.88.13-alpha", "v0.88.13-alpha"), 0, "a v prefix does not change the version");
assert.equal(compare("0.88.13-alpha", "v0.88.12-alpha"), 1, "an earlier triple is older");
assert.equal(compare("0.89.0-alpha", "v0.88.99-alpha"), 1, "minor outranks a larger patch");
assert.equal(compare("0.88.13", "v0.88.13-alpha"), 1, "the release outranks its own pre-release");

console.log("stelow freshness test ok: the pin comparison decides current, lags and the pre-release edge");
