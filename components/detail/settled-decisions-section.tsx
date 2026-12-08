import { useCallback, useEffect, useRef, useState } from "react";
import { useRpc } from "@get-bb/plugin-sdk/app";
import type { rpcContract } from "../../server";
import { DisclosureSection } from "../disclosure";
import { Button } from "../ui/button";
import { TEXT_BODY, TEXT_META } from "../../lib/design-tokens";
import {
  SETTLED_UNREADABLE_COPY,
  settledCounts,
  settledEmptyCopy,
  settledHintText,
  settledRefusalSuffix,
  settledSubtitle,
  shortSha,
} from "../../lib/settled-decisions-presentation.mjs";

const RECEIPTS_NOTE = "Decision receipts counted elsewhere on this card are a different set.";

// The settled decisions of a build card.
//
// A closed section, fed by its own RPC, listing only committed records at the
// commit they were read from. It never blocks the card behind it, which is why
// it is a section and not a modal. Its one non-negotiable is that the reader can
// see WHERE each decision came from: the commit is on the row, never behind a
// click, and the subtitle states the commit the whole set was read at.
//
// A project whose commit carries no record gets no section at all: "0 settled"
// over "No settled decision is committed for this project" over a two-line note
// about what a branch view omits was one absence, said three times, with nothing
// the reader could act on. An all-retired corpus still renders — its files exist,
// and "0 settled · 1 retired" is a fact about them, not about emptiness.
//
// That guard runs AFTER the first paint, on purpose. The section has to be in the
// tree before the read lands, because the closed summary's count lives in a live
// region and a region created together with its text is not announced
// (settled-decisions-a11y.test.mjs, "the live region exists before its text
// arrives"). The price is a sub-second flash of "Settled decisions / Reading the
// committed records…" on a project that turns out to have none; the alternative
// trades an announcement every card gets for a shift nobody can act on, so the
// flash stays, named here rather than discovered later.
//
// Two sentences are therefore a FLOOR, not live copy: `settledEmptyCopy`'s
// "nothing is committed" branch and the body's matching `docs/settled/` line can
// no longer reach a screen, because that is exactly the read this component now
// declines to draw. They stay because the presentation module is pure and total
// over its input; a reader finding them should not assume a renderer.

export type SettledRefusal = {
  kind: "record" | "file" | "corpus";
  files: string[];
  field: string | null;
  value: string | null;
  reason: string;
  door: string;
};

export type SettledRow = {
  id: string;
  title: string;
  author: string;
  date: string;
  path: string;
  head: string;
  supersedes: string[];
};

export type SettledRead =
  | { state: "unreadable"; cause: string; head: string | null; recordedHead: string | null; source?: "workspace" | "recorded" }
  | { state: "empty"; head: string; recordedHead: string | null; retired: number; source?: "workspace" | "recorded" }
  | { state: "refused"; head: string; recordedHead: string | null; refusals: SettledRefusal[]; retired: number; source?: "workspace" | "recorded" }
  | {
      state: "populated";
      head: string;
      recordedHead: string | null;
      records: SettledRow[];
      refusals: SettledRefusal[];
      remaining: number;
      retired: number;
      oldestDate?: string;
      truncated?: boolean;
      listedPaths?: number;
      source?: "workspace" | "recorded";
    };

function RefusalRow({ refusal }: { refusal: SettledRefusal }) {
  const target = refusal.field
    ? `${refusal.files.join(", ")} · ${refusal.field}${refusal.value ? ` = ${refusal.value}` : ""}`
    : refusal.files.join(", ");
  return (
    <li className="rounded-md border border-amber-500/40 bg-amber-500/10 px-2 py-1.5">
      <p className={`${TEXT_META} font-medium uppercase tracking-wide text-amber-700 dark:text-amber-300`}>
        {refusal.kind} refusal
      </p>
      <p className={`${TEXT_BODY} font-medium`}>{refusal.reason}</p>
      <p className={`${TEXT_META} font-mono break-words`}>{target}</p>
      <p className={TEXT_META}>{refusal.door}</p>
    </li>
  );
}

function DecisionRow({ row }: { row: SettledRow }) {
  const [sourceOpen, setSourceOpen] = useState(false);
  return (
    <li className="rounded-md border px-2 py-1.5">
      <p className={`${TEXT_BODY} font-medium`}>{row.title}</p>
      <div className="flex flex-wrap items-center gap-x-2">
        <p className={`${TEXT_META} font-mono break-words`}>
          {row.author} · {row.date} · {shortSha(row.head)}
        </p>
        <Button
          type="button"
          variant="link"
          size="sm"
          onClick={() => setSourceOpen((open) => !open)}
          aria-expanded={sourceOpen}
          aria-label={sourceOpen ? `Hide source for ${row.title}` : `Source for ${row.title}`}
          className="min-h-11 px-0 text-foreground"
        >
          {sourceOpen ? "Hide source" : "Source"}
        </Button>
      </div>
      {sourceOpen ? (
        <p className={`${TEXT_META} font-mono break-words`}>
          {row.id} · {row.path}
        </p>
      ) : null}
    </li>
  );
}

