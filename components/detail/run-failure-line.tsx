/**
 * One stopped run's sentence, where the reader is already looking.
 *
 * A run row used to say "Failed" — a label the reader has to interpret, and the
 * reason was one disclosure further down. On card_r1u468bh that was enough for
 * two runs to stop without the page ever saying so in words: a verification run
 * that produced no report, and an audit run somebody cancelled. The person
 * reading it asked the obvious question — "shouldn't they run again?" — and
 * nothing on the card answered it.
 *
 * So the label becomes a sentence, at the row, outside the disclosure: a reader
 * who must open every row to learn that any of them failed is being told nothing.
 * The sentence is chosen in `lib/run-failure.mjs` (one family per kind of stop);
 * this component only decides how a sentence reads.
 *
 * It is deliberately NOT a second retry entry point. The row's retry is the run
 * actions' own `Retry run`, on the same line as this sentence and governed by
 * one tested rule (`runCanRetry`) — a door offered twice is two doors to keep in
 * agreement, and the one the server refuses is the one a reader presses.
 *
 * A resolved failure reads muted: the raw reason is still one disclosure down as
 * evidence, but there is nothing here for the reader to fix.
 */
export function RunFailureLine({ sentence, resolved }: { sentence: string; resolved: boolean }) {
  return (
    <p className={resolved ? "text-xs text-muted-foreground" : "text-xs font-medium text-foreground"}>
      {sentence}
    </p>
  );
}
