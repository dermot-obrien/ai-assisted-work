# Passes and capability tiers

Tiers name capability, not models; `capability_tiers` in `.aaw-config.yaml` maps them.

## `/work pass <n>`

| Pass | Name | Tier | Start line | Does |
|---|---|---|---|---|
| 0 | plan | high | `Run /work pass 0 on <request or WI-NNN>.` | `/work start`; set `capability_tier` on activities (tier waited for) and tasks (who does it). Stop for approval |
| 1 | specify | medium | `Run /work pass 1 on WI-NNN as a medium worker, id <id>.` | Per activity: claim, do medium tasks, specify low ones (or do them, see below), then set `capability_tier: low` and `claim.mjs handover --to low`, or complete |
| 2 | execute | low | `Run /work pass 2 on WI-NNN as a low worker, id <id>.` | Per activity: take over or claim, follow the steps, `bin/done.mjs <task>` must exit 0, complete |

Yours: `capability_tier` your tier and `pending`, or `escalated_to` your tier. With github, also what `claim.mjs list` shows handed or escalated to you; take it over, as its branch holds the plan. Stop when none is.

## Low standard

A low task has `steps` (one action each, no judgement words), `reads`, `writes` (nothing else changes), `done_when: {run, expect: exit <n> | stdout empty | stdout equals|contains <text>}` (or a list) and any `stop_if`. Every value is given or named by source.

Do it yourself, not specify it, when the spec exceeds `push_down_ratio` (0.5) of the output over every task sharing it, or would contain the output. Aim for about 80% at low; never measure it.

## Escalate, fail fast

Stop, never guess, when work needs more judgement. Low: a value not given, a file outside `writes`, a `reads` file missing or unlike the spec, an id taken, `done_when` failing twice, a contradiction. Medium: a decision not in `decisions.md`, a change to products or activities, conflicting sources. High: the owner's call (`awaiting_human`).

Commit finished tasks. Set task and activity `status: escalated` and `escalated_to` the next tier up, which becomes the activity's `capability_tier`. Append to `escalations`: `{id: WI-NNN-E<n>, activity_id, task_id, from_tier, to_tier, trigger: judgement|missing_input|check_failed|out_of_scope|conflict, question, raised_by, raised_at}`. Then `claim.mjs escalate <activity> --reason <text>` or release the lock, and report.

The higher tier sets `resolved_by`, `resolved_at` and `resolution`: `respecified` (task back to `pending`, activity back down), `done_at_tier` or `escalated`.
