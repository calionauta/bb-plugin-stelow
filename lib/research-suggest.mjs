/**
 * "Let Stelow choose": a deterministic shortlist over the strategy catalog,
 * and the rule that turns a Decision API answer into a selection.
 *
 * Two steps, on purpose. The model never sees fourteen criteria in one prompt
 * (the API's state cap is 8 000 characters and one call may burn 8 s), and a
 * host with no route still gets a usable answer: the shortlist IS the rules
 * path, and the API only re-orders and filters inside it.
 *
 * Pure — no I/O, no network. tests/research-suggest.test.mjs asserts both
 * halves, including every fallback.
 */
import { RESEARCH_STRATEGIES } from "./research-strategies.mjs";

/** How many candidates the Decision API is asked about. */
export const SUGGEST_SHORTLIST_SIZE = 6;
/** Below this many shortlist entries the button is not worth a provider call. */
export const SUGGEST_MIN_SHORTLIST = 2;

const STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "our", "are", "how", "what", "why", "should",
  "could", "would", "which", "when", "into", "from", "about", "need", "want", "make", "does",
]);

function words(text) {
  return String(text ?? "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length >= 3 && !STOPWORDS.has(word));
}

function scoreOf(promptWords, entry) {
  const labelWords = new Set(words(entry.label));
  const idWords = new Set(words(entry.id.replace(/-/g, " ")));
  const keywords = Array.isArray(entry.keywords) ? entry.keywords.map((word) => String(word).toLowerCase()) : [];
  let score = 0;
  for (const word of promptWords) {
    if (labelWords.has(word)) score += 2;
    if (idWords.has(word)) score += 2;
    if (keywords.some((keyword) => keyword.length >= 3 && word.startsWith(keyword))) score += 2;
  }
  return score;
}

/**
 * Ranked candidates for a prompt: only entries with a real signal, capped,
 * and always at least SUGGEST_MIN_SHORTLIST so the button has something to
 * offer. Ties keep catalog order, so the same prompt always answers the same.
 */
export function shortlistStrategies(prompt, strategies = RESEARCH_STRATEGIES, { limit = SUGGEST_SHORTLIST_SIZE } = {}) {
  const catalog = Array.isArray(strategies) ? strategies : [];
  const promptWords = words(prompt);
  const ranked = catalog
    .map((entry, index) => ({ entry, index, score: scoreOf(promptWords, entry) }))
    .filter((row) => row.score > 0)
    .sort((a, b) => (b.score - a.score) || (a.index - b.index))
    .map((row) => row.entry.id);
  if (ranked.length >= Math.min(limit, SUGGEST_MIN_SHORTLIST)) return ranked.slice(0, limit);
  const extra = catalog
    .filter((entry) => !ranked.includes(entry.id))
    .slice(0, Math.max(0, Math.min(limit, SUGGEST_MIN_SHORTLIST) - ranked.length))
    .map((entry) => entry.id);
  return [...ranked, ...extra];
}

/**
 * Turn the API's per-candidate answers into a selection.
 *
 * `answers` is `{ <strategyId>: confidence | null }` — one `noul` question per
 * shortlisted candidate, asked in one call. Confident candidates are picked;
 * unconfident ones are not; the result is truncated to the cap by rank.
 * Any failure or an empty set answers from the shortlist and says so, because
 * a button that fills nothing reads as broken.
 */
export function resolveSuggestion({ answers, shortlist, routeAt = 0.6, cap = 3 } = {}) {
  const candidates = Array.isArray(shortlist) ? shortlist.filter((id) => typeof id === "string") : [];
  const table = answers && typeof answers === "object" ? answers : null;
  const picked = table
    ? candidates.filter((id) => {
        // `noul` answers arrive either bare (fallback callers) or wrapped
        // ({ type: "noul", noul }) as parseDecisionResponse returns them.
        const raw = table[id];
        const value = typeof raw === "number" ? raw
          : raw && typeof raw === "object" && typeof raw.noul === "number" ? raw.noul : null;
        return typeof value === "number" && Number.isFinite(value) && value >= routeAt;
      }).slice(0, cap)
    : [];
  if (picked.length > 0) {
    return { picks: picked, source: "api", reason: "the configured decision route picked these" };
  }
  const fallback = candidates.slice(0, cap);
  return {
    picks: fallback,
    source: "rules",
    reason: table
      ? "no candidate cleared the confidence threshold — used the keyword shortlist"
      : "the decision route was unavailable — used the keyword shortlist",
  };
}
