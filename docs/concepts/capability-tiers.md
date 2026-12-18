# Capability Tiers (proposed)

> Status: proposed in DD-19. Nothing here is in the `work` skill, the schema or the scripts yet. This page is the proposal to review; the field names, rules and defaults are what the implementation would follow once it is accepted.

Agents differ in what they can be trusted to work out for themselves. A highly capable model can plan, weigh options and decide; a less capable one is fast and cheap, and reliable only when nothing is left to interpret. AAW already has three levels of work: the work item, its activities and their tasks. Capability tiers line those levels up with three kinds of agent, so that judgement is spent once, high up, and the bulk of the doing runs at the lowest tier that can do it exactly.

The framework names tiers, never models. Models change every few months; what each tier is trusted to do does not. A workspace maps its current models to tiers in `.aaw-config.yaml`.

## The three tiers

| Tier | Role | Owns | Hands down |
|---|---|---|---|
| `high` | Planner | Scope, the product breakdown, the activity graph, decisions of record, final quality checks | Activities specified to the medium standard |
| `medium` | Analyst and specifier | Anything interpretive at activity level: reading code or sources and mapping them, writing content that needs judgement, small fixes | Tasks specified to the low standard, where the stop-pushing-down rule says it pays |
| `low` | Executor | Tasks whose every value, path and check is written down | Nothing. It stops and escalates instead of interpreting |

A person sits above `high`: decisions only the owner can make stay `actor: human`, as they are today.

The rule that runs through all three is push down, escalate up. A tier pushes work down as far as the spec allows, and an agent at any tier stops the moment the work needs more judgement than its tier carries, and hands it back up.

## Recording the tier

A new optional field, `capability_tier: high | medium | low`, on activities and tasks.

- A task without a tier takes its activity's tier.
- An activity's tier is at least the highest tier of its tasks, because one worker holds one activity. The check reports an activity tiered below one of its tasks.
- An activity or task without a tier is untiered: any agent may take it, exactly as today. Existing work items are unaffected.
- An agent takes the activities at its own tier first, and lower-tier activities only when none at its tier is available. It never takes one above its tier.
- Inside an activity it holds, a worker may hand its lower-tier tasks to a lower-tier sub-agent in the same checkout. It stays the holder and answers for the result; the sub-agent's escalations come back to it.

## The low-tier spec standard

A task may be marked `low` only when its spec meets all of these. Each is something a reviewer, or the check, can see on the page without judgement.

1. Steps: an ordered list in `steps`, one action each, in the imperative.
2. Values: every value the task writes is in the spec, or is copied from a source named by path and heading or line. The spec never asks the executor to describe, summarise, decide, choose, assess, design or improve.
3. Files: every file the task reads is in `reads`, and every file it may change is in `writes`. Changing any other file is a stop.
4. Done when: `done_when` names a command and its expected result (see below), so nobody judges whether the task is right.
5. Stops: the conditions that end the task early are written down, beyond the standard escalation triggers below.

```yaml
- id: WI-012-A3-T2
  title: Add the bindings for the four catalogue folders
  capability_tier: low
  reads: [.agents/skill-bindings.toml]
  writes: [.agents/skill-bindings.toml]
  steps:
    - "Under [suite.architecture] add: platformDir = \"../platforms\""
    - "Under [suite.architecture] add: contextDir = \"../contexts\""
  done_when:
    run: "python3 .agents/skills/architecture/bin/stage.py --doctor"
    expect: "exit 0"
  status: pending
```

`expect` takes one of: `exit <n>`, `stdout empty`, `stdout equals <text>`, `stdout contains <text>`. A task can list several checks; all must hold. `bin/done.mjs <task-id>` runs them and exits 0 only when every one holds. The commands come from a reviewed plan in the repository, never from anything the executor reads along the way.

The medium standard is lighter: the activity names its product and quality criteria, its inputs, the decisions it rests on, and a `done_when` check where one exists. Judgement within that frame is the medium tier's job.

## When to stop pushing down

Specifying a task for the tier below costs output too. A tier does a task itself, instead of specifying it for the tier below, when the spec would cost about as much as the work. The test is written down so that two planners reach the same answer:

> Push a task down only when its spec, in lines, is no more than half the output it describes, in lines written or changed, counted over every task that uses the spec.

- The copy test is the clearest case. When the exact spec would contain the output, such as one sentence to add or one value to change, writing the spec is doing the task. Do it.
- Fan-out is what makes pushing down pay. One spec that nine page-writing tasks share is cheap per page.
- The ratio is a workspace setting, `capability_tiers.push_down_ratio`, default `0.5`.
- A planner records the estimate when it is close: `spec_lines` and `output_lines` on the task. `/work flow` can later compare the estimate with the diff, so the ratio can be tuned from evidence.

This plays the part the two-minute rule plays in Getting Things Done: an explicit threshold below which planning the work costs more than doing it.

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
    question: "The spec says take the Purpose paragraph from the platforms page, which has none for PL-015."
    raised_by: agent-012-3
    raised_at: "2026-12-18T02:10:00Z"
    resolved_by: null
    resolved_at: null
    resolution: null            # respecified | done_at_tier | escalated
