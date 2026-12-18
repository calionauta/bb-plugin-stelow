/**
 * Why a stage row exists, in one closed vocabulary.
 *
 * `stage.entered` derived `stage.advance` for every move, so a card dragged
 * backwards and a card that advanced were one cause — a query for "how often do
 * cards regress?" answered zero, and the direction was only visible in the
 * detail of one row.
 *
 * Lightweight cards carry no stage graph; every non-terminal move is an advance.
 */
export function stageEntryCause(from, to) {
  if (from === null || from === undefined || from === "") return "stage.created";
  if (to === "done") return "stage.completed";
  return "stage.advance";
}
