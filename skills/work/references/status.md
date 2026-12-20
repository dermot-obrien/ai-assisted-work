# Work Status

Read-only. Never write to `progress.yaml`, never claim an activity, never clear a lock and never migrate files.

## Views

| Argument | Scope |
|---|---|
| none | Active and `idle` work items under `work_items_path` (omit `done`, `abandoned` and `archive/` unless the user asks for all/history), grouped by `initiative_id` (nest epics under `parent_work_item_id` workstreams; unlinked items under Standalone) |
| `WI-NNN` | One work item in detail: level, bounded/ongoing, parent, status, period, dates, intent and "Where things stand" from `scope.md`, products with `state` (and `approval` where a planning profile adds it), definition of done (`N of M accepted`), activity progress and graph, activities/tasks with holder/completer. When set, also the fields a workspace's profiles add to the epic and to each activity |
| `IN-NNN` | One initiative under `initiatives_path`: status, goal, horizon, vision and priority when set, root WI and member work items. Derive membership from each WI's `initiative_id` back-pointer (canonical); flag drift if the initiative's `work_items` cache disagrees |

## Reporting rules

- Report product state and activity progress separately: all activities can be `completed` while a product is still `in_review`. A bounded epic is `done` when every product is `accepted`; an ongoing epic (`ongoing: true`) rests in `idle` between increments. Where a planning profile adds `approval`, flag a product that is `accepted` while its `approval` is still `draft`.
- For a `workstream`, report epics done out of epics planned (noting more may be added); do not report a finite percentage.
- On `schema_version <= 2` (no `deliverables:` block), omit Products and note the schema version in the header.
- Surface without being asked:
  - Parallel opportunities (pending activities with met dependencies and no live lock/claim)
  - Active locks with time remaining, and expired locks needing recovery via `/work progress`
  - Stale mid-flight items: only items with `status: in_progress` whose `updated` is older than 7 days (or holding an expired lock); do not flag `idle` ongoing epics as stale
  - Open blockers (quote descriptions from `blockers:`)
  - Schema upgrade notice: if any active item has `schema_version < 4` or legacy `scope-ai.md` / `research.md`, mention that `/work progress` will offer a clean upgrade

## With `coordination: github`

Run `git fetch`, read `progress.yaml` from the base branch, run `node <skill-dir>/bin/claim.mjs list WI-NNN --json`, and inspect activity pull requests where GitHub access allows. Combine sources per [github.md](github.md#reading-state) to show in-progress holders, in-review PRs, stale claims and PRs needing a human merge to unblock downstream work.

## Reference

- Symbols: `✓` completed/accepted, `→` in progress/locked, `⏸` idle (ongoing epic resting), `○` pending, `⊕` available for parallel work, `⌛` awaiting human, `✗` blocked, `⚠️` expired lock.
- WI statuses: `scoping`, `discovery`, `planning`, `in_progress`, `idle`, `blocked`, `review`, `abandoned`, `done`.
- Activity statuses: `pending`, `in_progress`, `awaiting_human`, `completed`, `blocked`, `escalated`, `skipped`, `abandoned`.
- Task statuses: `pending`, `in_progress`, `completed`, `blocked`, `escalated`, `skipped`, `awaiting_human`, `abandoned`.
- Product `state`: `planned`, `drafted`, `in_review`, `accepted`. Product `approval`, where a planning profile adds it: `draft`, `sized`, `validated`, `approved`.
- Lock durations (`files` mode): Agent 1h activity / 30m task; Human 8h activity / 4h task.
