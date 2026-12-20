# Capability Tiers

> Status: implemented in work 3.10.0 and work-ontology 1.2.0 (DD-19). The flow an agent follows is `references/tiers.md` in the work skill; this page is the background and the reasoning.

Agents differ in what they can be trusted to work out for themselves. A highly capable model can plan, weigh options and decide; a less capable one is fast and cheap, and reliable only when nothing is left to interpret. AAW already has three levels of work: the work item, its activities and their tasks. Capability tiers line those levels up with three kinds of agent and three passes over each work item, so that judgement is spent once, high up, and the bulk of the doing runs at the lowest tier that can do it exactly. The aim is 80/20: about 80% of the work done by the low tier because it is fully specified, and about 20% by the tiers that reason and plan.

The framework names tiers, never models. Models change every few months; what each tier is trusted to do does not. A workspace maps its current models to tiers in `.aaw-config.yaml`.

## The three tiers

| Tier | Role | Owns | Hands down |
|---|---|---|---|
| `high` | Planner | Scope, the product breakdown, the activity graph, decisions of record, final quality checks | Activities specified to the medium standard |
| `medium` | Analyst and specifier | Anything interpretive at activity level: reading code or sources and mapping them, writing content that needs judgement, small fixes | Tasks specified to the low standard, where the stop-pushing-down rule says it pays |
| `low` | Executor | Tasks whose every value, path and check is written down | Nothing. It stops and escalates instead of interpreting |

A person sits above `high`: decisions only the owner can make stay `actor: human`, as they are today.

The rule that runs through all three is push down, escalate up. A tier pushes work down as far as the spec allows, and an agent at any tier stops the moment the work needs more judgement than its tier carries, and hands it back up.

## Three passes over a work item

Each tier makes one explicit pass, run on that tier's model. The passes have a number and a name, set in this table and nowhere else. The flow takes the number only, `/work pass 0`, `/work pass 1` or `/work pass 2`; the name says what the pass does.

| Pass | Name | Tier | Covers | Leaves behind |
|---|---|---|---|---|
| 0 | plan | `high` | The whole work item | Scope, the product breakdown, the activity graph and the decisions of record. Every activity specified to the medium standard, tasks named and ordered, and each task given the tier that is expected to do it |
| 1 | specify | `medium` | Every activity, end to end | For each activity: its medium tasks done, and its low tasks written out to the low standard. Where the stop-pushing-down rule says a task is quicker to do than to specify, the medium agent does it. The activity is then handed down to `low`, or completed if nothing is left |
| 2 | execute | `low` | The residue: every task specified to the low standard | One low agent claims a handed-down activity and works all of its low tasks in order, checking each with its `done_when`. Anything the spec does not answer is escalated, never guessed |

- The specify pass covers every activity, so no task reaches the low tier unspecified. An activity's execute pass can start as soon as its own specify pass is done; it need not wait for the whole work item.
- The plan pass orders each activity's tasks so the judgement comes first. A medium task that needs the output of a low task in the same activity is a planning defect: split the activity.
- Escalations run the passes backwards for one task at a time (see Escalation below). The owner's decisions and acceptances stay `actor: human`, outside the passes.
- A small work item may not earn three passes. The plan pass may mark an activity `medium` and fully worked at that tier when the push-down rule says nothing in it is worth specifying.

## Starting a pass

The owner starts each pass with one line, and an agent given that line needs nothing else: the flow `/work pass` holds the rest, and the work item's `scope.md` and `progress.yaml` hold the state.

| Pass | The line the owner gives | What the agent does |
|---|---|---|
| 0 plan | `Run /work pass 0 on <request or WI-NNN>.` | Runs `/work start` to scope and plan the work item, tiers every activity and task, and stops for the owner's approval of the plan. One agent; nothing to claim yet |
| 1 specify | `Run /work pass 1 on WI-NNN as a medium worker, id <id>.` | Loops: picks an activity waiting for `medium`, claims it, does its medium tasks, writes its low tasks out to the low standard (or does them where the stop-pushing-down rule says so), then hands it down to `low` or completes it. Stops when no activity waits for `medium` |
| 2 execute | `Run /work pass 2 on WI-NNN as a low worker, id <id>.` | Loops: picks an activity waiting for `low`, takes it over (or claims it, if it was planned `low` in pass 0 and has no branch yet), works its tasks in order, runs each `done_when`, and completes it. On any escalation trigger it escalates and moves on. Stops when no activity waits for `low` |

