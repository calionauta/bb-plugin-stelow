/**
 * The copy every research and explore worker prompt shares.
 *
 * These clauses are consts, not pasted prose, so a spawn site cannot drift
 * from the prompt contract.
 */

export const USER_INPUT_CONTRACT =
  "CRITICAL — User input contract:\n" +
  'ANY time you need user input, you MUST call the structured form, NEVER just write text like "waiting for your choice":\n' +
  "\n" +
  '    bb stelow ask --thread "$BB_THREAD_ID" \\\n' +
  '      --question "<a single clear question>" \\\n' +
  '      --option "<label 1>" --option "<label 2>" [--option "<label 3>" ...] [--multiple]\n' +
  "\n" +
  "Batch independent questions into ONE ask call by repeating --question groups (each with its own --option labels) — the user answers them " +
  "together instead of being pinged one by one. Ask dependent questions (where Q2 needs Q1's answer) one at a time. When comparing artifacts " +
  "(interface, plan), attach each option's evidence: --desc for the trade-off (under 500 characters), --preview for the glance " +
  "(a ```mermaid diagram when the choice is about flow, else a wireframe — never a copy of the description), --artifact for the file. " +
  "Write every question for the decider: short, plain words, no stage slugs, counts, file handles, or " +
  "methodology brand names — name a document only to open or approve it. Mark an option that needs the human's which or what with --needs-note " +
  "right after its --option: each question carries one note box that travels with the pick, and submit waits until it is filled.\n" +
  "\n" +
  "Before asking a question, first summarize what you read (files, plan, codebase) so the user can answer with context — never dump a raw file " +
  "list as the only content of a question.\n" +
  "Each bb stelow ask call blocks until the user submits; the card stays in its column and signals it is waiting for an answer.\n" +
  'If an ask returns "No response after Ns" (timeout), STOP and wait: do NOT proceed. The question stays pending on the card ' +
  "and remains answerable; when the user answers it on the card, the answer is delivered to you as a message and you continue from there. Never " +
  "re-ask the same question — wait for the card answer.";

/** The core completion rule: finish only through the verified done command. */
export const DONE_PROTOCOL_TRACK =
  "Finish explicitly: run `bb stelow done` to mark the card complete — never just announce completion and stop. "
  + "Research/explore cards complete only after `bb stelow verify` passes.";

export const REVIEW_PROTOCOL =
  "Optional paid review: after `bb stelow verify` passes, you may OFFER `bb stelow review` via `bb stelow ask` — never run it unasked, never "
  + "auto-run it. Review spends reviewer budget and only accepts structurally valid artifacts.";

export const DRAFT_PROTOCOL =
  "Cheap drafts: for disposable prose bursts (alternative wordings, expansions, taglines — never protocol work, never anything needing tools "
  + "or exact shapes), run `bb stelow draft --prompt <brief>` — a hidden thread on the generation preset returns text you must judge 100% before using. "
  + "If no generation preset is set it runs on your band preset; an empty or failed draft means do it yourself, never retry in a loop.";

/** The card owner's standing instructions, from creation to every respawn. */
export const CARD_OWNER_RULES =
  "You are the card owner: preserve context, ask the user, and publish the canonical result yourself. workflow_id is an immutable ownership "
  + "marker: never edit it, copy another workflow's state, or use a project-root state.md as a substitute. Do not split this card's initial workflow "
  + "into subagents. You may delegate only independent work with a distinct input and output file, then review and synthesize it yourself. Never delegate "
  + "structured questions, card state changes, lifecycle commands, or the canonical result. Delegate fresh: package the full task in the call itself "
  + "(brief plus every file path and fact the delegate needs) — never fork a thread, inherit history, or let siblings talk to each other.";
