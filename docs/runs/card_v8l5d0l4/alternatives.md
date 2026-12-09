# Interface — no user-facing change this cycle

**Disposition: `existing-interface-no-comparison`.**

This is the shadow cycle. The card's product spec deliberately defers the
visible half of the feature — the collapsed "decided by the agent" row and its
challenge door — until the measurement exists. So there is no interface to
contrast: the ask form, the card, and the board stay exactly as they are.

What a person *will* see differently is a refusal message, not a layout: an ask
that omits its owner, or labels a scope-changing question `flow`, is refused
with both exits named before any form is shown.

```
┌─ bb stelow ask (unchanged) ─────────────────────────────────────────┐
│  Question ...                                                       │
│  [ Option A ]  [ Option B ]                                         │
└─────────────────────────────────────────────────────────────────────┘
        ▲ unchanged this cycle

┌─ pre-call refusal (new text, not a screen) ─────────────────────────┐
│  Refused: this ask carries no owner. Pass --owner                   │
│  product|flow|blocked, or treat an unclassifiable question          │
│  as product.                                                        │
└─────────────────────────────────────────────────────────────────────┘
```

No wireframe work, no new component, no touch-target or keyboard surface is
added. The deferred decided-row owns its own interface contrast when it ships.
