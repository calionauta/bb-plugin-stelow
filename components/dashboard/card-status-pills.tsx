import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/icon";

export type CardActivity = "idle" | "running" | "awaiting-answer" | "error" | string;

type CardState = {
  status: string;
  activity: CardActivity;
  /** When the host stopped answering this card's state read (see
   * lib/host-read-streak.mjs). Null whenever the host is answering. */
  readMissSince?: number | null;
};

const PILL_CLASS =
  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium";

export function Pill({ children, tone = "bg-muted text-muted-foreground", className = "", title, icon }: {
  children: ReactNode;
  tone?: string;
  className?: string;
  title?: string;
  icon?: ReactNode;
}) {
  return (
    <span title={title} className={`${PILL_CLASS} ${tone} ${className}`}>
      {icon ? <span aria-hidden className="inline-flex">{icon}</span> : null}
      {children}
    </span>
  );
}

// Lightweight tracks reuse the track-tab glyphs (convention over
// configuration): the state chip carries the track, the content chip the
// playbook piece. One map, both tracks, every surface.
const TRACK_ICON: Record<string, IconName> = { research: "Idea", explore: "Target" };
const TAG_ICON: Record<string, IconName> = { research: "Puzzle", explore: "Beaker" };

// Research/Explore state in one place: board position plus the playbook tag.
// Tiles show identity only (tag) — the board section already gives position —
// while open cards add the position pill, which the board cannot show them.
// Tones follow the shared card vocabulary: state uses statusTone, the tag
// stays muted, activity keeps its shared labels.
export function LightweightStatusPills({ card, statusTone, columnLabel, tagLabel, tagTitle, kind }: {
  card: CardState;
  statusTone: (status: string) => string;
  columnLabel: string | null;
  tagLabel: string | null;
  tagTitle: string;
  kind: "research" | "explore";
}) {
  const kindLabel = kind === "research" ? "Research" : "Explore";
  return <>
    {columnLabel ? (
      <Pill
        tone={statusTone(card.status)}
        title={`${kindLabel} status — this card's current board state.`}
        icon={<Icon name={TRACK_ICON[kind] ?? "CircleDashed"} className="size-3" aria-hidden />}
      >
        {columnLabel}
      </Pill>
    ) : null}
    {tagLabel ? (
      <Pill
        title={tagTitle}
        icon={<Icon name={TAG_ICON[kind] ?? "CircleDashed"} className="size-3" aria-hidden />}
      >
        {tagLabel}
      </Pill>
    ) : null}
    {/* The board is where a stale card is noticed at all. Without this chip a
        reader must open every frozen card to learn the host is down. */}
    {card.readMissSince != null ? <ReadMissPill /> : null}
  </>;
}

const ACTIVITY_PILL_CLASS: Record<string, string> = {
  running: "stelow-activity-working",
  "awaiting-answer": "stelow-activity-waiting",
  error: "stelow-activity-error",
  held: "stelow-activity-onhold",
};
const ACTIVITY_GLYPH: Record<string, string> = {
  running: "●",
  "awaiting-answer": "⏳",
  error: "✗",
  held: "⏸",
};
const ACTIVITY_LABEL: Record<string, string> = {
  idle: "Paused",
  running: "Working",
  "awaiting-answer": "Waiting for you",
  error: "Failed",
  held: "Waiting on the host",
};
const ACTIVITY_TITLE: Record<string, string> = {
  running: "Worker is actively working",
  "awaiting-answer": "Waiting for your answer",
  error: "Worker failed. Needs attention.",
  held: "The host has this card's next message queued and has not dispatched it yet. "
    + "The card continues on its own — nothing to do.",
};

// The review request chip. One component for the tile and the list row, so
// the two surfaces cannot invent separate labels for the same request.
export function ReviewChip({ label = "Ready for review" }: { label?: string }) {
  const cls = "rounded-full bg-emerald-500/15 px-2 py-0.5 font-medium text-emerald-700 dark:text-emerald-300";
  return <span title="Open this card to clear it." className={cls}>{label}</span>;
}

// One component owns the transient activity vocabulary everywhere it appears.
// Card summaries choose only the human-waiting state; active work is a live
// border, while compact cards can opt into their activity pill.
export function ActivityPill({ activity, detail }: { activity: CardActivity; detail?: string | null }) {
  const cls = ACTIVITY_PILL_CLASS[activity];
  if (!cls) return null;
  const title = activity === "error" && detail ? `Worker failed: ${detail}` : ACTIVITY_TITLE[activity];
  return <span className={`stelow-activity-pill max-w-full truncate ${cls}`} title={title}>
    <span aria-hidden>{ACTIVITY_GLYPH[activity]}</span>
    {ACTIVITY_LABEL[activity] ?? activity}
  </span>;
}

