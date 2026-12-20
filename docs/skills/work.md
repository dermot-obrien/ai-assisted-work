# work

Work items, activities, tasks and initiatives held in plain files: triage, scope, plan, execute, report. One skill with eight flows; until version 3.0.0 the first five were five skills (`aaw-start-work`, `aaw-progress-work`, `aaw-work-status`, `aaw-next-task`, `aaw-start-initiative`). Source: [skills/work/](../../skills/work/SKILL.md).

| Flow | Was |
|---|---|
| [`/work start`](#start-work-start) | `aaw-start-work` |
| [`/work progress`](#progress-work-progress) | `aaw-progress-work` |
| [`/work status`](#status-work-status) | `aaw-work-status` |
| [`/work next`](#next-work-next) | `aaw-next-task` |
| [`/work initiative`](#initiative-work-initiative) | `aaw-start-initiative` |
| [`/work dispatch`](#dispatch-work-dispatch) | new in 3.2.0 |
| [`/work flow`](#flow-work-flow) | new in 3.9.0 |
| [`/work pass`](#pass-work-pass) | new in 3.10.0 |

## Start: `/work start`

Was `aaw-start-work`.

Classify a new piece of work and open only the workspace it earns, then scope, research and
plan it. Source: [skills/work/references/start.md](../../skills/work/references/start.md).

### Use it when

You have a new request and want it done properly: "start a work item for the auth
migration", "scope this before we build it", or `/work start <what you want>`.

```
/work start add rate limiting to the public API
/work start write a one-page guide to our release process
```

The argument is free text: the request, in your words. It is recorded verbatim.

### What it does

1. Triage, always first. It classifies the request:

   | Class | When | Result |
   |-------|------|--------|
   | Chore (the default) | No change to observable behaviour or output | Branch `chore/<desc>`, the work, a changelog line. No work item |
   | Change | Behaviour changes inside one unit | `WI-NNN` with a short `scope.md` and `progress.yaml` and no `plan.md`, then straight to scope and plan |
   | Intervention | Reaches beyond one unit: shared, many parts, or safety | `WI-NNN` with the full workspace, through every phase |
   | Inquiry | Not yet clear what to do | Handed to research, then triaged again |

2. Intake and discovery, for an intervention or whenever inputs exist, unless the approach is obvious. It records your words verbatim, reads any raw files dropped into `inputs/` alongside workspace and web research, clarifies outcomes, constraints, exclusions and whether the epic is bounded or ongoing, presents two or three options with trade-offs and a recommendation, and records your choice (`discovery.md`, and `decisions.md` when a formal record is wanted). Every web source carries a URL and a date.
3. Scope and plan. It confirms its summary with you, offers to link an existing ticket only where one is wanted (it never creates one), and writes a single living `scope.md` (with "Where things stand" and "Constraints and settled decisions"). It then confirms the shape (a bounded `epic`, with an optional `planning_period`; an `ongoing: true` epic; or, for a formal multi-epic programme, a `workstream`) and the complexity, names the products the work will leave behind (`WI-NNN-D{N}`) with why each is needed, its quality criteria and its approver (or a type from `deliverables_register`), declares the order they must be built in, composes the definition of done from them, and only then derives the activities, each of which produces one product. As pass 0 it tiers every activity and task when capability tiers are in use. It writes `progress.yaml` (and optional `plan.md` and `changes.md`) and asks you to approve the product breakdown and activity graph. A change writes a short `scope.md` and `progress.yaml` and skips `plan.md`.
4. Hand-off. With `coordination: files` it sets `status: in_progress`, claims the first available activity, and hands over to `/work progress`; with `coordination: github`, or for parallel work, it hands over to `/work dispatch`. It does not implement the plan.

### What it writes

In `<work_items_path>/WI-NNN-<slug>/`, numbered one above the highest existing `WI-`:

| File | Chore | Change | Intervention |
|------|:-----:|:------:|:------------:|
| `scope.md` | | short | yes |
| `progress.yaml` | | yes | yes |
| `inputs/` | | optional | optional |
| `discovery.md`, `decisions.md` | | optional | when discovery was done or a decision made |
| `plan.md` | | | optional |
| `changes.md`, `notes.md` | | optional | optional |
| `deliverables/`, `locks/` | | yes | yes |

### Configuration

`work_items_path` (where to create the work item), `initiatives_path` (to link an
initiative), and `deliverables_register` (optional: product types to inherit quality
criteria from). See [Configuration](../reference/configuration.md).

### Inside the skill

| File | Holds |
|------|-------|
| `references/start.md` | Triage, scoping, discovery, folder creation and hand-off |
| `references/planning.md` | Complexity thresholds, product breakdown, register rules, activity derivation |
| `assets/templates/progress.yaml` | Minimal YAML skeleton for `progress.yaml` (full annotated templates live in `docs/templates/`) |

### Related

- [/work progress](#progress-work-progress) executes the plan
- [Concepts](../concepts/index.md), sections 3 to 6
- [Work classification](../concepts/work-classification.md)

## Progress: `/work progress`

Was `aaw-progress-work`.

Execute a work item that has been scoped and planned: claim an activity under a lock, work
its tasks in order, move its product through `drafted`, `in_review` and `accepted`, and
recover safely after an interruption. Source: [skills/work/references/progress.md](../../skills/work/references/progress.md).

### Use it when

A work item has a `scope.md` and a `progress.yaml` (a `plan.md` is optional), and you want the work done or resumed:
"continue WI-004", "pick up where the last session stopped", or:

```
/work progress WI-004
/work progress
```

With no id it lists the work items not yet `done` and works the most recent. A chore has no
work item to progress; `/work start` finishes it in one pass.

### The loop

```
1. READ   scope.md, plan.md, progress.yaml and its deliverables block
2. FIND   the first pending activity whose depends_on are all completed
3. LOCK   create locks/<activity>.lock with an exclusive create
4. WORK   its tasks in order, updating progress.yaml after each one
5. DONE   set the activity completed, advance its product, then delete the lock
6. REPEAT from 2 until nothing is available
```

The rule that matters most: update `progress.yaml` before deleting the lock. The next worker
trusts the state you leave.

Details worth knowing:

- First run. When the work item is still `planning`, it creates the branch
  `wi/WI-NNN-<slug>`, creates `changes.md`, and sets `in_progress`. It may ask you to link a
  ticket; it never creates one.
- Claims. A live lock (expiry in the future) means another worker; the skill looks for
  another activity rather than forcing one. It never guesses the time: if it cannot read the
  system clock, it asks you. An expired lock is taken over by delete-then-create.
- Versions. Each write re-reads `progress.yaml` and checks `version` has not moved, then
  increments it. A conflict means another worker wrote; it re-reads and re-evaluates.
- Actors. It works `agent` and `any` tasks, marks `human` tasks `awaiting_human`, skips
  human-only activities, and lists what is waiting in a Manual Tasks Report.
- Products. A product's `state` moves only when its work does. When every activity is
  complete but a product is not yet `accepted`, the work item goes to `review`, not `done`.
- Audit. Each claim, task and completion is appended to `changelog.log` as one JSON line.
- Separate checkouts. With `coordination: github` the claim is the branch `wi/<activity>` on
  the remote instead of a lock file, each task starts and ends with a pushed commit (long tasks
  also push work-in-progress checkpoints), and the activity lands as a pull
  request. See [Dispatch](#dispatch-work-dispatch).

### What it writes

`progress.yaml` (statuses, versions, product states), `locks/<activity>.lock` while working,
`changelog.log`, the deliverables under `deliverables/`, and `changes.md`.

### Doing it by hand

A lock is a plain file, so a person can clear one up without a tool: once the activity's status in `progress.yaml` is terminal (`completed`, `blocked`, `skipped` or `abandoned`), delete its `locks/<activity>.lock`. Never delete a live lock on an activity that is `in_progress`; the holder is still working. The lock format is in [Lock files](../reference/locks.md). The `aaw claim` and `aaw release` commands that did this from the shell were removed in 5.0.0.

### Inside the skill

| File | Holds |
|------|-------|
| `references/progress.md` | Execution loop, concurrency rules, actors, products and per-type habits |
| `references/recovery.md` | Interruption recovery, blockers and error handling |
| `references/migrate.md` | Evergreen on-demand upgrade guide for work items below `schema_version: 4` |
| `references/github.md` | Separate-checkout coordination when `coordination: github` |

### Related

- [/work next](#next-work-next) shows the next task without doing it
- [Concepts](../concepts/index.md), sections 7 and 8
- [Work management](../concepts/work-management.md) for the full concurrency and recovery model

## Status: `/work status`

Was `aaw-work-status`.

Report the status of work items and initiatives: activity progress, product states, the
activity graph, locks, parallel work and stale items. Read-only. Source: [skills/work/references/status.md](../../skills/work/references/status.md).

### Use it when

You want to know what is in flight, how something is tracking, or what is blocked:

```
/work status              every active work item, grouped by initiative
/work status WI-001       one work item in detail
/work status IN-002       one initiative and its members
```

### What it shows

- All work items: grouped by `initiative_id`, with epics nested under their workstream, and
  the rest under Standalone.
- One work item: level, status, period, the intent from `scope.md`, the products and their
  states, the definition of done (how many products are accepted), a progress bar, the
  activity graph, and every activity and task with who holds or completed it. When set, it
  also shows the fields a workspace's profiles add to the epic and to each activity.
- One initiative: its goal, horizon, success criteria and member work items.

Product state and activity progress are reported separately, because every activity can be
complete while a product is still in review.

Without being asked it also surfaces:

- parallel opportunities: activities with no unmet dependencies and no live lock
- lock state: live locks with time left, and expired locks that need recovery through
  `/work progress`
- stale work items: `in_progress` and not updated for seven days, or holding an expired lock; an `idle` ongoing epic is not stale
- blocked items, naming the blocker

It never writes to `progress.yaml`, never claims and never clears a lock.

Symbols: `→` active, `✓` complete, `○` pending, `✗` blocked, `⌛` awaiting a human.

### Inside the skill

`references/status.md` holds the views, reporting rules, status values, symbols and lock durations.

### Related

- [/work next](#next-work-next) for what to do next inside one work item
- [/work progress](#progress-work-progress) to act on what the report shows

## Next: `/work next`

Was `aaw-next-task`.

Identify the next task inside a work item and present it with the context needed to start,
respecting activity dependencies and the product flow. It reads and reports; it does not do
the task. Source: [skills/work/references/next.md](../../skills/work/references/next.md).

### Use it when

You want to know what to pick up next, or to get your bearings before resuming:

```
/work next WI-017
/work next
```

With no id it infers the work item from the git branch name (`wi/WI-017-...`), then recent
commits, then the most recent work item that is `in_progress`, and says which it picked.

### How it chooses

1. Activities that are `pending`, `in_progress` or `escalated`.
2. Whose `depends_on` are all `completed` or `skipped`.
3. Not locked by another worker, unless the lock has expired.
4. The first `pending` task among them.

When nothing is eligible it names what is in the way: an unmet dependency, a live lock, or
an empty plan.

### What it shows

The task id, the work item and its level, the activity, the product the activity produces
and that product's state, the task, the actor, any context from the task's notes, the
activity's dependencies, and the rest of the activity's tasks. When the task entry is thin it
reads `scope.md` (and optional `plan.md` if present) and the product's `quality_criteria`, and
summarises what matters.

An activity with no `produces` on a `schema_version >= 3` work item is reported as a planning
defect.

### Related

- [/work progress](#progress-work-progress) does the task this skill finds
- [/work status](#status-work-status) reports across work items

## Dispatch: `/work dispatch`

New in 3.2.0.

Put a planned work item to work across several agents at once, each in its own checkout,
coordinated through branches, pull requests and, optionally, issues on GitHub. Source:
[skills/work/references/dispatch.md](../../skills/work/references/dispatch.md), with the
coordination rules in [references/github.md](../../skills/work/references/github.md). The
operating guide is the [playbook](../playbooks/github-parallel-delivery.md).

### Use it when

A work item is planned and approved, and you want it done in parallel:

```
/work dispatch WI-012
/work dispatch WI-012 3
/work start add rate limiting to the public API, and run it in parallel
```

The last form plans first, then hands to dispatch. The optional number is how many workers;
by default one per activity available now, five at most.

### What it does

1. Checks `coordination: github` is set, the work items are inside the repository, the plan
   is approved and the remote accepts pushes.
2. Asks for the shape. Trunk: the plan goes to `main` in its own pull request and each activity
   lands on `main` in its own. Integration: the plan is the first commit on the work item's
   branch `wi/WI-NNN-<slug>`, activities land there, and one pull request takes the whole into
   `main`.
3. With `issues: github`, creates a tracking issue and a sub-issue per activity, and records
   their URLs in `progress.yaml`.
4. Starts the workers: sub-agents in their own worktrees, other sessions, a coding agent
   assigned from an issue, or worktrees you open by hand, whichever the tool allows. Each runs
   `/work progress` with its own worker id.
5. Watches with `/work status`, and starts workers again as merges unblock activities.
6. Closes: the tracking issue in the trunk shape; the final pull request into `main` in the
   integration shape, which a person merges.

### How workers exclude each other

Lock files work only for workers on one filesystem. In separate checkouts, a worker claims
activity `WI-012-A3` by creating the branch `wi/WI-012-A3` on the remote with
`bin/claim.mjs`, which pushes so that the server refuses it if the branch already exists. One
worker wins; the others get exit code 3 and choose another activity. Every push renews the
claim; an expired one is taken over on top of its commits. Each task starts with a status-only
commit and ends with a commit, both updating only that activity's block in `progress.yaml`, and a
long task pushes work-in-progress checkpoints between them, so a stopped worker is resumed from
its last checkpoint. The activity is done when its pull request merges. See [claim.mjs](../reference/commands.md#claimmjs) and
[DD-18](../about/design-decisions.md#dd-18-coordination-through-github-plan-in-the-repository-claims-as-branches).

### Configuration

`coordination`, `base_branch`, `coordination_remote`, `issues` and `integration_merge`. See
[Configuration](../reference/configuration.md#coordination).

### Inside the skill

| File | Holds |
|------|-------|
| `references/dispatch.md` | The flow: preconditions, shapes, issues, starting and refilling workers, closing |
| `references/github.md` | The mapping, the claim protocol, pull request and issue formats, reading state, recovery |
| `bin/claim.mjs` | Claim, list, take over and release activity branches |

### Related

- [Playbook: parallel delivery through GitHub](../playbooks/github-parallel-delivery.md)
- [/work progress](#progress-work-progress), which each worker runs

## Flow: `/work flow`

New in 3.9.0.

Read flow measures from the work records: how much work finishes in a period, how long an epic takes, how much is open now, what kind of work it is, and what is waiting. It reads and reports; it never writes. Source: [skills/work/references/flow.md](../../skills/work/references/flow.md).

### Use it when

You want to see where work waits or how fast it moves:

```
/work flow
/work flow IN-003 2027-Q1
/work flow WI-017 SP-012
```

The scope is every work item, an initiative or one work item. The period is a quarter, a month, a cadence or two dates, and the last 90 days when none is given.

### What it reports

| Measure | Read as |
|---|---|
| Flow velocity | Activities completed and epics done in the period |
| Flow time | Days from an epic's `created` to its latest activity's `completed_at`, median and longest |
| Flow load | Epics and activities open now |
| Flow distribution | Completed activities by the epic's `type`, and by any grouping field a workspace's profile adds, where set |
| Waiting now | Blocked and awaiting-human work, and open blockers |

It also names what the records cannot measure: flow efficiency and an activity's own flow time, because the records hold no start or wait times; delivery performance, which the pipeline holds; and outcome measures, which are owned where the outcomes are. A record missing a field a measure needs is listed with the field to set.

With `coordination: github`, it reads the records from the base branch, because that is the canonical state, and takes flow load and waiting from base combined with the claim branches and the activity pull requests.

## Pass: `/work pass`

New in 3.10.0.

Run one pass over a work item at one capability tier: plan high, specify down, escalate up. Tiers name what an agent can be trusted to work out, never a model; `.aaw-config.yaml` maps models to tiers. Background: [Capability tiers](../concepts/capability-tiers.md) and DD-19. Source: [skills/work/references/tiers.md](../../skills/work/references/tiers.md).

### Use it when

You want judgement spent once, by the most capable agent, and the bulk of the doing run by the cheapest agent that can do it exactly. Give each agent one line:

```
Run /work pass 0 on add rate limiting to the public API.
Run /work pass 1 on WI-012 as a medium worker, id agent-012-1.
Run /work pass 2 on WI-012 as a low worker, id agent-012-7.
```

### What it does

| Pass | Tier | Does |
|---|---|---|
| 0 plan | `high` | Scopes and plans the work item, and sets `capability_tier` on every activity and task |
| 1 specify | `medium` | Per activity: does the tasks that need judgement, writes the rest out to the low standard (steps, reads, writes, `done_when`), or does them when the spec would cost about as much as the work, then hands the activity down |
| 2 execute | `low` | Per activity: follows each task's steps and checks it with `bin/done.mjs` |

Any agent stops and escalates the moment the work needs more judgement than its tier: the task becomes `escalated`, the question goes in the work item's `escalations` list, and the tier above respecifies it, does it, or escalates again. About 80% of the work done at `low` is the aim, as a heuristic that nothing measures.

### Scripts

| Script | Does |
|---|---|
| `bin/claim.mjs claim --tier <tier>` | Claims only an activity waiting for that tier |
| `bin/claim.mjs handover` and `escalate` | Ends the lease and names the tier that may take the activity over |
| `bin/done.mjs <task>` | Runs a task's `done_when` checks; exit 0 when all hold |
| `bin/check.mjs` | Reports unspecified low tasks, mis-tiered activities and unresolved escalations |

## Initiative: `/work initiative`

Was `aaw-start-initiative`.

Create an initiative: the container that groups related work items toward one goal, with its
time horizon and success criteria, registering any existing work items into it. Source: [skills/work/references/initiative.md](../../skills/work/references/initiative.md).

### Use it when

Several work items serve one goal and you want them tracked together:

```
/work initiative move every service onto the new identity platform
/work initiative group WI-004, WI-007 and WI-009 under the data migration
```

If the thing asked for is itself one bounded bet on an outcome, it is an epic, even if it
spans several planning periods, not an initiative, and the skill says so rather than creating a container with one member.

### What it does

1. Scoping. It records your words verbatim, then asks, read-only, for the goal, the time
   horizon, measurable success criteria, what is in and out of scope, and which work items
   belong. It writes nothing until you confirm its summary.
2. Creation. In `<initiatives_path>/IN-NNN-<slug>/`, numbered one above the highest
   existing `IN-`, it writes:

   | File | Holds |
   |------|-------|
   | `scope.md` | The goal, success criteria, horizon, the work items table, why it exists, scope boundaries |
   | `progress.yaml` | `initiative_id`, `title`, `status: proposed`, owner, dates, `work_items`, optional `vision` and `priority`, optional `root_work_item` |

3. Registration. For each existing work item named, it sets `initiative_id` in that work
   item's own `progress.yaml`, which is the source of truth, and adds it to the initiative's
   `work_items` list, which is a cache.

An initiative has no plan, deliverables or locks: those belong to its work items. New work
items join it when `/work start` sets their `initiative_id`.

Initiative statuses: `proposed`, `active`, `on_hold`, `completed`, `done`, `cancelled`.

### The optional OKR layer

On request, it also creates objectives (`OBJ-NNN`), key results (`KR-NNN`) and cadences such
as sprints (`SP-NNN`). A work item records the key results it advances in `advances_kr_ids`;
the objective's list of work items is a cache. A cadence's goal may cite outcome measure ids,
and a cadence may record capacity held back. Nothing changes for a workspace that does not use it.

### Configuration

`initiatives_path`, created on first use; `work_items_path`, to register members. See
[Configuration](../reference/configuration.md).

### Inside the skill

| File | Holds |
|------|-------|
| `references/initiative.md` | Scoping, creation, registration and optional OKR layer |
| `assets/templates/initiative-progress.yaml` | Minimal initiative YAML skeleton |
| `assets/templates/objective-progress.yaml`, `cadence.yaml` | Minimal OKR layer YAML skeletons |

### Related

- [/work start](#start-work-start) creates the member work items
- [/work status](#status-work-status) with `IN-NNN` reports on the initiative
