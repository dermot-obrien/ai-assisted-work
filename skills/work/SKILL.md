---
name: work
description: "Manage work items, activities, tasks and initiatives in plain files. Use for /work start (triage, discover, scope and plan a WI), /work progress (execute under a lock or claim), /work pass 0|1|2 (plan, specify or execute by capability tier), /work status (in-flight, resting, blocked or stale work), /work flow (flow velocity, time, load and distribution from the records), /work next (next ready task), /work dispatch (parallel agents via GitHub), or /work initiative (group WIs under a goal)."
license: CC-BY-4.0
compatibility: "Reads optional .aaw-config.yaml at the workspace root; falls back to defaults. bin/check.mjs, bin/claim.mjs and bin/done.mjs need Node.js 18+."
metadata:
  author: dermot-obrien
  version: "3.10.0"
---

# Work

Domain-agnostic work management and long-term agent memory in plain files: triage first, apply only the ceremony the work earns, and plan from products before activities.

## Flows

Read the flow reference before acting, and load secondary references only when the flow names them. With no flow named, triage as `/work start`.

| User intent | Flow | Read |
|---|---|---|
| `/work start <request>`, start, scope, triage or plan work | Triage; for change or intervention, process inputs/discovery, finalise scope and plan | [references/start.md](references/start.md) |
| `/work progress [WI-NNN]`, continue, execute or resume a WI | Claim and execute activities in order under a lock or remote claim | [references/progress.md](references/progress.md) |
| `/work pass <0\|1\|2> WI-NNN`, a plan, specify or execute pass | One pass by capability tier: 0 plan (high), 1 specify (medium), 2 execute (low) | [references/tiers.md](references/tiers.md) |
| `/work status [WI-NNN \| IN-NNN]`, in-flight, idle, blocked or stale work | Read-only status of products, activities, locks and stale items | [references/status.md](references/status.md) |
| `/work flow [IN-NNN \| WI-NNN] [period]`, flow measures, how work is flowing, throughput or cycle time | Read-only flow velocity, flow time, flow load and distribution, read from the work records, with what they cannot measure | [references/flow.md](references/flow.md) |
| `/work next [WI-NNN]`, what is next or ready to pick up | Read-only presentation of the next eligible task with context | [references/next.md](references/next.md) |
| `/work dispatch WI-NNN [workers]`, fan out or run in parallel | Publish plan, mirror issues if configured, launch and refill workers | [references/dispatch.md](references/dispatch.md) |
| `/work initiative <goal>`, group work items or open `IN-NNN` | Create a lightweight initiative and register member work items | [references/initiative.md](references/initiative.md) |

## Model

- Hierarchy: Initiative (`IN-NNN`), Work Item / Epic (`WI-NNN`, bounded or `ongoing: true`; optional `workstream` for formal multi-epic lanes), Activity / Story (`WI-NNN-A1`), Task (`WI-NNN-A1-T1`).
- Optional reporting, all omitable, and none looked up in a catalogue: an epic may record `platform` (`PL-NNN`), `context_ids` (short ids), `changes_published_language` and `evidence_control_ids` (`C-NNN`); an activity may carry `capability` (`CAP-NNN`), `architecture_building_block` (`ABB-NNN`), `solution_building_block` (`SBB-NNN`), `enforcement_control_ids` and `control_ids`; a cadence (`SP-NNN`) may cite `measure_ids` (`OC-NNN-Mn`), list `evidence_due` and record `capacity_held_back`. An activity changes one context where it can. That is guidance, not a schema constraint.
- Products: every activity names `produces: WI-NNN-D{N}`. A bounded epic is `done` when every product is `accepted`; an ongoing epic rests in `idle` between increments.
- Files: `{work_items_path}/WI-NNN-<kebab-title>/` has a two-file core: living `scope.md` (agent cold-start brief) and `progress.yaml` (source of truth), plus optional `inputs/` (raw external files), `discovery.md`, `decisions.md`, `plan.md`, `history.yaml`, `deliverables/` and `locks/`.

## Standing rules

1. Evergreen check: before editing an existing work item, check `schema_version` in `progress.yaml`. If below `4` (or legacy `scope-ai.md` / `research.md` exist), read [references/migrate.md](references/migrate.md) first. Never mutate during read-only flows.
2. One worker per activity under an atomic claim: in `coordination: files` a file in `locks/`; in `coordination: github` a remote branch `wi/<activity-id>` via `bin/claim.mjs` ([references/github.md](references/github.md)). Never overwrite a lock or guess the current time to judge expiry.
3. Update `progress.yaml` before releasing a lock or marking a pull request ready.
4. Never claim or execute work marked `actor: human`; mark human tasks `awaiting_human` instead.
5. After an interruption, recover from files, never memory ([references/recovery.md](references/recovery.md)).
6. With capability tiers, take only work at your tier and escalate as soon as it needs more judgement ([references/tiers.md](references/tiers.md)).
7. Workspace rules win: if a workspace forbids committing, merging or deploying, leave those to the user.

## Configuration

Optional `.aaw-config.yaml` at the workspace root. Defaults apply when absent:

- `work_items_path`: `./change/work-items/`
- `initiatives_path`: `./change/initiatives/`
- `deliverables_register`: unset (optional catalogue of deliverable types)
- `coordination`: `files` (`github` for separate checkouts, with optional `base_branch`, `coordination_remote: origin`, `issues: none|github`, `integration_merge: human|agent`)
- `capability_tiers`: unset (`high`, `medium`, `low`, `push_down_ratio: 0.5`)

Verify paths and workspace hygiene with `node <skill-dir>/bin/check.mjs` from the workspace root.