/**
 * The host has stopped answering this card's state read.
 *
 * It borrows the activity pill's shape and nothing else, on purpose: it is a
 * property of the READ, so it renders beside the activity rather than as one —
 * the card is still showing the activity it was last verified on.
 *
 * Deliberately inert, for the reason `stelow-activity-onhold` is: nothing the
 * reader can do changes this, and a state you cannot act on must not wear the
 * colours of one you should. What it must not be is invisible — a card frozen
 * on a stale projection used to look like a normally idle card. The card's hero
 * carries the sentence; this carries the name.
 */
const READ_MISS_TITLE = "The host has not answered this card's state read. "
  + "What this tile shows is its last verified projection, so it is stale. "
  + "The plugin log names the card once per outage, and the next successful read clears this — nothing to do.";

export function ReadMissPill() {
  return (
    <span
      className="stelow-activity-pill stelow-activity-unreadable max-w-full truncate"
      title={READ_MISS_TITLE}
    >
      <span aria-hidden>⏱</span>
      Host not answering
    </span>
  );
}

/**
 * A card whose worker ran out of work and is waiting for the user.
 *
 * Amber, and it is the ONLY chip a stalled card wears. There used to be a
 * second, `AttentionChip`, rendering beside it with the label "Paused. Resume
 * it." — same predicate, same call to action, same card, two chips. The pair
 * was justified as "attention means a specific known thing is outstanding,
 * pause means the worker simply stopped", which was true of the words and
 * false of the code: both were fed by `cardIsStalled`, so the only state either
 * could ever render was the same one. One of them had to go, and this one
 * survived because it has somewhere to put the sentence: `detail` is the hover
 * text naming both recovery options, which a chip with no `detail` prop cannot
 * carry.
 *
 * The amber CHANNEL still exists and still means "this card wants a person" —
 * it lives on the card's border (`liveBorderClass`), where it was already doing
 * that job. What was redundant was saying it twice on the same row, not having
 * two ways to say it.
 */
export function PausedChip({ label, detail }: { label: string; detail: string }) {
  return (
    <span
      title={detail}
      className="inline-flex items-center gap-1.5 rounded-full bg-zinc-500/15 px-2 py-0.5 text-xs font-medium text-zinc-600 dark:text-zinc-300"
    >
      <span aria-hidden className="size-1.5 rounded-full bg-zinc-500" />
      <span>{label}</span>
    </span>
  );
}

/**
 * A card that has stopped.
 *
 * Red, and it does not pulse: the card's own border already pulses to say
 * something is wrong, and a pulsing chip on a pulsing card reads as one
 * alarm rather than two. This is the label the border could not carry —
 * `card_e3u00eb4` was outlined in amber like a card waiting for an answer,
 * and nothing on the card said otherwise.
 *
 * One chip carries the card's error activity label, so two red chips are
 * structurally impossible on the same card.
 */
export function ErrorChip({ label, detail }: { label: string; detail: string }) {
  return (
    <span
      title={detail}
      className="inline-flex items-center gap-1.5 rounded-full bg-destructive/15 px-2 py-0.5 text-xs font-medium text-destructive"
    >
      <span aria-hidden className="size-1.5 rounded-full bg-destructive" />
      <span>{label}</span>
    </span>
  );
}

/**
 * What a finished card still owes its repository.
 *
 * Amber is the same tone as the pause and host-read channels on purpose: all
 * three mean "this card wants a person", and a reader who learns one tone
 * should not have to learn a second for the same call to action. The
 * difference is in the text, not the colour — the label names the missing
 * step.
 */
export function activityDotTone(card: { needsAttention?: boolean | null; activity?: string | null; status?: string | null }): string {
  if (card.needsAttention) return "bg-amber-500";
  if (card.activity === "error") return "bg-destructive";
  if (card.activity === "running") return "bg-primary";
  if (card.status === "completed") return "bg-emerald-500";
  return "bg-muted-foreground/40";
}

/**
 * The identity chips a card carries wherever it is shown: its board position
 * and its playbook tag. One summary for a board tile and the open card, so the
 * two cannot drift apart.
 */
export function CardStatusPills({ card, statusTone, columnLabel = null, tagLabel = null, tagTitle = "", kind }: {
  card: CardState;
  statusTone: (status: string) => string;
  columnLabel?: string | null;
  tagLabel?: string | null;
  tagTitle?: string;
  kind?: "research" | "explore";
}) {
  const resolvedKind = kind ?? "research";
  return (
    <LightweightStatusPills
      card={card}
      statusTone={statusTone}
      columnLabel={columnLabel}
      tagLabel={tagLabel}
      tagTitle={tagTitle}
      kind={resolvedKind}
    />
  );
}
