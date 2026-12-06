/**
 * Frozen technical acceptance badge mapping (pure, no I/O).
 *
 * Human acceptance (human-receipt lib module) and frozen technical
 * acceptance (test_map / freeze_sha / red_proof) are different facts about
 * the same card. This module owns only the technical side: given one
 * test_map entry, which badge it earns. The row component renders it; the
 * hero places that row beside, never inside, the human receipt.
 *
 * Tones: "red" (frozen + a CERTIFYING red proof — the observed fail before the
 * fix), "missing" (anything else — unfrozen, unmapped, no entry, or a proof
 * that does not certify). A missing entry is not red: an absent freeze is an
 * absent fact, never a failed one — and neither is a passing run, which proves
 * nothing about the failure red-first asks for.
 */

import { isCertifyingRedProof } from "../../lib/audit-verification.mjs";

export function frozenBadgeFor(entry) {
  if (!entry || typeof entry !== "object") return { tone: "missing", glyph: "○", label: "no frozen acceptance" };
  const test = typeof entry.test === "string" ? entry.test.trim() : "";
  if (!test) return { tone: "missing", glyph: "○", label: "unmapped criterion" };
  if (entry.frozen !== true) return { tone: "missing", glyph: "○", label: `unfrozen: ${test}` };
  // ONE reading of a red proof: the gate's own predicate, imported rather than
  // re-spelled. `exit_code: 0` is a PASSING run and certifies nothing, so it
  // can never lock here even when handed a raw snapshot the normaliser did not
  // cover — two readings of one fact is the disagreement this row exists to
  // stop mirroring.
  if (isCertifyingRedProof(entry.redProof)) {
    return { tone: "red", glyph: "●", label: `red: ${test}` };
  }
  return { tone: "missing", glyph: "○", label: `no red_proof: ${test}` };
}

/**
 * Whether the frozen-stale banner applies: the checkout moved since the
 * freeze_sha was recorded. Null/undefined freeze means "no freeze", never
 * "stale" — the row renders nothing instead of warning about a fact it
 * does not hold.
 */
export function isFrozenStale({ freezeSha, currentHeadSha } = {}) {
  if (typeof freezeSha !== "string" || !freezeSha) return false;
  if (typeof currentHeadSha !== "string" || !currentHeadSha) return false;
  return freezeSha !== currentHeadSha;
}
