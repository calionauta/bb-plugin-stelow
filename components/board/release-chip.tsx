import { useEffect, useRef, useState, type RefObject } from "react";
import type { useRpc } from "@get-bb/plugin-sdk/app";
import type { rpcContract } from "../../server";
import { NO_TAKEAWAY, summarizeFleet, summarizeRelease } from "../../lib/project-releases.mjs";
import { Button } from "../ui/button";
import { ResponsiveDrawerShell } from "../ui/responsive-drawer-shell";

type ReleaseRpc = ReturnType<typeof useRpc<typeof rpcContract>>;
type ReleaseEntry = Awaited<
  ReturnType<typeof rpcContract.projectReleases.output.parse>
>["entries"][number];

/** Reading, failed, and answered are three states with three different sentences. */
type ReadState =
  | { kind: "reading" }
  | { kind: "failed" }
  | { kind: "ready"; entries: ReleaseEntry[] };

const ABSENCE: Record<string, string> = {
  "no-repo": "Not a repository",
  "no-tags": "No release tags yet",
  "no-record": "No versioned releases",
  "path-missing": "Project path is missing",
  unreadable: "Could not read this project's releases",
};

const DRAWER_TITLE_ID = "release-drawer-title";

/**
 * Projects whose record could not be read at all.
 *
 * Only `unreadable` counts: git could not answer, so the board owes the reader a
 * failure. Every other non-`ok` state is an ANSWER the drawer already names —
 * `no repo`, `path missing`, `no tags`, `no release record` — and counting those
 * here told the reader the read broke on a host where every read succeeded
 * (measured on this host: 6 ok, 4 no-repo, 2 no-tags, 3 path-missing; the old
 * count reported "could not read 7 of 15 projects" on a healthy board).
 *
 * Absence is not a failure. It is also not a release, so it never earns a word
 * of its own in the fleet label: the drawer is where a project's absence is
 * read, project by project.
 */
function unreadableCount(entries: ReleaseEntry[]): number {
  return entries.filter((entry) => entry.state === "unreadable").length;
}

/** The chip's label: the release itself, never a card count. */
function chipLabel(entries: ReleaseEntry[], projectId: string | null): string {
  if (projectId) {
    const one = entries[0];
    if (!one) return "Releases";
    if (one.state !== "ok") return `Releases · ${ABSENCE[one.state] ?? "unavailable"}`;
    return `Releases · ${summarizeRelease(one.releases)}`;
  }
  const readable = entries.filter((entry) => entry.state === "ok");
  const missing = unreadableCount(entries);
  // `hasNothingToShow` keeps this arm unreachable for a fleet that merely has no
  // releases: what reaches it is a fleet nobody could read, which is not the
  // same claim. The distinction is the whole product requirement, so it is made
  // here in words.
  if (readable.length === 0) return `Releases · could not read ${missing} of ${entries.length} projects`;
  const fleet = summarizeFleet(readable);
  return missing > 0
    ? `Releases · ${fleet} · ${missing} without a readable record`
    : `Releases · ${fleet}`;
}

/**
 * A project that answered "nothing recorded" has no release to name, so it gets
 * no chip: an empty chip is a row that says nothing. A read that failed is not
 * this case — it still has something to report, and hiding it would turn a
 * broken read into a quiet board.
 */
function answeredNothing(entry: ReleaseEntry): boolean {
  if (entry.state === "no-tags" || entry.state === "no-record") return true;
  return entry.state === "ok" && entry.releases.length === 0;
}

function hasNothingToShow(state: ReadState, projectId: string | null): boolean {
  if (state.kind !== "ready") return false;
  if (projectId) {
    const one = state.entries[0];
    return one ? answeredNothing(one) : true;
  }
  const shipped = state.entries.some((entry) => entry.state === "ok" && entry.releases.length > 0);
  return !shipped && unreadableCount(state.entries) === 0;
}

function labelFor(state: ReadState, projectId: string | null): string {
  if (state.kind === "reading") return "Releases · reading";
  if (state.kind === "failed") return "Releases · could not read any project";
  return chipLabel(state.entries, projectId);
}