Give the same line to as many agents as there are activities to share: a pool of medium agents for pass 1, a farm of low agents for pass 2. Each needs its own id. `/work dispatch WI-NNN --pass <n> [workers]` starts them, each on the model mapped to the pass's tier.

How an agent knows which work is its pass's, and how a pool avoids collisions:

- An activity's `capability_tier` says which tier it waits for. A pass-1 agent considers only activities at `medium`; a pass-2 agent only those at `low`. An `escalated` activity waits for the tier in `escalated_to`. Dependencies still apply: an activity whose `depends_on` is not complete is skipped.
- With `coordination: github`, a handover or escalation is on the activity's claim branch, not yet on base, so an agent also reads `claim.mjs list WI-NNN` for activities handed down or escalated to its tier, and takes them over.
- Within an activity, a task's `capability_tier` says who does it. A pass-1 agent does the `medium` tasks and specifies the `low` ones; a pass-2 agent does only the `low` ones and escalates if it meets anything else.
- Collisions are prevented by the claims AAW already has. Every agent claims through `bin/claim.mjs`; the branch `wi/<activity-id>` can be created, or taken over after a handover, by exactly one worker, and the rest get exit 3 and pick another activity. With `coordination: files`, the lock file does the same in one checkout.
- A pass can run while another is still going: an activity handed down in pass 1 is ready for pass 2 at once. Starting pass 2 early just means fewer activities are waiting for it.

## Recording the tier

A new optional field, `capability_tier: high | medium | low`, on activities and tasks.

- On a task it is the tier expected to do the task. A task without one takes its activity's tier.
- On an activity it is the tier the activity waits for next. It starts at the tier of the first pass that has work in it (usually `medium`), moves down to `low` when the specify pass hands it down, and moves up when a task is escalated. The check reports an activity tiered below any of its open tasks.
- An activity or task without a tier is untiered: any agent may take it, exactly as today. Existing work items are unaffected.
- An agent takes activities waiting for its own tier, and never one waiting for a higher tier. `claim.mjs claim --tier <tier>` refuses any other. A higher tier may take a lower-tier activity only when the owner or the dispatch says so, by claiming without `--tier`, because doing low-tier work at a higher tier spends what the 80/20 heuristic saves.

## The low-tier spec standard

A task may be marked `low` only when its spec meets all of these. Each is something a reviewer, or the check, can see on the page without judgement.

1. Steps: an ordered list in `steps`, one action each, in the imperative.
2. Values: every value the task writes is in the spec, or is copied from a source named by path and heading or line. The spec never asks the executor to describe, summarise, decide, choose, assess, design or improve.
3. Files: every file the task reads is in `reads`, and every file it may change is in `writes`. Changing any other file is a stop.
4. Done when: `done_when` names a command and its expected result (see below), so nobody judges whether the task is right.
5. Stops: the conditions that end the task early are written down in `stop_if`, beyond the standard escalation triggers below.

```yaml
- id: WI-012-A3-T2
  title: Add the bindings for the two catalogue folders
  capability_tier: low
  reads: [.agents/skill-bindings.toml]
  writes: [.agents/skill-bindings.toml]
  steps:
    - "Under [suite.catalogue] add: sectionDir = \"../sections\""
    - "Under [suite.catalogue] add: entryDir = \"../entries\""
  done_when:
    run: "node .agents/skills/catalogue/bin/check.mjs"
    expect: "exit 0"
  status: pending
```

`expect` takes one of: `exit <n>`, `stdout empty`, `stdout equals <text>`, `stdout contains <text>`. A task can give a list of checks under `done_when`; all must hold. `bin/done.mjs <task-id>` runs them and exits 0 only when every one holds. The commands come from a reviewed plan in the repository, never from anything the executor reads along the way.

The medium standard is lighter: the activity names its product and quality criteria, its inputs, the decisions it rests on, and a `done_when` check where one exists. Judgement within that frame is the medium tier's job.

## When to stop pushing down

Specifying a task for the tier below costs output too. A tier does a task itself, instead of specifying it for the tier below, when the spec would cost about as much as the work. The test is written down so that two planners reach the same answer:

> Push a task down only when its spec, in lines, is no more than half the output it describes, in lines written or changed, counted over every task that uses the spec.

- The copy test is the clearest case. When the exact spec would contain the output, such as one sentence to add or one value to change, writing the spec is doing the task. Do it.
- Fan-out is what makes pushing down pay. One spec that nine page-writing tasks share is cheap per page.
- The ratio is a workspace setting, `capability_tiers.push_down_ratio`, default `0.5`.
- The planner judges the ratio by eye. Nothing is counted or recorded for it.

