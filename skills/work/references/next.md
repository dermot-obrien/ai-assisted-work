# Next Task

Read-only. Present the next eligible task with enough context to start; do not execute it (`/work progress` does that).

## 1. Identify the work item

If `WI-NNN` is omitted, infer it in order from:
1. Git branch name (`wi/WI-NNN-...`)
2. Recent commits
3. Most recent work item with `status: in_progress` (then `idle` if none is `in_progress`)

State which candidate you picked and why if more than one is plausible. Read `{work_items_path}/WI-{NNN}-*/progress.yaml` (default `./change/work-items/`). If absent, stop and tell the user; never create it or guess a near match.

## 2. Find the next eligible task

Walk `activities` in order:
1. Keep activities with `status` `pending`, `in_progress` or `escalated`.
2. Drop any whose `depends_on` includes an activity not `completed` or `skipped`.
3. Drop any held by another worker under a non-expired lock in `locks/` (or in `coordination: github`, run `git fetch`, read `progress.yaml` from base and run `bin/claim.mjs list WI-NNN` per [github.md](github.md)).
4. Drop human-only activities if reporting for an agent, or flag `actor: human` clearly. For a tier, drop activities at another `capability_tier`.
5. Take the first `pending` task in the first remaining activity.

If nothing is eligible, explain specifically what blocks each remaining activity (unmet dependency, live lock/claim, unresolved blocker, or empty plan).

## 3. Present the task

Include:
- `Next Task: {task_id}`
- Work Item (`WI-NNN`, title, `work_item_level`, ongoing/bounded), Activity (`id`, title), `Produces` (`WI-NNN-D{N}`, product name and `state`), Task title, `Actor`
- Context (task notes, plus a concise summary from `scope.md`, optional `plan.md` if present, and the product's `quality_criteria` if the task entry is thin; do not dump whole files or raw `inputs/`)
- When set: the epic's platform, context ids, published-language flag and evidence control ids, and the activity's capability, architecture building block, solution building block, enforcement control ids and control ids
- Dependencies (each `depends_on` activity with status) and remaining pending tasks in the same activity

If an activity lacks `produces` on a `schema_version >= 3` work item, report it as a planning defect rather than working around it.