function RowContent({ row, open }: { row: ReleaseEntry["releases"][number]; open: boolean }) {
  const text = row.takeaway ?? NO_TAKEAWAY;
  // Only a row with its own text can hide something behind the clamp; the
  // fixed phrase is one line and never gets an expand affordance.
  const clamp = !open && row.takeaway !== null;
  return (
    <>
      <span className="shrink-0 text-sm font-medium tabular-nums">{row.version}</span>
      <span className="shrink-0 text-sm text-muted-foreground tabular-nums">{row.day}</span>
      <span className={`min-w-0 flex-1 text-sm ${clamp ? "line-clamp-2" : ""}`}>{text}</span>
    </>
  );
}

/**
 * A release row. It toggles when it has a takeaway of its own — the panel is
 * narrow enough that a two-line clamp hides text for any takeaway longer than a
 * short phrase, and a row that clamps without a way to open it is a dead end.
 */
function ReleaseRowView({ row }: { row: ReleaseEntry["releases"][number] }) {
  const [open, setOpen] = useState(false);
  const expandable = row.takeaway !== null;
  return (
    <li className="border-b py-2 last:border-b-0">
      {expandable ? (
        <Button
          type="button"
          variant="ghost"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          className="flex h-auto min-h-11 w-full cursor-pointer items-start justify-start gap-3 whitespace-normal rounded-none px-0 text-left font-normal"
        >
          <RowContent row={row} open={open} />
        </Button>
      ) : (
        <div className="flex min-h-11 items-start gap-3">
          <RowContent row={row} open />
        </div>
      )}
    </li>
  );
}

function ProjectBlock({ entry }: { entry: ReleaseEntry }) {
  if (entry.state !== "ok") {
    return (
      <section className="border-t py-2 first:border-t-0">
        <h3 className="text-sm font-medium">{entry.name}</h3>
        <p className="text-sm text-muted-foreground">{ABSENCE[entry.state] ?? "Unavailable"}</p>
      </section>
    );
  }
  return (
    <section className="border-t py-2 first:border-t-0">
      <h3 className="text-sm font-medium">{entry.name}</h3>
      <ul>
        {entry.releases.map((row, index) => (
          <ReleaseRowView key={`${entry.projectId}-${index}`} row={row} />
        ))}
      </ul>
      {entry.undocumentedCount > 0 ? (
        <p className="text-sm text-muted-foreground">
          {entry.undocumentedCount} of these have no release notes.
        </p>
      ) : null}
      {entry.notesAhead ? (
        <p className="text-sm text-muted-foreground">The notes mention releases newer than the tags.</p>
      ) : null}
    </section>
  );
}

/**
 * The chip's read: one call per mount, per project-filter change, and — only
 * after a failure — per drawer open.
 *
 * Nothing is cached between opens. The card's recorded decision was "no caching
 * in v1", and a read that already succeeded is not re-issued when the drawer
 * opens, because that is the most expensive interaction in the feature. What a
 * successful open costs instead is nothing: the rows it shows were read when the
 * chip mounted.
 *
 * A re-read for the project already on screen keeps its rows visible while the
 * new answer is in flight, so a retry does not flash "reading" over data the
 * reader can already see.
 */
function useProjectReleases(rpc: ReleaseRpc, projectId: string | null, attempt: number): ReadState {
  const [state, setState] = useState<ReadState>({ kind: "reading" });
  const shownFor = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    let cancelled = false;
    if (shownFor.current !== projectId) {
      shownFor.current = projectId;
      setState({ kind: "reading" });
    }
    void rpc
      .call("projectReleases", { projectId })
      .then((result) => {
        if (cancelled) return;
        setState({ kind: "ready", entries: result.entries });
      })
      .catch(() => {
        if (cancelled) return;
        shownFor.current = null;
        setState({ kind: "failed" });
      });
    return () => {
      cancelled = true;
    };
  }, [rpc, projectId, attempt]);
  return state;
}

type ChipButtonProps = {
  label: string;
  open: boolean;
  buttonRef: RefObject<HTMLButtonElement | null>;
  onOpen: () => void;
};

function ChipButton({ label, open, buttonRef, onOpen }: ChipButtonProps) {
  return (
    <div className="px-1">
      <Button
        ref={buttonRef}
        type="button"
        variant="outline"
        onClick={onOpen}
        aria-expanded={open}
        aria-haspopup="dialog"
        // The shared button is nowrap; a fleet label of 42–74 characters must
        // wrap inside the panel instead of widening a 320px viewport.
        className="h-auto min-h-11 max-w-full gap-2 whitespace-normal bg-muted/20 px-3 py-2 text-left text-sm font-medium hover:bg-muted/40"
      >
        {label}
        <span aria-hidden="true">›</span>
      </Button>
    </div>
  );
}