This plays the part the two-minute rule plays in Getting Things Done: an explicit threshold below which planning the work costs more than doing it.

## The 80/20 heuristic

Aim for about 80% of a work item's work to be done by the low tier, because it is fully specified, and about 20% by the medium and high tiers doing the reasoning and planning. It is a heuristic for how far to push work down, not a number to compute: no agent measures it, records it or reports on it, because spending tokens on the measure would eat what it saves.

Use it as a prompt when planning. If most of an activity is staying at `medium`, ask whether a shared spec would move it down: a set of small edits that each fail the stop-pushing-down rule alone often passes it once they share one spec. If a pass-2 farm keeps escalating, the specs are too thin, and the 80% was pushed too far.

## Escalation: fail fast at every tier

An agent stops as soon as the work needs judgement its tier does not carry. It does not guess, and it does not finish the parts it is unsure of.

Triggers for a low-tier agent, each one mechanical:

- a step needs a value the spec does not give;
- a step would change a file not in `writes`;
- a file in `reads` is missing, or does not match what the spec says it holds;
- an identifier the spec gives is already used;
- `done_when` fails twice;
- the spec contradicts itself or a named source.

Triggers for a medium-tier agent: the activity needs a decision of record that is not in `decisions.md`, a change to the product breakdown or the activity graph, a choice between sources that disagree, or anything its product's quality criteria do not cover. A high-tier agent escalates to the owner when a decision or acceptance is the owner's: that is the existing `actor: human` and `awaiting_human`.

What the agent does:

1. Keep the tasks it finished; leave uncommitted changes to the task it stopped on out of the commit.
2. Set the task `status: escalated` and `escalated_to` the next tier up. The activity takes `status: escalated` and `escalated_to` the highest tier any of its open escalations needs.
3. Add an entry to the work item's `escalations` list, with the question that would unblock it:

```yaml
escalations:
  - id: WI-012-E1
    activity_id: WI-012-A6
    task_id: WI-012-A6-T1
    from_tier: low
    to_tier: medium
    trigger: missing_input      # judgement | missing_input | check_failed | out_of_scope | conflict
    question: "The spec says take the Purpose paragraph from the overview page, which has none for section 3."
    raised_by: agent-012-3
    raised_at: "2026-12-18T02:10:00Z"
    resolved_by: null
    resolved_at: null
    resolution: null            # respecified | done_at_tier | escalated
```

4. Hand the activity up (below), then stop and report.

The tier that picks it up has three answers:

- `respecified`: it answers the question in the spec, sets the task back to `pending` and `escalated_to: null`, and the activity goes back down to its own tier. This is the usual answer, and it fixes the spec for every later task that shares it.
- `done_at_tier`: the stop-pushing-down rule says the fix is not worth specifying, so it does the task itself and clears `escalated_to` on the task and, once no escalation on it is open, the activity.
- `escalated`: it needs more judgement still, and escalates again, from medium to high or from high to the owner.

Escalations are part of the plan's evidence. A spec that keeps escalating is a planning defect. The `escalations` list holds what a count by trigger and tier needs, but `/work flow` does not count them yet (see What changed in AAW below).

## Claims

With `coordination: files`, the holder records the escalation in `progress.yaml` first and then deletes its lock, as the release order already requires.

With `coordination: github`, moving an activity between passes is a tier-gated handover of the claim branch, in either direction, so the next holder keeps the commits and the draft pull request. One activity has one branch and one pull request across all its passes.

- `claim.mjs claim` takes `--tier <high|medium|low>` (or `WORK_WORKER_TIER`) and records it in the claim commit as `Work-Holder-Tier`.
- `claim.mjs handover WI-NNN-AN --to <tier> --reason <text>` is for the holder only. It pushes a commit carrying `Work-Handover-To` and `Work-Handover-Reason`, which ends the holder's lease at once. The specify pass uses it to hand an activity down (`--to low`); any tier uses it to escalate (`--to` a higher tier). `claim.mjs escalate` is the same command with the next tier up as the default.
- `claim.mjs takeover` succeeds on a handed-over claim without waiting for expiry, but only for a worker whose `--tier` is at or above `Work-Handover-To`. A lower-tier worker is refused with exit 3, as for a live claim. Dispatch starts the cheapest model that qualifies.
- `claim.mjs list` shows "handed down to low" or "escalated to medium", with the reason, beside the holder.

- `claim.mjs claim --tier <tier>` reads the activity's `capability_tier` from `progress.yaml` on the base branch, and refuses with exit 3 when it is another tier. A worker that states no tier is not gated, so untiered work and owner overrides behave as before.

