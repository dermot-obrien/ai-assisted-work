# Work Flow

Read-only. Never write to `progress.yaml` or `history.yaml`, never claim an activity and never migrate files.

Flow measures say how work moves through the work items: how much finishes, how long it takes, how much is open at once, and what kind of work it is. They are read from the work records and nothing else. They do not say whether an outcome moved: that is an outcome measure, owned where the outcomes are, and a cadence or Key Result cites it.

## Scope and period

| Argument | Scope |
|---|---|
| none | Every work item under `work_items_path`, `archive/` included |
| `IN-NNN` | The work items whose `initiative_id` is that initiative |
| `WI-NNN` | That work item and, for a `workstream`, the epics whose `parent_work_item_id` is it |

The period is a quarter (`2027-Q1`), a month (`2027-02`), a cadence (`SP-NNN`, its `start` and `end`) or two dates. With none, use the last 90 days to today, and say so. Ask for today's date from the system; never guess it.

Read each work item's `progress.yaml` and, where `artifacts.history` names one, its `history.yaml`, because compacted activities are there. A timestamp is in the period when its date falls between the period's first and last day, both included.

## The measures

| Measure | Read as | From |
|---|---|---|
| Flow velocity | Activities completed in the period, and epics done in the period | An activity's `completed_at`. An epic is done in the period when its `status` is `done` and its done date, below, falls in it |
| Flow time | For each epic done in the period, the days from `created` to its done date. Report the median and the longest | The epic's `created`, and its done date: the latest `completed_at` of its activities, because the record holds no done timestamp |
| Flow load | Open work now: epics `in_progress`, `review` or `blocked`, and activities `in_progress`, `awaiting_human` or `blocked` | Each `status`, as the files hold it today |
| Flow distribution | Activities completed in the period, by the epic's `type`; and, where a workspace's profile adds a grouping field to the activity or the epic and it is set, by that field | `type`, and the profile's field |
| Waiting now | Activities and tasks `blocked` or `awaiting_human`, and open `blockers` | `status` and `blockers` |

Flow load and waiting are read now, not for a past period, because the files keep a status and not its history. Say so when the period ends before today.

## With `coordination: github`

Workers on separate branches change `progress.yaml` on their own branches, and canonical state is what has merged onto base ([github.md](github.md)). So run `git fetch` and read each `progress.yaml` and `history.yaml` from the base branch, not from the checkout, for every measure. An activity branch's copy can count unmerged work as completed and miss work that other workers merged.

For flow load and waiting now, combine base with the claims and the pull requests as [github.md](github.md#reading-state) reads them: run `node <skill-dir>/bin/claim.mjs list WI-NNN --json`, and inspect activity pull requests where GitHub access allows. An activity `pending` on base with a live claim counts as in progress, and one with a pull request ready for review counts as in review. Say in the report that load and waiting combine base with claims and pull requests, and name any work item whose pull requests could not be read.

## What is not measured

- Flow efficiency, the share of flow time spent working rather than waiting. The records do not hold when an activity started, waited or resumed, so it cannot be read. Report waiting now in its place, and name the gap.
- An activity's own flow time, for the same reason: an activity has `completed_at` and no start.
- Delivery performance, such as deployment frequency, lead time for changes, change failure rate and time to restore. Those are read from the pipeline and the deploy records, not from work items.
- Outcome measures. A cadence's `measure_ids` and a Key Result's `measure_ref` name them; report the ids if asked, not values.
- Escalations by tier and trigger. The `escalations` list holds what a count needs, but this flow does not count them yet; open escalations show under waiting now as `escalated` activities and tasks.

When a record lacks what a measure needs, such as an epic with no `created` or an activity `completed` with no `completed_at`, leave it out of that measure and list it, with the file and the field to set.

## Report

One block per scope, in this order:

1. The scope, the period and how many work items were read.
2. The measures, as a table: measure, value, what it counts. Flow time as days, median and longest, with the epic ids.
3. Flow distribution as a short table, the largest share first.
4. Waiting now, quoting each open blocker's description.
5. The gaps: what was not measured, and the records left out with the field to set.

Do not compare a value against a target unless the user names one. A flow measure is read to see where work waits, not to rank people or teams.