// The count comes from the presentation module (one owner for the sentence),
// inside a live region that exists from the first paint: a region created
// together with its text is not announced by most screen readers, so the empty
// region has to be there before the read lands. Only the refusal suffix wears
// the refusal tone — tinting the healthy count would make every corpus look
// broken.
function summaryHint(read: SettledRead | null) {
  if (!settledCounts(read)) return <span aria-live="polite" />;
  const suffix = settledRefusalSuffix(read);
  return (
    <span aria-live="polite">
      {settledHintText(read)}
      {suffix ? <span className="text-amber-700 dark:text-amber-300">{suffix}</span> : null}
    </span>
  );
}

/** The read, and the only refresh this section promises: reopening it. */
function useSettledRead(cardId: string) {
  const rpc = useRpc<typeof rpcContract>();
  const [read, setRead] = useState<SettledRead | null>(null);
  const [open, setOpen] = useState(false);

  // One read per open, no cache: reopening is the refresh, which is the only
  // refresh this section has and the only one it promises.
  // A stale read must never win: the mount read and an open read can overlap,
  // and the older answer landing last would relabel the section with a commit
  // the reader is no longer looking at.
  const latest = useRef(0);
  const load = useCallback(async () => {
    const request = latest.current + 1;
    latest.current = request;
    let next: SettledRead;
    try {
      next = (await rpc.call("settledDecisions", { cardId })) as SettledRead;
    } catch {
      next = { state: "unreadable", cause: "exec-failed", head: null, recordedHead: null };
    }
    if (latest.current === request) setRead(next);
  }, [cardId, rpc]);

  // Mount reads once so the closed hint can carry a count (AC-15). Every
  // transition to open reads again (AC-14): reopening is the refresh, and a
  // redundant toggle notification re-renders without re-reading because the
  // state value does not change.
  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (open) void load();
  }, [open, load]);

  return { read, open, setOpen };
}

export function SettledDecisionsSection({ cardId }: { cardId: string }) {
  const { read, open, setOpen } = useSettledRead(cardId);

  // Nothing to read, nothing retired: no section to read it in.
  if (read?.state === "empty" && read.retired === 0) return null;

  return (
    <DisclosureSection
      title="Settled decisions"
      hint={summaryHint(read)}
      subtitle={settledSubtitle(read)}
      open={open}
      wrap
      onToggle={setOpen}
    >
      <SettledDecisionsBody read={read} />
    </DisclosureSection>
  );
}

function RefusalList({ refusals }: { refusals: SettledRefusal[] }) {
  if (refusals.length === 0) return null;
  return (
    <ul className="space-y-1">
      {refusals.map((refusal, index) => (
        <RefusalRow key={`${refusal.kind}-${refusal.files.join("-")}-${index}`} refusal={refusal} />
      ))}
    </ul>
  );
}

function PopulatedBody({ read }: { read: Extract<SettledRead, { state: "populated" | "refused" }> }) {
  const rows = read.state === "populated" ? read.records : [];
  return (
    <div className="space-y-2">
      <RefusalList refusals={read.refusals} />
      {read.state === "refused" ? (
        <p className={TEXT_BODY}>
          No committed record is in force: the ones above were refused
          {read.retired > 0
            ? `, and ${read.retired} more ${read.retired === 1 ? "is" : "are"} retired`
            : ""}
          . Each refusal above names its own fix.
        </p>
      ) : (
        <ul className="space-y-1">
          {rows.map((row) => (
            <DecisionRow key={`${row.id}-${row.path}`} row={row} />
          ))}
        </ul>
      )}
      {read.state === "populated" && read.remaining > 0 ? (
        <p className={TEXT_META}>
          {read.remaining} more in docs/settled — this section shows the newest {rows.length}
          {read.truncated ? ", reading the first 100 files only" : ""}.
        </p>
      ) : null}
    </div>
  );
}

export function SettledDecisionsBody({ read }: { read: SettledRead | null }) {
  if (!read) return <p className={TEXT_META}>Reading the committed records…</p>;
  if (read.state === "unreadable") {
    return (
      <div className="space-y-1">
        <p className={TEXT_BODY}>{SETTLED_UNREADABLE_COPY[read.cause] ?? "Reading the record set failed."}</p>
        <p className={TEXT_META}>Close and reopen this section to read again — that is the only retry.</p>
        <p className={TEXT_META}>{RECEIPTS_NOTE}</p>
      </div>
    );
  }
  if (read.state === "empty") {
    // The count decides which of the two facts this is. "Nothing is committed"
    // over a corpus whose records were all retired is the same false absence the
    // unreadable state exists to prevent, so the retired count picks the copy.
    const retiredCopy = read.retired > 0;
    return (
      <div className="space-y-1">
        <p className={TEXT_BODY}>{settledEmptyCopy(read)}</p>
        <p className={TEXT_META}>
          {retiredCopy
            ? "A retired decision keeps its file: docs/settled/ holds the record, and its status is what took it out of force."
            : "A settled decision is a committed file under docs/settled/. This view reads committed files only."}
        </p>
        <p className={TEXT_META}>{RECEIPTS_NOTE}</p>
      </div>
    );
  }
  return <PopulatedBody read={read} />;
}

