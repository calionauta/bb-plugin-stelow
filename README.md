# Stelow for bb

Visualize and control [Stelow](https://github.com/calionauta/stelow) workflows inside bb. Created by the original [author of Stelow](https://github.com/calionauta).

Stelow is the product-strategy partner in bb: the **Research** board turns a
question into ranked opportunities with a strategy playbook, and the **Explore**
board runs one technique on an idea, plan, interface or codebase and returns a
focused decision artifact. It stops at the decision — no build pipeline.

> [!TIP]
> Install now: [https://getbb.app/marketplace/stelow](https://getbb.app/marketplace/stelow)

## Research strategies

Choose up to three strategies per card; rounds run in order and the last round
writes the cross-strategy summary. Or let Stelow choose.

| Strategy | What it does |
| --- | --- |
| **Business models** | Cost and revenue model triggers to adapt and experiment. |
| **Evolutionary strategy** | Adaptability, optionality, and experimentation beyond fixed roadmaps. |
| **Jobs to be done** | Segmentation, job map, desired outcomes, emotional and social jobs. |
| **Launch promotions** | MAGIC launch offers: loss leader, gift cards, irresistible freebies. |
| **Market analysis** | PESTLE, foresight, Delphi, and Wardley maps on a market or niche. |
| **Marketplace playbook** | Supply/demand tactics for stimulating marketplaces. |
| **Open source strategy** | Value delivery by giving up control; models and moats. |
| **Opportunity mapping** | Ranked solutions for a problem, from ranked opportunities to bets. |
| **Paywall & onboarding** | Consumer-app monetization funnel, from paywall to trial policy. |
| **Pricing** | Exchange bases, consumption control, and value perception. |
| **Product ads** | Awareness-stage ad categories on the transtheoretical model. |
| **Product discovery** | Short-cycle validation: idea, early adopters, MVP, first sale. |
| **Product health** | Success signals in tension with counterbalance signals. |
| **Trust building** | Perception pillars and guarantees that materialize trust. |

## Explore techniques

Run one technique per exploration on its own — no pipeline, no board sequence.
Each returns the focused artifact it names.

| Technique | What it does |
| --- | --- |
| **Shape Up proposal** | Turn an idea into a shaped proposal with IN/OUT scope, appetite, and risk — before any planning. |
| **Interaction alternatives** | Diverge: 1 to 5 independent interaction directions from distinct archetypes, each with its own wireframe and trade-offs, plus an optional hybrid — no pick. |
| **Interaction contrast** | Decide: sketch or challenge 2 to 4 genuinely opposing interaction directions against fixed constraints, preserve the decision-maker reaction, then record the pick. |
| **Architecture alternatives** | Diverge: 2 to 5 independent construction directions with explicit trade-offs and distinct structural sketches — no commitment, no code. |
| **Architecture contrast** | Decide: contrast genuinely opposing construction directions against preserved invariants and missing evidence, then record the pick. |
| **Product plan critique** | Review an existing product plan or proposal: gaps, risks, assumptions, and questions to resolve. |
| **Tech plan + scopes** | Generate a technical plan with typed, dependency-sequenced scopes from a document you already have. |
| **Scope Map** | Break a proposal into coherent delivery scopes with explicit boundaries, dependencies, and open decisions. |
| **Codebase critique** | Structural review of a codebase: architecture, coupling, hotspots, and maintenance risk. |
| **UX critique** | Evaluate an interface or live URL against heuristics, accessibility, and visual hierarchy. |
| **Testing strategy** | AI-aware testing plan with security gates and risk-based coverage targets for a feature or repo. |
| **Execution critique** | Post-implementation gap check: verify scope completion and surface what is missing. |

## The board

- **Inbox** — work that needs your decision or recovery; blocking questions
  arrive as structured forms you can answer in the form, the thread or the card.
- **Research** — Bucket/Doing/Done cards with their strategy chips and live
  status. A finished card shows the research summary, ranked opportunities and
  every round artifact, newest first.
- **Explore** — one technique per card. Scope Map renders as a typed diagram in
  the artifact viewer, straight from the data block in the artifact file.
- **Agent Presets** — one preset per track band (provider, model, reasoning,
  permissions), or pin a different preset per card.
- **Source of truth** — `stelow.json` and `.stelow/` stay in your workspace; the
  board reads them and never replaces them.

## Docs (single source of truth)

The manual lives on the Stelow site, not here:

- [Overview + getting started](https://calionauta.github.io/stelow/docs/)
- [What the plugin adds](https://calionauta.github.io/stelow/docs/plugin/what-plugin-adds/) (core vs plugin)
- [Install on bb](https://calionauta.github.io/stelow/docs/plugin/install-bb/)
- [Board and inbox](https://calionauta.github.io/stelow/docs/plugin/board-and-inbox/) ·
  [Agent presets](https://calionauta.github.io/stelow/docs/plugin/agent-presets/) ·
  [Automation rules](https://calionauta.github.io/stelow/docs/plugin/automation-rules/) ·
  [GitHub issues](https://calionauta.github.io/stelow/docs/plugin/github-issues/) ·
  [Team playbook](https://calionauta.github.io/stelow/docs/plugin/team-playbook/) (experimental)

## Requirements

1. bb desktop ≥ 0.43 ([getbb.app](https://getbb.app)).
2. A bb project backed by a local workspace source, or no project for
   document-only exploratory work.
3. Stelow skills: **bundled with the plugin** (shipped in `skills/`), no
   separate install step.

## Install

Marketplace (Extensions → Plugins → Stelow), or:

```bash
bb plugin install "git:https://github.com/calionauta/bb-plugin-stelow.git@<tag>" --yes
```

(check the [releases](https://github.com/calionauta/bb-plugin-stelow/releases)
for the latest tag). Third-party plugins are full-trust server code:
install only sources you trust.

## Use

1. Open **Stelow** in bb's left navigation. In **Research**, choose up to three
   strategies (or let Stelow choose), write the question and submit; or in
   **Explore**, pick one technique and describe the input.
2. Optionally uncheck **Start immediately** to park the card in the **Bucket**
   and start it later.
3. Answer structured questions in the form, the thread, or the card. The agent
   waits instead of guessing.
4. Read the result on the card: the research summary and opportunities, or the
   Explore artifact and its viewer. Click an opportunity to open a new-thread
   draft; nothing runs until you send it. Accept the result when you are done.

CLI essentials: `bb stelow status`, `playbook`, `ask`, `verify`, `review`,
`fan-out`, `preset list|add|assign` (full surface in [FEATURES.md](./FEATURES.md)).

## For maintainers

- [FEATURES.md](./FEATURES.md) — internal feature inventory (job-grouped).
- [ARCHITECTURE.md](./ARCHITECTURE.md) — the decisions the code does not show, one line each.
- [docs/README.md](./docs/README.md) — maintainer docs index and policy.
- [CHANGELOG.md](./CHANGELOG.md) — per-release changes.
- After any change: `npm run build:reload`. Never restart the host daemon
  as a deploy step (it kills every running thread).
