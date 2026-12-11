export declare type CardMove =
  | { ok: true; move: { type: "status"; status: string } }
  | { ok: false; error: string };
/**
 * `hasWorker` is the only state the policy still reads: it decides the Bucket
 * move, where parking a running card would orphan its worker. The build phase
 * machine that needed `stage`/`stagePhases`/`phaseEntryStages` left with its
 * board, so those parameters are gone rather than kept as accepted-but-ignored.
 */
export declare function resolveCardMove(
  kind: unknown,
  target: unknown,
  state?: { hasWorker?: boolean },
): CardMove;
