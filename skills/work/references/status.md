# Work Status

Read-only. Never write to `progress.yaml`, never claim an activity and never clear a lock.

## Views

| Argument | Scope |
|---|---|
| none | All active work items under `work_items_path`, grouped by `initiative_id` (nest epics under `parent_work_item_id` workstreams; unlinked items under Standalone) |
| `WI-NNN` | One work item in detail: level, parent, status, period, dates, intent from `scope.md`, products with `state` and `approval`, definition of done (`N of M accepted`), activity progress and graph, activities/tasks with holder/completer |
| `IN-NNN` | One initiative under `initiatives_path`: status, goal, horizon, root WI and member work items. Derive membership from each WI's `initiative_id` back-pointer (canonical); flag drift if the initiative's `work_items` cache disagrees |

## Reporting rules

- Report product state and activity progress separately: all activities can be `completed` while a product is still `in_review`, and a work item is `done` only when every product is `accepted`. Flag if a product is `accepted` while its planning `approval` is still `draft`.
- For a `workstream`, report epics done out of epics planned (noting more may be added); do not report a finite percentage.
- On `schema_version <= 2` (no `deliverables:` block), omit Products and note the schema version in the header.
- Surface without being asked:
  - Parallel opportunities (pending activities with met dependencies and no live lock/claim)
  - Active locks with time remaining, and expired locks needing recovery via `/work progress`
  - Stale items (`updated` > 7 days old and status not `done`, `abandoned` or `blocked`); recommend resuming or closing, never close them
  - Open blockers (quote descriptions from `blockers:`)

## With `coordination: github`

Run `git fetch`, read `progress.yaml` from the base branch, run `node <skill-dir>/bin/claim.mjs list WI-NNN --json`, and inspect activity pull requests where GitHub access allows. Combine sources per [github.md](github.md#reading-state) to show in-progress holders, in-review PRs, stale claims and PRs needing a human merge to unblock downstream work.

## Reference

- Symbols: `✓` completed/accepted, `→` in progress/locked, `○` pending, `⊕` available for parallel work, `⌛` awaiting human, `✗` blocked, `⚠️` expired lock.
- WI statuses: `scoping`, `discovery`, `planning`, `in_progress`, `blocked`, `review`, `abandoned`, `done`.
- Activity statuses: `pending`, `in_progress`, `awaiting_human`, `completed`, `blocked`, `skipped`, `abandoned`.
- Product `state`: `planned`, `drafted`, `in_review`, `accepted`. Product `approval`: `draft`, `sized`, `validated`, `approved`.
- Lock durations (`files` mode): Agent 1h activity / 30m task; Human 8h activity / 4h task.
