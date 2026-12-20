# Worked examples

Three requests, one per work type, showing which phases of `/work start` ran and which documents each produced: a change and two interventions. The phases are those of the work skill's `references/start.md`: Phase 0 Triage, Phase 1 Intake, Input Processing and Discovery, Phase 2 Finalise Scope and Plan, Phase 3 Hand-off. A chore would have produced none of these documents.

## Development (a change)

```
User: "Fix the bug where task titles overflow the sidebar"

Phase 0 (Triage):
- Changes observable output? Yes. Beyond one unit? No.
- → CHANGE: a work item with a short scope.md and progress.yaml, no discovery, no plan.md

Phase 2 (Finalise Scope and Plan):
- Clarify: What's "too long"? Where does it display badly?
- Refined: Truncate task titles to 80 chars with ellipsis in the sidebar
- Settled: Truncate at display, not at creation, so stored titles stay whole
- 1 deliverable (WI-NNN-D1, the fixed sidebar), 1 activity, 3 tasks: locate, fix, test

Phase 3 (Hand-off):
- status: in_progress, first activity claimed, /work progress continues

Documents: scope.md (short), progress.yaml
Folders: deliverables/, locks/
(Phase 1 skipped: no inputs and no choice of approach worth a discovery)
```

## Architecture (an intervention)

```
User: "Design event-driven architecture for order processing"

Phase 0 (Triage):
- Reaches beyond one unit, shared and safety-relevant → INTERVENTION

Phase 1 (Intake, Input Processing and Discovery):
- Clarify: What triggers events? What consumes them? Scale requirements? Bounded or ongoing?
- Inputs: none dropped in
- Workspace: Current order flow, existing event patterns
- Web: Event sourcing patterns, message broker practice (each source with URL and date)
- Options: a managed queue or a self-hosted log? Event schema format? → user decides

Phase 2 (Finalise Scope and Plan):
- Refined: Design an asynchronous order pipeline on a managed queue, written into scope.md
- 4 deliverables first (current-state document, target design, event specifications,
  review record), then 4 activities, each producing one of them

Phase 3 (Hand-off):
- status: in_progress, /work progress (or /work dispatch for parallel agents)

Documents: scope.md, progress.yaml, discovery.md, decisions.md, plan.md (optional), changes.md
Folders: deliverables/, locks/
```

## Consultancy (an intervention)

```
User: "Assess cloud readiness and recommend migration strategy"

Phase 0 (Triage):
- Reaches across many units → INTERVENTION

Phase 1 (Intake, Input Processing and Discovery):
- Clarify: Timeline? Budget constraints? Compliance requirements?
- Inputs: infrastructure inventory and compliance briefs dropped into inputs/
- Workspace: Infrastructure docs, compliance requirements
- Web: Cloud migration frameworks, regulatory guidance
- Options: Lift-and-shift or refactor? Single cloud or multi? → user decides

Phase 2 (Finalise Scope and Plan):
- Refined: 6-month migration assessment for regulated workloads, written into scope.md
- 3 deliverables (interview findings, gap analysis, recommendations), then 3 activities

Phase 3 (Hand-off):
- status: in_progress, /work progress

Documents: scope.md, progress.yaml, discovery.md, decisions.md, plan.md (optional), changes.md
Folders: inputs/, deliverables/, locks/
```

## A chore, for contrast

```
User: "The README badge points at the old version number"

Phase 0 (Triage):
- Changes observable behaviour or output? No, documentation only. → CHORE

Action: branch chore/readme-version-badge, edit, changelog line (patch), done.

Documents: none. No WI-NNN folder, no scope.md, no plan.md, no progress.yaml.
```

This last case is the one most often got wrong. A chore that produces a work item has cost
more ceremony than it earned.
