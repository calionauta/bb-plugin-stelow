/**
 * A stable code for a browser-side error.
 *
 * The action log deduplicates by `(kind, outcome, cause, card)`, so a UI error
 * recorded with the constant cause `ui.error` would collapse every distinct
 * browser failure in a ten-minute window into one row — the count would be
 * right and the answer would be gone. The cause therefore carries a short
 * fingerprint of the message, with the volatile parts masked first: an id, a
 * port, a timestamp or an index must not turn one recurring error into a
 * hundred causes.
 *
 * The mask is deliberately small and explained here because it changes what
 * groups together:
 *
 *   digits runs       → `#`   (ids, ports, counts, timestamps)
 *   quoted values     → `_`   (a name interpolated into a sentence)
 *   hex/uuid tokens   → `#`   (request ids)
 *   whitespace        → ` `
 *
 * One number survives the digit mask: a 3-digit code captured in the position
 * that identifies it — right after `status`, `HTTP` or `response code`
 * (`status 500`, `HTTP 404`). A status is what distinguishes two failures, so
 * masking it groups a 500 and a 404 into one cause — the exact merge this file
 * exists to prevent. Every other number is still a count and still masks,
 * including one that shares a message with a status: `status 500 after 250 ms`
 * keeps the 500 and masks the 250, so a different duration does not split the
 * same failure into one cause per occurrence.
 *
 * The fingerprint is FNV-1a over the normalized message, rendered as eight hex
 * characters. It is not a security hash and must not be used as one; it exists
 * so two occurrences of the same failure share a cause and two different
 * failures do not.
 */
const FNV_OFFSET = 0x811c9dc5;
const FNV_PRIME = 0x01000193;

/**
 * Browser messages that are not plugin faults.
 *
 * These two strings are the engine's own layout warnings: they say the observer
 * callback moved something and notifications arrived late, and they carry no
 * component and no bug. Recorded as `ui.error` — the cause the triage guide
 * reads as "browser-side bug" — one of them was written 163 times in 10.6
 * seconds: the only `ui.error` row on record, and the reason a channel whose
 * entries are unactionable stops being read. The match is exact on purpose: a
 * message that merely mentions an observer is still a plugin failure and still
 * reports.
 */
const BENIGN_BROWSER_WARNINGS = [
  /^ResizeObserver loop (?:completed with undelivered notifications|limit exceeded)\.?$/i,
];

/** Whether this message is the browser's own noise rather than a plugin fault. */
export function isBenignClientError(message) {
  const text = String(message ?? "").trim();
  return text.length > 0 && BENIGN_BROWSER_WARNINGS.some((pattern) => pattern.test(text));
}

/**
 * A status code in the position that makes it identity rather than a count.
 *
 * The match captures the code where it sits. Testing the whole message for a
 * status word and then sparing every 3-digit number in it would also spare the
 * durations and row counts that share that message — which splits one failure
 * into a cause per occurrence, the opposite of this module's job.
 */
const STATUS_CODE_SPAN = /\b(?:http|status(?: code)?|response code)\s*[:=]?\s*[1-5]\d{2}\b/g;

/** The text a fingerprint is computed over. Exported so a test can assert the
 * masking without reaching into the hash. */
export function normalizeClientError(message) {
  const text = String(message ?? "")
    .split("\n")[0]
    .trim()
    .toLowerCase();
  if (text.length === 0) return "unknown";
  // Hold the status codes aside under a digit-free sentinel, so the digit mask
  // below cannot eat them and they cannot be confused with the text.
  const codes = [];
  const held = text.replace(STATUS_CODE_SPAN, (span) => {
    if (codes.length >= 26) return span;
    codes.push(span.slice(-3));
    return `${span.slice(0, -3)}\uE000${String.fromCharCode(65 + codes.length - 1)}\uE000`;
  });
  return held
    // Prefixed host ids first: `card_cbnihg4c` is base36, so a digits-only rule
    // leaves the letters behind and one recurring error splits into one cause
    // per card. The prefix is kept — "card_#" still reads as a card — and the
    // suffix is what gets masked.
    .replace(/\b(card|thr|run|msg|evt|act|proj|env|ses|req|qn)_[a-z0-9]{4,}\b/g, "$1_#")
    // A uuid before the generic hex rule, because its dashes would split it.
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, "#")
    .replace(/\b[0-9a-f]{8,}\b/g, "#")
    .replace(/\d+/g, "#")
    .replace(/'[^']*'|"[^"]*"/g, "_")
    .replace(/\s+/g, " ")
    .replace(/\uE000([A-Z])\uE000/g, (_, letter) => codes[letter.charCodeAt(0) - 65])
    .slice(0, 160)
    || "unknown";
}

/** `ui.error.<surface>.<8 hex>`, always a valid action-log cause. */
export function clientErrorCause(surface, message) {
  const scope = String(surface ?? "app")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24) || "app";
  return `ui.error.${scope}.${fingerprint(normalizeClientError(message))}`;
}

function fingerprint(text) {
  let hash = FNV_OFFSET;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, FNV_PRIME) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}
