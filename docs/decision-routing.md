# Decision routing policy

User documentation (canonical):
https://calionauta.github.io/stelow/docs/plugin/decision-routing/

Operator summary: deterministic rules first, then the configured Decision
API (`simplejev` default: keyless and deterministic, which is what a gate
needs; `classifier.dev` is Choice-only and cannot gate ambiguous cases;
`jev` needs a key and buys accuracy; per-point provider pins exist, so no
global default change is needed), then a preset fallback — never a
silently spawned unconfigured LLM.
Eight registered points (`triage-intent`, `artifact-criteria`,
`auto-continue`, `inbox-severity`, `retry-transient`, `preset-tier`,
`strategy-suggestion`, `question-ownership`); no point sits at a stage transition or artifact
acceptance. `preset-tier` is shadow-only: it records hint agreement and never
overrides a preset. `strategy-suggestion` is the first point that ships
EXECUTING (`defaultMode: "api"`): it is user-initiated, gates nothing, answers
one yes/no per shortlisted research playbook, and its output is a visible,
editable suggestion — so the "calibrate before executing" rule is met by the
person seeing and overriding every pick in the same dialog, not by a shadow
run. Every failure falls back to the keyword shortlist and says so.
`question-ownership` is shadow-only like `preset-tier`: it classifies an ask
(product/flow/blocked) and, for a valid `flow`, records the rule that would
have answered it — it never suppresses the question this cycle. Its `flow`
label is refused when any option changes scope, acceptance, cost, or a file
outside the declared scope, so the label is by shape, not self-report.
Question kinds per point are registry metadata: api-mode saves with an
explicit labels-schema pin on a yes/no or scored point refuse with both
exits, and the picker derives which points each schema serves.