The scripts read `progress.yaml` with `bin/yaml-lite.mjs`, a small reader for the YAML a work item uses, so the skill keeps no dependencies. It refuses anchors, aliases and tags rather than misread them.

## Checks

The work check reports these, for open work items that use tiers:

| Finding | Level |
|---|---|
| A `low` task without `steps`, `writes` or `done_when`, once its activity waits for `low` (before that, the specify pass has not written it yet) | error |
| An activity tiered below one of its open tasks | error |
| A task or activity `escalated` without `escalated_to`, or without an open entry in `escalations` | error |
| A task or activity that keeps `escalated_to` once it is no longer `escalated` | error |
| An escalation whose `to_tier` is not above its `from_tier` | error |
| A work item in `review`, or an activity completed, skipped or abandoned, with an open escalation | error |
| A `low` task whose steps use a judgement word: describe, summarise, decide, choose, assess, design, improve, appropriate, as needed, where relevant, if necessary | warning |
| `capability_tiers` in `.aaw-config.yaml` with a key other than the three tiers and `push_down_ratio`, or a ratio outside 0 to 1 | error |

## Mapping models to tiers

The skill never names a model. A workspace maps its own, and `/work dispatch` starts each worker on the model for the tier of the activity it is given:

```yaml
# .aaw-config.yaml
capability_tiers:
  high: <your most capable model>
  medium: <your mid-range model>
  low: <your fastest, cheapest model>
  push_down_ratio: 0.5
```

When a model changes, the workspace changes one line. When a new model is strong enough to move work down a tier, the plan's tiers are what change, and the escalation counts show whether the move held.

## A worked example

An epic adds a catalogue to a documentation repository: renumber the work item, set up the catalogue folders and bindings, write a rule change, write pages for sections and entries, fix a parser in a tool, and integrate at the end.

| Activity | Tier | Why |
|---|---|---|
| Renumber the work item | `low` | Exact `git mv`, a find and replace, a `grep` that must list one file |
| Catalogue folders and bindings | `medium` as written; `low` once the README text is in the spec | The bindings and register lines are given verbatim. Three short README pages are not, and by the copy test the specifier writes them rather than spec them |
| One-sentence amendment to a catalogue rule | Done by the specifier | The spec would contain the sentence: the copy test says do it |
| Section pages | `low` only if each Purpose paragraph is copied from a named heading | "One paragraph taken from the overview page" is summarising, which is judgement |
| Entry pages | `medium` activity with `low` tasks | Entry pages that are all front matter from a register: low, and nine pages share one spec. Reading code to describe a component in plain terms is medium. Running the catalogue check and comparing its output is low |
| Decision records | `medium` | Writing a decision's context and consequences is judgement, even when the decision itself is made |
| Parser fix and test | `medium` | Code change and a new test |
| Integrate | `low`, owner step `human` | Add a binding line and table rows, run the catalogue check and compare with the expected results. A mismatch is an escalation, not a fix |
| Final quality check | `high`, assigned by the owner | Judging the whole against the plan |

Run through the three passes, the plan pass sets those tiers, the specify pass writes the register-based entry pages' shared spec and the README text and does the decision records, parser fix and code-reading entry pages itself, and the execute pass does the renumber, the bindings, the register-based entry pages, the integration steps and every check run.

Three things show up in a breakdown like this. Most of the cost sits in a few medium activities. Several low-tier candidates fall short only because one value is described rather than given, so the cheapest fix is often to the spec. And the escalation triggers make the gaps visible the first time a low-tier agent meets them, instead of leaving them to be guessed.

## What changed in AAW

- Schema (work-ontology 1.2.0): `capability_tier`, `escalated_to`, `reads`, `writes`, `steps` and `done_when` on tasks; `capability_tier` and `escalated_to` on activities; `escalated` added to the task and activity status lists; an `escalations` list and an `Escalation` definition on the work item. All optional; older files stay valid.
- `/work pass <n>` (new flow, `references/tiers.md`): the three passes, the low standard, the stop-pushing-down rule and escalation.
- Planning flow: is the plan pass; tiers each activity and task.
- Progress and next flows: take activities by tier. Dispatch takes `--pass <n>` and starts each worker on its tier's model.
- `bin/claim.mjs`: `--tier`, a tier-gated `claim` and `takeover`, `handover` and `escalate`, tiers in `list`.
- `bin/done.mjs` (new) and the work check findings above.
- Not yet: flow measures of escalations by tier and trigger. The `escalations` list already holds what they need.
