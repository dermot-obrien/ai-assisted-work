# Progress Work

Execute a planned work item (intervention or change) that has `scope.md` and `progress.yaml` (`plan.md` is optional). Chores have no work item to progress. With no `WI-NNN` argument, list active or idle work items and work the most recent.

Before editing an existing work item, check `schema_version` in `progress.yaml`: if below `4` (or legacy `scope-ai.md` / `research.md` exist), read [migrate.md](migrate.md) first.

## Coordination mode

Read `coordination` from `.aaw-config.yaml` (default `files`). With `coordination: github`, also read [github.md](github.md) and apply these substitutions:

| Step | `files` (shared checkout) | `github` (separate checkouts) |
|---|---|---|
| 0 | Create branch `wi/WI-NNN-<slug>` | Plan is on base; `git fetch` and read from base |
| 2 | Check `locks/` | Run `bin/claim.mjs list WI-NNN` and read `progress.yaml` from base |
| 3 | Atomic create `locks/{id}.lock`; bump `version` | `bin/claim.mjs claim {id} --base <base> --worker <id> --checkout` (exit 3 -> pick another) |
| 4 | Update `progress.yaml`, append `changelog.log` | Commit task with only your activity block updated, push; open draft PR after first task |
| 5 | Update `progress.yaml`, then delete lock | Final commit sets activity `completed` + product state, push, mark PR ready |

Never write `locks/`, `changelog.log` or the `progress.yaml` version header in `github` mode.

## Critical concurrency rules (`files` mode)

- Never overwrite a lock file; use atomic exclusive create only (or delete-then-create for a verifiably expired lock).
- Never claim when `expires > now`, or when you cannot verify the system clock (ask the user instead of guessing).
- Treat "file modified since read" on a lock or `progress.yaml` as an active worker: stop immediately and pick another activity.
- Always update `progress.yaml` before deleting the lock.
- Scaling limit: 2 to 5 workers per work item (10 max). Lock durations: Agent 1h activity / 30m task; Human 8h activity / 4h task.

## Execution loop

### Step 0: First-time setup (when `status: planning` or resuming from `idle`)

1. If `artifacts.jira` is null and the organisation requires a ticket, ask the user for the URL (never auto-create); proceed without if skipped.
2. In `files` mode: if `artifacts.branch` is null, create `wi/WI-{NNN}-{kebab-name}` and record it; create `changes.md` if needed.
3. Set work item `status: in_progress`.

### Step 1: Load context

Resolve `work_items_path` from `.aaw-config.yaml` (default `./change/work-items/`). Read in order: `progress.yaml` (note `version`, `deliverables` quality criteria, and, when set, the epic's platform, context ids, published-language flag and evidence control ids, and the activity's capability, building blocks and control ids), `scope.md`, and optional `plan.md`, `discovery.md`, `notes.md`, `changes.md` or `agents.md` only when relevant. Do not load raw files from `inputs/` unless the current task explicitly references one. A catalogue need not exist for those ids.

### Step 2: Find an available activity

Pick the first activity that is:
- `status: pending`, or waiting for your pass ([tiers.md](tiers.md))
- Not locked, or lock has `expires < now` verified against the system clock (for expired locks on `in_progress` activities, read [recovery.md](recovery.md))
- Every `depends_on` activity is `completed`
- No unresolved blocker in `blockers:`
- Actor-compatible: skip activities with `actor: human` or where every task is `actor: human`
- Tier-compatible: when running a pass, `capability_tier` is your tier ([tiers.md](tiers.md))

If nothing is available, list the exact reason per activity (locked with holder/expiry, blocked on dependency/blocker, awaiting human, completed).

### Step 3: Claim the activity (`files` mode)

1. Atomically create `locks/{activity_id}.lock` (if create fails, another worker won; return to Step 2):
   ```json
   {"holder":"{id}","holder_type":"agent","acquired":"{ISO-8601}","expires":"{ISO-8601}","task_id":null,"task_acquired":null,"task_expires":null}
   ```
2. Re-read `progress.yaml`, verify `version` unchanged (if changed, re-evaluate), then increment `version`, set `last_modified`, `last_modified_by`, and set activity `status: in_progress`.
3. Optionally append a JSON line to `changelog.log` (recommended for multi-agent work):
   `{"timestamp":"...","worker":"{id}","worker_type":"agent","action":"claimed_activity","activity_id":"WI-001-A1","details":"..."}`

Present a brief status summary showing products, activities (`✓` completed, `→` in progress, `○` pending, `⊕` available, `⌛` awaiting human) and your current tasks before starting.

### Step 4: Execute tasks in order

Check `produces` first: on `schema_version >= 3`, an activity without `produces` is a planning defect; stop and get the plan fixed. Read the target product's `quality_criteria` (inheriting from `deliverables_register` if `type` is set).

For each task in sequence:
1. Check `actor` (`agent`, `human`, `any` default):
   - If `human`: mark task `status: awaiting_human` with note `"Awaiting human action, see Manual Tasks Report"` and log it. Continue to the next task only if it is `agent`/`any` and independent; if dependent, set activity `blocked` (or `awaiting_human` if all agent tasks are done), release the lock, and print the Manual Tasks Report (human tasks available now vs blocked on other work).
   - If `agent` or `any`: update the lock with `task_id`, `task_acquired`, `task_expires`, set the task `status: in_progress` in `progress.yaml`, and do the work.
2. Advance the product (`state`: `planned -> drafted -> in_review -> accepted`), set its `path` and append to `files_changed` (`path`, `action: created|modified|deleted`). For document deliverables (`deliverables/D{N}-{name}.md`), build incrementally: Decision, Context, Options Considered, Chosen Approach, Implementation Details, Files Created/Modified, Verification checklist.
3. Update `progress.yaml` after every task (never batch to the end): re-read, check `version` and lock validity, increment `version`, set task `status: completed`, `completed_by`, `completed_at`, one-line `notes`. Append to `changelog.log` if used.

Per-type habits:
- Development: commit per task or logical group (`feat(WI-NNN): A1.T1 - ...`), record `artifacts.pr`, update `changes.md` if used.
- Architecture: list diagrams in `artifacts.diagrams`, record decisions in `decisions.md` or deliverables, update `changes.md` if used.
- Consultancy: track discovery sources with URL and retrieval date in `discovery.md`, interview findings in `notes.md`, update `changes.md` if used.

### Step 5: Complete and release (order is mandatory)

1. Update `progress.yaml` first: increment `version`, set activity `status: completed`, `completed_by`, `completed_at`, and update the product `state` (`drafted` or `in_review`). Never mark a product `accepted` on a human approver's behalf.
2. Only then delete `locks/{activity_id}.lock`.
3. Append completion line to `changelog.log` if used.

### Step 6: Continue, rest or close

Update "Where things stand" in `scope.md` whenever pausing or completing an increment so the next cold-start session picks up cleanly.

- More activities available -> return to Step 2.
- All activities complete, products not all `accepted` -> set work item `status: review` (not `done`).
- Every product `accepted`:
  - Bounded epic (`ongoing: false` or unset) -> set work item `status: done`.
  - Ongoing epic (`ongoing: true`) -> set work item `status: idle` (resting until the next increment). If `progress.yaml` has accumulated more than 10 completed activities, compact older completed activities (and accepted deliverables no longer referenced by pending work) into `history.yaml` and set `artifacts.history: "./history.yaml"`.
- Only human, blocked or locked activities remain -> report clearly (including Manual Tasks Report if human tasks exist) and stop.

On expired locks, blockers, version conflicts or missing/malformed files, read [recovery.md](recovery.md).
