# Coordination Through GitHub

Applies when `.aaw-config.yaml` sets `coordination: github` (workers in separate worktrees, clones or cloud sessions). The plan lives in the repo, the claim is the remote branch `wi/<activity-id>`, and canonical state is what has merged onto base. `progress.yaml` remains the source of truth; issues are a one-way view.

## Mapping

| Work | Repository | GitHub |
|---|---|---|
| `WI-NNN` | `WI-NNN-<slug>/` (`scope.md`, `plan.md`, `progress.yaml`) on base | Tracking issue (when `issues: github`) |
| `WI-NNN-A1` | Its block in `progress.yaml` | Claim branch `wi/WI-NNN-A1`, one PR, sub-issue (when `issues: github`) |
| `WI-NNN-A1-T1` | Task entry in that block | Commit(s) `<type>(WI-NNN-A1-T1): ...`, PR checklist line |
| `WI-NNN-D1` | Entry in `deliverables:` | Quality criteria as reviewer checklist on PR |
| Human / Blocker | `actor: human` / `blockers:` | Assigned sub-issue (`actor:human`) / comment + `blocked` label |

## Shapes

- Trunk (default): activity branches fork from and PR into `base_branch` (usually `main`); humans merge the plan PR and every activity PR.
- Integration (exception, only where workspace allows and feature cannot be flagged off): activity branches fork from and PR into `wi/WI-NNN-<slug>` (recorded in `artifacts.base`). With `integration_merge: agent`, a second agent may review and merge passing activity PRs into the integration branch.

## Claiming (`bin/claim.mjs`)

Fetch base (`git fetch`), read `progress.yaml` from base, and inspect claims with `node <skill-dir>/bin/claim.mjs list WI-NNN [--json]`. Claim an eligible activity from your checkout:

```
node <skill-dir>/bin/claim.mjs claim WI-NNN-A1 --base <base> --worker <id> --checkout
```

- Exit `0`: claimed and checked out; start work.
- Exit `3`: held or lost the race; see rule 2.
- Exit `1`: git/remote error; report and stop.

Leases (1h agent, 8h human) count from the newest commit on the branch, so every push renews them. An open PR is live regardless of age. Never write `locks/` or `changelog.log` in this mode.

## Working an activity

1. Start each task with a status-only commit `chore(WI-NNN-A1-T1): start` setting it `in_progress` (the activity too, on its first task).
2. In a long task (`medium`, `high`, or over half an hour), commit `wip(WI-NNN-A1-T1): <done so far>` at natural break points, noted in the task's `notes`.
3. After the first completed task, open a draft PR `<type>(WI-NNN-A1): <activity title>` into the shape's base; record its URL in the activity's `pr`.
4. End each task with a commit setting it `completed`, `completed_by`, `completed_at` and `notes`.
5. On the final task, set the activity `completed` and set product `state`:
   - Trunk: `accepted` if all other activities producing it are already `completed` on base (after rebasing), else `drafted`; acceptance takes effect on merge.
   - Integration: `in_review`; the final integration PR into `base_branch` sets products `accepted` and WI `done`.
6. Push, mark the PR ready, and request review from the product's `approver`. If rebasing hits a conflict in `progress.yaml` between adjacent activity blocks, keep both.

## Reading state

| Base `progress.yaml` | Claim branch | Pull request | Status |
|---|---|---|---|
| `pending` | none | none | Available or waiting on dependencies |
| `pending` | live | none or draft | In progress (with holder) |
| `pending` | expired | none | Stale (can be taken over) |
| `pending` | any | ready for review | In review |
| `completed` | gone or merged | merged | Completed |

## Recovery

- Take over expired claim with no open PR: `node <skill-dir>/bin/claim.mjs takeover WI-NNN-A1 --worker <id> --checkout`, then verify completed tasks per [recovery.md](recovery.md) and resume an `in_progress` task from its last `wip`.
- Give back an activity before opening a PR: `node <skill-dir>/bin/claim.mjs release WI-NNN-A1 --worker <id>`. Once a PR exists, close it with a reason instead.

## Issue and PR formats

- Tracking issue (`WI-NNN: <title>`): intent from `scope.md`, product breakdown table, link to `plan.md` on base, definition of done.
- Sub-issue (`WI-NNN-A1: <activity title>`): produces, depends on, tasks checklist, product quality criteria, branch `wi/WI-NNN-A1`, label `actor:human` if human.
- PR body:
  ```markdown
  WI-NNN-A1: <activity title>. Produces WI-NNN-D1, <product name>.
  Closes #<sub-issue>   (omit if issues: none or integration shape)

  ## Tasks
  - [x] WI-NNN-A1-T1 <title>

  ## Quality criteria for WI-NNN-D1
  - [ ] <criterion>

  Plan: <link to plan.md on base>. Worker: <id>.
  ```

## Rules

1. Claim only via `bin/claim.mjs`, never via issue assignees, labels or comments.
2. Exit `3` means pick other work; never retry or take over a live claim.
3. Edit only your own activity block in `progress.yaml`, never the header (`version`, `last_modified`, `last_modified_by`, `updated`).
4. Push every task start, `wip` and task end; each renews the lease.
5. One activity, one branch, one PR; never stack on an unmerged dependency branch.
6. Never merge into `base_branch` yourself.
