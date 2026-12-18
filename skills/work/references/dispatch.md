# Dispatch

Run a planned work item across parallel workers in separate checkouts using [github.md](github.md). Syntax: `/work dispatch WI-NNN [--pass 1|2] [workers]` (defaults to available activities, capped at 5; never more than 10).

## Preconditions

Stop and report if any fails:
1. `coordination: github` is set in `.aaw-config.yaml` (otherwise offer to set it or run `/work progress` in one checkout).
2. `work_items_path` is inside the repository.
3. `scope.md` and `progress.yaml` exist (`plan.md` is optional), every activity declares `produces`, and the user approved the plan.
4. The remote is reachable and pushable (`git ls-remote`).

## 1. Choose shape and publish plan

Ask once (recommending trunk unless the feature cannot land behind a flag), set `status: in_progress`, and push:
- Trunk (default): push planning branch `wi/WI-NNN-<slug>` and open a PR into `base_branch`. Wait for a human to merge it before starting workers.
- Integration (exception, where workspace rules allow): push `wi/WI-NNN-<slug>` with the plan as its first commit and set `artifacts.base` to it. Workers can start immediately.

## 2. Mirror to issues (when `issues: github`)

If GitHub access (MCP or `gh`) is available, search for `WI-NNN` first to update rather than duplicate:
- Create the tracking issue and one sub-issue per activity (formats in [github.md](github.md)).
- Assign `actor: human` sub-issues to the named person or leave for the user.
- Record URLs in `artifacts.issue` and each activity's `issue`, and push to the plan's branch.

If GitHub access is unavailable, skip and inform the user; branches and PRs carry the work alone.

## 3. Launch workers

Start at most one worker per currently available activity, with unique IDs (`agent-<num>-<n>`, e.g. `agent-012-1`), using the highest available method:
1. Sub-agents with isolated worktrees
2. Separate cloud or background sessions on the repo
3. Issue-assigned coding agent: run `claim.mjs claim <activity> --worker <its-id>` first, then assign the sub-issue naming branch `wi/WI-NNN-AN`
4. Manual fallback: print the prompt and `git worktree add ../WI-NNN-w<n>` commands

Worker prompt:
```
Run /work progress WI-NNN with coordination: github. Your worker id is <id>.
Base: <base branch>. Claim with the work skill's bin/claim.mjs. Work activities until
none is available to you, then stop and report what you finished and what is blocked.
```

With `--pass <n>`, launch workers only for activities waiting for that pass's tier, on the model `capability_tiers` maps to it, with the pass start line from [tiers.md](tiers.md) as the prompt.

## 4. Watch, refill and close

Report status via `/work status WI-NNN` and refill workers as merges unblock downstream activities:
- Trunk: report ready PRs and what each merge unblocks; humans merge.
- Integration with `integration_merge: agent`: have a second agent review ready PRs against product quality criteria, merge into the integration branch once checks pass, and launch workers for newly unblocked activities. Never merge into `base_branch`.

When all activities are `completed` on base:
- Trunk: close the tracking issue and set the work item `done` (or `idle` if `ongoing: true`, or `review` if any product is unaccepted) in a final small PR.
- Integration: open one PR from `wi/WI-NNN-<slug>` into `base_branch` containing the product breakdown, quality criteria and `Closes #<tracking-issue>`, with a final commit setting all products `accepted` and the work item `done` (or `idle` if `ongoing: true`). A human merges it.