function DrawerHeader({ onClose }: { onClose: () => void }) {
  return (
    <div className="mb-2 flex items-start justify-between gap-2">
      <h2 id={DRAWER_TITLE_ID} className="text-base font-semibold">
        Recent releases
      </h2>
      {/* The drawer has no grab bar on the right edge, so a visible control is
          the only exit a touch reader can see. Escape and the backdrop still
          work for keyboard and pointer. */}
      <Button
        type="button"
        variant="ghost"
        onClick={onClose}
        aria-label="Close recent releases"
        className="min-h-11 shrink-0 px-3 text-sm"
      >
        Close
      </Button>
    </div>
  );
}

/** Readable projects first, then newest-first; nothing is dropped. */
function drawerOrder(entries: ReleaseEntry[]): ReleaseEntry[] {
  const rank = (entry: ReleaseEntry) => (entry.state === "ok" ? 0 : 1);
  return [...entries].sort((a, b) => {
    if (rank(a) !== rank(b)) return rank(a) - rank(b);
    const dayA = a.newest?.day ?? "";
    const dayB = b.newest?.day ?? "";
    if (dayA !== dayB) return dayA < dayB ? 1 : -1;
    return a.name.localeCompare(b.name);
  });
}

/**
 * The drawer body, in ONE live region.
 *
 * The wait and the failure were announced and the answer was not, so a
 * screen-reader user heard "Reading releases…" and then silence. One polite
 * region around every state means the settled content announces itself, and it
 * also announces the change from reading to failed without a second region
 * fighting the first.
 */
function DrawerBody({ state }: { state: ReadState }) {
  return (
    <div role="status" aria-live="polite">
      {drawerContent(state)}
    </div>
  );
}

function drawerContent(state: ReadState) {
  if (state.kind === "reading") {
    return <p className="text-sm text-muted-foreground">Reading releases…</p>;
  }
  if (state.kind === "failed") {
    return (
      <p className="text-sm text-muted-foreground">
        Could not read this host's projects. Close the panel and open it again to retry.
      </p>
    );
  }
  if (state.entries.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No project on this host has a release record to read.
      </p>
    );
  }
  return (
    <>
      {drawerOrder(state.entries).map((entry) => (
        <ProjectBlock key={entry.projectId} entry={entry} />
      ))}
    </>
  );
}

/**
 * The release chip: one fixed-height line on the board, opening a slide-over.
 *
 * Independent of the finished-card strip on purpose — that strip renders
 * nothing when no card has finished, and a project that has shipped but has no
 * finished cards still has releases to show.
 */
export function ReleaseChip({ rpc, projectId }: { rpc: ReleaseRpc; projectId: string | null }) {
  const [attempt, setAttempt] = useState(0);
  const state = useProjectReleases(rpc, projectId, attempt);
  const [open, setOpen] = useState(false);
  const chipRef = useRef<HTMLButtonElement | null>(null);
  if (hasNothingToShow(state, projectId)) return null;
  return (
    <>
      <ChipButton
        label={labelFor(state, projectId)}
        open={open}
        buttonRef={chipRef}
        onOpen={() => {
          // Opening is also the retry, and ONLY the retry: a read that succeeded
          // stays put, because re-issuing it re-runs `git for-each-ref`,
          // `cat-file` and `show` for every project on the host (~60 processes
          // at 15 projects) to learn what the board already knows. The failed
          // sentence points at this door, so only the failed state uses it.
          setOpen(true);
          if (state.kind === "failed") setAttempt((value) => value + 1);
        }}
      />
      <ResponsiveDrawerShell
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) chipRef.current?.focus();
        }}
        side="right"
        labelledBy={DRAWER_TITLE_ID}
        contentClassName="overflow-y-auto p-4"
      >
        <DrawerHeader onClose={() => {
          setOpen(false);
          chipRef.current?.focus();
        }} />
        <DrawerBody state={state} />
      </ResponsiveDrawerShell>
    </>
  );
}
