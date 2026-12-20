# Skills

This repository holds one standalone skill, `work`, and the installer for standalone skills. The skill depends on no other, and installs with `bin/skills.mjs` ([Installing the skills](../../DEPLOYMENT.md)).

| Skill | Version | Use it to | Writes |
|-------|---------|-----------|--------|
| [work](work.md) | 3.12.4 | Work items: [`/work start`](work.md#start-work-start) triages and plans, [`/work progress`](work.md#progress-work-progress) executes one claimed activity at a time, [`/work status`](work.md#status-work-status) reports, [`/work next`](work.md#next-work-next) presents the next task, [`/work flow`](work.md#flow-work-flow) reads flow measures from the records, [`/work pass`](work.md#pass-work-pass) plans, specifies or executes by capability tier, [`/work initiative`](work.md#initiative-work-initiative) groups work items under a goal, [`/work dispatch`](work.md#dispatch-work-dispatch) runs a plan with parallel agents through branches and pull requests | work item and initiative folders, `progress.yaml`, locks, deliverables |

The version is the skill's `metadata.version`, also listed in `bundle.json`.

## Using it

Invoking. Type `/work` followed by any arguments, or describe the job and let the agent choose: the skill's description says when to use it. It takes an id (`WI-017`, `IN-002`), a pass number (`/work pass 1 WI-017`), a period (`/work flow 2027-Q1`) or free text; the one flag is `--pass <1|2>` on `/work dispatch`.

Configuration. `work` reads `.aaw-config.yaml` at the workspace root:
`work_items_path`, `initiatives_path`, and `deliverables_register` where set. With no config
it falls back to `./change/work-items/` and `./change/initiatives/`. Every key is in
[Configuration](../reference/configuration.md).

Runtime. `work` is instructions only and needs nothing installed. Its scripts, `bin/check.mjs`, `bin/claim.mjs` and `bin/done.mjs`, need Node.js 18 or newer, and `claim.mjs` also needs git.

Post-install check. The skill has `bin/check.mjs`, which confirms the configuration it
depends on. See [Commands](../reference/commands.md#post-install-checks).

Structure. The skill folder holds `SKILL.md` (what the agent loads), `references/` (longer
procedure, loaded only when needed), `assets/` (templates it copies) and `bin/` (scripts).
The `SKILL.md` stays short on purpose; this documentation is for people.

## A typical flow

```
/work initiative   (optional) a goal and a container
/work start         triage; for an intervention: intake, discovery, scope, plan
/work progress      claim an activity, work its tasks, advance its product; repeat
/work pass 0|1|2    instead, with capability tiers: plan, specify or execute one pass
/work dispatch      instead of one progress loop: several agents, each in its own checkout
/work status        at any point: what is in flight, blocked, stale or parallelisable
/work next          at any point: what to pick up next, with context
/work flow          at any point: flow velocity, time, load and distribution from the records
```

## Skills that used to live here

Seven skills that this repository once shipped or listed in its `bundle.json` have moved out to their own bundles: `markdown-deck`, `model`, `pattern`, `use-case`, `cross-reference`, `quarter-planning` and, on 13 October 2026, `thread`. A skill taken from this repository names it as its origin, with the commit it was taken from, in its own `NOTICE`. None of them is listed in `bundle.json` now; a workspace that wants one declares it by its own repository in `.agents/skills.json` ([format](../../DEPLOYMENT.md#declare-a-workspaces-skills)).
