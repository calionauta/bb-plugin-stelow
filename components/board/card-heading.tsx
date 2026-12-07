import { Children, type ReactNode } from "react";
import { cardTitle } from "../../lib/card-naming.mjs";

/**
 * The three fields the heading reads, declared here rather than imported from
 * the tile that renders it: importing the tile's own type would make the two
 * modules depend on each other. `AskDoorCard` in
 * `components/detail/card-ask-body.tsx` is the same decision.
 */
export type CardHeadingItem = {
  id: string;
  displayName: string;
  name: string;
  prompt: string;
};

/**
 * The tile's one heading: the card's title, or the honest absence of one.
 *
 * A card the naming pass never named still carries a title-shaped
 * `displayName` — the first eight words of its description — and printing it in
 * a title's typography claimed something the card cannot back. The value stays
 * one door away, in the description; what changes is the claim. `cardTitle` is
 * the one decision, and the detail hero asks the same one.
 */
export function CardHeading({ card, status }: { card: CardHeadingItem; status: ReactNode }) {
  const title = cardTitle(card);
  const statusItems = Children.toArray(status);
  const tone = title.absent ? "font-normal text-muted-foreground" : "font-semibold text-foreground";
  return (
    <header className="min-w-0 space-y-1.5">
      <h3
        className={`line-clamp-3 min-w-0 break-words text-sm leading-5 ${tone}`}
        title={title.absent ? "The naming pass has not titled this card yet — open it to read the description." : undefined}
      >{title.text}</h3>
      {statusItems.length ? <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">{statusItems}</div> : null}
    </header>
  );
}
