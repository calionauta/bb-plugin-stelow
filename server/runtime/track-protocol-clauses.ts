/**
 * The protocol clauses a Research or Explore worker prompt carries.
 *
 * Track cards have no stage graph and no gates, so their prompt carries only
 * the ownership, completion, review, draft and user-input rules they need.
 * `DONE_PROTOCOL_TRACK` is shared by both active tracks: finish with
 * `bb stelow done` once `verify` passes.
 */
import {
  CARD_OWNER_RULES,
  DONE_PROTOCOL_TRACK,
  DRAFT_PROTOCOL,
  REVIEW_PROTOCOL,
  USER_INPUT_CONTRACT,
} from "./plugin-protocols.js";

export const TRACK_PROTOCOL_CLAUSES = {
  cardOwnerRules: CARD_OWNER_RULES,
  doneProtocolTrack: DONE_PROTOCOL_TRACK,
  reviewProtocol: REVIEW_PROTOCOL,
  draftProtocol: DRAFT_PROTOCOL,
  userInputContract: USER_INPUT_CONTRACT,
} as const;
