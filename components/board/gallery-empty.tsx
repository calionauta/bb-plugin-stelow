import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

/**
 * The empty Bucket, composed instead of announced.
 *
 * It keeps the empty-state vocabulary the removed Build board introduced rather
 * than adding a `ui/empty-state.tsx`: the third site that agrees is what makes
 * that extraction a mechanical move later instead of a redesign now.
 *
 * The action is optional by design. The same dialog serves hill piles, which cannot
 * create a card where they stand, and the copy mounted inside the composer, where
 * "open the composer" would open the dialog it is already in. No prop, no button.
 */
export function GalleryEmpty({ text, action }: {
  text: string;
  action?: { label: string; run: () => void };
}) {
  return (
    <section
      data-gallery-empty
      className="rounded-md border border-dashed bg-muted/30 p-6 text-center"
    >
      <Icon
        name="PackageReceive"
        className="mx-auto h-6 w-6 text-muted-foreground"
        aria-hidden
      />
      <h2 className="mt-3 text-sm font-semibold text-foreground">Nothing here yet</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground">{text}</p>
      {action ? (
        <Button className="mt-4 min-h-11 cursor-pointer" onClick={action.run}>
          <Icon name="Plus" className="h-4 w-4" aria-hidden />
          {action.label}
        </Button>
      ) : null}
    </section>
  );
}
