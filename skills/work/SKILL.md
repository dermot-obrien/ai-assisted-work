---
name: work
description: "Manage work items, activities, tasks and initiatives in plain files. Use for /work start (triage, scope, plan a WI), /work progress (execute under a lock or claim), /work status (in-flight, blocked or stale work), /work next (next ready task), /work dispatch (parallel agents via GitHub), or /work initiative (group WIs under a goal)."
license: CC-BY-4.0
compatibility: "Reads optional .aaw-config.yaml at the workspace root; falls back to defaults. bin/check.mjs and bin/claim.mjs need Node.js 18+."
metadata:
  author: dermot-obrien
  version: "3.3.0"
---

# Work

Domain-agnostic work management in plain files: triage first, apply only the ceremony the work earns, and plan from products before activities.

## Flows

Read the flow reference before acting, and load secondary references only when the flow names them. With no flow named, triage as `/work start`.

| User intent | Flow | Read |
|---|---|---|
| `/work start <request>`, start, scope, triage or plan work | Triage; for change or intervention, scope, discover and plan | [references/start.md](references/start.md) |
| `/work progress [WI-NNN]`, continue, execute or resume a WI | Claim and execute activities in order under a lock or remote claim | [references/progress.md](references/progress.md) |
| `/work status [WI-NNN \| IN-NNN]`, in-flight, blocked or stale work | Read-only status of products, activities, locks and stale items | [references/status.md](references/status.md) |
| `/work next [WI-NNN]`, what is next or ready to pick up | Read-only presentation of the next eligible task with context | [references/next.md](references/next.md) |
| `/work dispatch WI-NNN [workers]`, fan out or run in parallel | Publish plan, mirror issues if configured, launch and refill workers | [references/dispatch.md](references/dispatch.md) |
| `/work initiative <goal>`, group work items or open `IN-NNN` | Create a lightweight initiative and register member work items | [references/initiative.md](references/initiative.md) |

## Model

- Hierarchy: Initiative (`IN-NNN`), Work Item (`WI-NNN`, level `workstream` or `epic`), Activity (`WI-NNN-A1`), Task (`WI-NNN-A1-T1`).
- Products: every activity names `produces: WI-NNN-D{N}`; a work item is `done` only when every product is `accepted`.
- Files: `{work_items_path}/WI-NNN-<kebab-title>/` holds `progress.yaml` (source of truth), `plan.md`, `scope.md`, `deliverables/` and `locks/`.

## Standing rules

1. One worker per activity under an atomic claim: in `coordination: files` a file in `locks/`; in `coordination: github` a remote branch `wi/<activity-id>` via `bin/claim.mjs` ([references/github.md](references/github.md)). Never overwrite a lock or guess the current time to judge expiry.
2. Update `progress.yaml` before releasing a lock or marking a pull request ready.
3. Never claim or execute work marked `actor: human`; mark human tasks `awaiting_human` instead.
4. After an interruption, recover from files, never memory ([references/recovery.md](references/recovery.md)).
5. Workspace rules win: if a workspace forbids committing, merging or deploying, leave those to the user.

## Configuration

Optional `.aaw-config.yaml` at the workspace root. Defaults apply when absent:

- `work_items_path`: `./change/work-items/`
- `initiatives_path`: `./change/initiatives/`
- `deliverables_register`: unset (optional catalogue of deliverable types)
- `coordination`: `files` (`github` for separate checkouts, with optional `base_branch`, `coordination_remote: origin`, `issues: none|github`, `integration_merge: human|agent`)

Verify paths with `node <skill-dir>/bin/check.mjs` from the workspace root.