```

4. Hand the activity up (below), then stop and report.

The tier that picks it up has three answers:

- `respecified`: it answers the question in the spec, sets the task back to `pending` and `escalated_to: null`, and the activity goes back down to its own tier. This is the usual answer, and it fixes the spec for every later task that shares it.
- `done_at_tier`: the stop-pushing-down rule says the fix is not worth specifying, so it does the task itself.
- `escalated`: it needs more judgement still, and escalates again, from medium to high or from high to the owner.

Escalations are part of the plan's evidence. A spec that keeps escalating is a planning defect, and `/work flow` can count escalations by trigger and tier.

## Claims

With `coordination: files`, the holder records the escalation in `progress.yaml` first and then deletes its lock, as the release order already requires.

With `coordination: github`, escalation is a tier-gated handover of the claim branch, so the next holder keeps the commits and the draft pull request:

- `claim.mjs claim` takes `--tier <high|medium|low>` (or `WORK_WORKER_TIER`) and records it in the claim commit as `Work-Holder-Tier`.
- `claim.mjs escalate WI-NNN-AN --to <tier> --reason <text>` is for the holder only. It pushes a commit carrying `Work-Escalated-To` and `Work-Escalation-Reason`, which ends the holder's lease at once.
- `claim.mjs takeover` succeeds on an escalated claim without waiting for expiry, but only for a worker whose `--tier` is at or above `Work-Escalated-To`. A lower-tier worker is refused with exit 3, as for a live claim.
- `claim.mjs list` shows "escalated to medium" and the reason beside the holder.

`claim.mjs` stays free of a YAML parser: it records tiers and enforces the escalation handover. Which activity an agent may claim in the first place is decided by the `/work progress` flow from `progress.yaml`; the tier recorded in each claim commit lets a review see any breach.

## Checks

The work check gains these, for active work items:

| Finding | Level |
|---|---|
| A `low` task without `steps`, `writes` or `done_when` | error |
| An activity tiered below one of its tasks | error |
| A task or activity `escalated` without `escalated_to`, or without an open entry in `escalations` | error |
| An escalation whose `to_tier` is not above its `from_tier` | error |
| A work item in `review` or `done` with an open escalation | error |
| A `low` task whose steps use a judgement word: describe, summarise, decide, choose, assess, design, improve, appropriate, as needed, where relevant, if necessary | warning |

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

An epic adds a capability catalogue to an architecture repository: renumber the work item, set up the catalogue folders and bindings, write a platform rule change, write pages for platforms, capabilities and building blocks, fix a parser in a tool, and integrate at the end.

| Activity | Tier | Why |
|---|---|---|
| Renumber the work item | `low` | Exact `git mv`, a find and replace, a `grep` that must list one file |
| Catalogue folders and bindings | `medium` as written; `low` once the README text is in the spec | The bindings and register lines are given verbatim. Three short README pages are not, and by the copy test the specifier writes them rather than spec them |
| One-sentence amendment to a platform rule | Done by the specifier | The spec would contain the sentence: the copy test says do it |
| Platform and context pages | `low` only if each Purpose paragraph is copied from a named heading | "One paragraph taken from the platforms page" is summarising, which is judgement |
| Capability and building-block pages | `medium` activity with `low` tasks | Capability pages are all front matter from a register: low, and nine pages share one spec. Reading code to write technology-neutral building blocks is medium. Running the stage check and comparing its output is low |
| Decision records | `medium` | Writing a decision's context and consequences is judgement, even when the decision itself is made |
| Parser fix and test | `medium` | Code change and a new test |
| Integrate | `low`, owner step `human` | Add a binding line and table rows, run the stage tool and compare with the expected stages. A mismatch is an escalation, not a fix |
| Final quality check | `high`, assigned by the owner | Judging the whole against the plan |

Three things show up in a breakdown like this. Most of the cost sits in a few medium activities. Several low-tier candidates fall short only because one value is described rather than given, so the cheapest fix is often to the spec. And the escalation triggers make the gaps visible the first time a low-tier agent meets them, instead of leaving them to be guessed.

## What changes in AAW if this is accepted

- Schema: `capability_tier`, `escalated_to`, `reads`, `writes`, `steps`, `done_when`, `spec_lines` and `output_lines` on tasks; `capability_tier` and `escalated_to` on activities; `escalated` added to the task and activity status lists; an `escalations` list and an `Escalation` definition on the work item. All optional; older files stay valid.
- Planning flow: tier each activity and task; apply the spec standard and the stop-pushing-down rule.
- Progress and next flows: take activities by tier; fail fast on the triggers; escalate.
- Dispatch: start each worker on its tier's model.
- `bin/claim.mjs`: `--tier`, `escalate`, tier-gated `takeover`, tiers in `list`.
- `bin/done.mjs` (new) and the work check findings above.
- Flow measures: escalations by tier and trigger; spec estimates against diffs.
