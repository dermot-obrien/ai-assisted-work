# Command reference

Every command this repository ships, checked against its `--help`. Skills are invoked in your agent (`/work start`, `/work progress` and so on) and are described in [Skills](../skills/index.md); this page covers what runs in a shell.

- [skills.mjs](#skillsmjs), the installer
- [Post-install checks](#post-install-checks)
- [claim.mjs](#claimmjs), activity claims as branches
- [done.mjs](#donemjs), a task's mechanical done check
- [Repository scripts](#repository-scripts)

Exit codes follow one rule throughout: 0 success, 1 a problem was found or the operation failed, 2 a usage or environment error.

The `aaw` command (`aaw install`, `aaw status`, `aaw claim` and the rest) was removed in 5.0.0. Its work is done in the agent by the `work` skill and its eight flows, listed in [the work skill page](../skills/work.md). A workspace that still needs the old command pins the `v4.0.0` tag.

## skills.mjs

The installer is one file with no dependencies, `bin/skills.mjs`. Run it with Node.js 18 or newer, from a clone of this repository or from a copy kept in the workspace:

```
node .ai-assisted-work/bin/skills.mjs <command> [flags]
```

| Command | Does |
|---------|------|
| `list [--bundle <file\|dir>] [--json]` | The bundle's skills, `●` for those installed in this workspace and `○` for the rest |
| `install [<name>...] [--bundle <file\|dir>]` | Install the skills named, or every skill in the bundle |
| `install --repo <url> [--ref <tag>] [--path skills/<name>] [--name <skill>]` | Install one skill from a repository of its own. `--path` defaults to `skills/<name>`, and `--name` to the repository's name |
| `sync [--locked]` | Install what `.agents/skills.json` declares, record each commit in the lock, and remove any skill it installed that the file no longer lists. `--locked` installs the commits already in the lock, as a session start should |
| `update [<name>...]` | Fetch each installed skill again, or the ones named, and reinstall it |
| `check` | `✓` or `✗` per installed skill. Exit 1 when one changed since it was installed or is missing |
| `remove <name>...` | Remove the installed copies, their `.claude/skills/` links and their lock entries |
| `help` (or `--help`) | The usage, including the format of `.agents/skills.json` |

| Flag or variable | Effect |
|------------------|--------|
| `--bundle <file\|dir>` | The bundle to read: a `bundle.json`, or the folder holding one. Default: the `bundle.json` beside the script's repository |
| `--workspace <dir>` | The workspace to install into. Default: the git root above the current directory, else the current directory |
| `--from <folder>` | Install from copies on this machine, with no network: a folder of skill folders, or of repository clones |
| `--copy` | Copy into `.claude/skills/` instead of linking |
| `--no-check` | Skip each installed skill's post-install check after `install` or `sync` |
| `--dry-run` | Say what would be installed, and change nothing |
| `SKILLS_BASE_URL` | Clone from a mirror: each repository comes from `<base>/<repository>.git` |

Skills go to `.agents/skills/<name>`, linked from `.claude/skills/<name>` when `.claude/` exists (a directory junction on Windows). The lock is `.agents/skills.lock.json`, and `.agents/.skill-sources/` holds the clones; gitignore the clones and commit the lock. The format of `.agents/skills.json` is in [Installing the skills](../../DEPLOYMENT.md#declare-a-workspaces-skills).

Errors are printed as `skills: <message>`; see [Troubleshooting](../troubleshooting.md#skillsmjs).

## Post-install checks

The `work` skill ships `bin/check.mjs`, which tests the workspace configuration it depends on. Run it from the workspace root:

```
node .agents/skills/work/bin/check.mjs
```

`work`'s check reads `.aaw-config.yaml` when it is there, and the defaults when it is not (a missing file is a warning). It checks:

- The configuration: that `work_items_path` and `initiatives_path` resolve to folders and not to files (a missing folder is only a warning, since `work` creates it on first use); that a `deliverables_register`, when set, exists; that `mode`, `coordination`, `issues` and `integration_merge`, when set, hold known values; that with `coordination: github` the work items are inside the repository (and, as a warning, that the workspace is the root of a git checkout); and that `capability_tiers` holds only `high`, `medium`, `low` and a `push_down_ratio` above 0 and at most 1.
- Each open work item (not `done` or `abandoned`) under `work_items_path`, as warnings: a `schema_version` below 4, legacy `scope-ai.md` or `research.md`, and more than 15 completed activities in `progress.yaml`. `/work progress` compacts older completed activities into `history.yaml` once an ongoing epic has more than 10, so the warning is a backstop for one that was not compacted.
- Each open work item that uses capability tiers: tier values, a low-tier task without `steps`, `writes` and `done_when` once its activity waits for low, an activity tiered below an open task, an escalated activity or task without `escalated_to` or an open entry in `escalations`, `escalated_to` left on work that is no longer escalated, an escalation that does not go up, and a completed activity or a work item in `review` with an open escalation. A low-tier step that uses a judgement word (describe, decide, choose and the like) is a warning.

It prints `warning:` lines, then one line per problem, then `work: ok` when there are no problems. Exit 0 with no problems (warnings allowed), 1 with any. `--help` (or `-h`) prints one line and exits 0. Any other argument exits 2.

`skills.mjs install` and `skills.mjs sync` run each installed skill's check from the workspace root after installing, print its lines indented under the install, and exit 1 if any check fails; `--no-check` skips them. To run every skill's check by hand the way an installer would, from a workspace with this repository cloned at `.ai-assisted-work/`:

```
node .ai-assisted-work/scripts/validate-bundle.mjs --run-checks . .ai-assisted-work
```

## claim.mjs

The `work` skill ships `bin/claim.mjs`, which holds activity claims as branches on the shared git remote, for workers in separate checkouts (`coordination: github`). The agent runs it as part of `/work progress`; you can run it by hand from any checkout of the workspace.

```
node .agents/skills/work/bin/claim.mjs claim    WI-012-A3 [--base <branch>] [--worker <id>] [--human] [--lease <minutes>] [--checkout]
node .agents/skills/work/bin/claim.mjs list     [WI-012]
node .agents/skills/work/bin/claim.mjs takeover WI-012-A3 [--worker <id>] [--checkout]
node .agents/skills/work/bin/claim.mjs handover WI-012-A3 --to <tier> --reason <text> [--worker <id>]
node .agents/skills/work/bin/claim.mjs escalate WI-012-A3 --reason <text> [--to <tier>] [--worker <id>]
node .agents/skills/work/bin/claim.mjs release  WI-012-A3 [--worker <id>]
```

| Command | Does |
|---|---|
| `claim` | Creates `wi/WI-012-A3` on the remote from the base branch, with an empty claim commit naming the holder and lease, pushed so that it succeeds only if the branch does not exist. `--checkout` switches to it |
| `list` | Every claim branch, or a work item's, with holder, last commit, lease and whether it has expired, by the system clock |
| `takeover` | Claims an expired or handed-over branch, building on its commits, only if it has not moved since it was read |
| `handover` | Ends your lease on a claim you hold and names the tier that may take it over, with the reason, as a commit on the branch. Used by a specify pass to hand an activity down to low |
| `escalate` | A handover to a higher tier: `--to` defaults to the tier above yours, which `--tier` or `WORK_WORKER_TIER` must give. From `high` there is nothing above: raise a blocker for a human instead |
| `release` | Deletes a claim branch you hold, or an expired one, only if it has not moved |

Options for all: `--remote <name>` (default `coordination_remote`, then `origin`), `--tier <high|medium|low>` (default `WORK_WORKER_TIER`) and `--json`. With capability tiers, a worker that states its tier may claim only an activity whose `capability_tier` on the base branch is that tier, and may take over a handed-over claim only at or above the tier it was handed to. After a handover or an escalation, record the move in `progress.yaml`. The base defaults to `base_branch`, then the remote's default branch. The lease is 60 minutes for an agent and 480 with `--human`, counted from the branch's newest commit. Exit 0 done; 3 held by another worker, still live, or lost a race; 1 a problem such as no remote or a missing base; 2 usage.

## done.mjs

The `work` skill ships `bin/done.mjs`, which runs a task's `done_when` check: the mechanical test that a low-tier task is finished ([Capability tiers](../concepts/capability-tiers.md)). A low worker runs it before it completes a task, and the task is done only on exit 0. Run it from the workspace root:

```
node .agents/skills/work/bin/done.mjs WI-012-A3-T2 [--file <progress.yaml>] [--json]
```

Without `--file`, it finds the work item's `progress.yaml` under `work_items_path` in `.aaw-config.yaml` (default `./change/work-items/`). Each check's `run` runs in a shell from the workspace root, and its `expect` is `exit <n>`, `stdout empty`, `stdout equals <text>` or `stdout contains <text>`; with a list, every check must hold. It prints the task's id with `done` or `not done`, and each failing check with what it printed. Exit 0 done; 1 not done; 2 usage, no `progress.yaml` found, or a task with no usable `done_when`, which is a cue to escalate. Needs Node.js 18 or newer.

## Repository scripts

These live in this repository's `scripts/` and are what CI runs. They need no install except `test-work-schema.mjs` and `test-tiers.mjs`, which need `npm ci` first.

| Command | Checks | Exit |
|---------|--------|------|
| `node scripts/validate-skills.mjs [skillsRoot]` | Each `SKILL.md` against the Agent Skills specification: front matter, name and description limits, relative links, and body size (warnings above 500 lines or about 5,000 tokens). Default root `./skills` | 1 on any error |
| `node scripts/validate-bundle.mjs [bundleDir ...]` | `bundle.json` against `schemas/bundle.schema.json`, and against the skills it lists: names, versions, purls, requires, check files, ontology | 1 on any error |
| `node scripts/validate-bundle.mjs --run-checks <workspace> [--skills <dir>] [bundleDir]` | Runs each listed skill's post-install check in the workspace, with `SKILL_DIR` set. Skills default to `<workspace>/.agents/skills` | 1 if any check fails |
| `node scripts/validate-bundle.mjs --instance <file.json> --schema <$id\|file>[#pointer]` | Validates any JSON file against a schema | 1 on errors, 2 on usage |
| `node scripts/test-work-schema.mjs` | The skill's YAML templates and their annotated copies in `docs/templates/` against `schemas/work.schema.json`, and cases the schema must refuse | 1 on failure |
| `node --test scripts/test-skills.mjs` | The installer | 1 on failure |
| `node --test scripts/test-claim.mjs` | `claim.mjs` against a bare remote and separate clones, including six clones racing for one activity | 1 on failure |
| `node --test scripts/test-tiers.mjs` | Capability tiers: the skill's YAML reader against the `yaml` package on every YAML file here, `done.mjs`, and the tier findings in `check.mjs` | 1 on failure |
| `node scripts/extract-skill.mjs <skill> <out-dir> [--owner <owner>]` | Builds one skill as a repository of its own, with its history, licences, validators, `bundle.json` and CI, and tags it. Pushes nothing. CI's extraction job runs it for each skill | 1 on failure |
| `node scripts/tag-skill-releases.mjs [--create \| --push] [--root <dir>]` | Prints each skill whose current version has no `<skill>--v<version>` tag. `--create` writes the missing annotated tags. `--push` writes them and pushes each new tag. The Release workflow runs `--push` on `main` | 1 when a version disagrees or `CHANGELOG.md` has no heading for that version |
| `node --test scripts/test-tag-skill-releases.mjs` | The skill-release tagger | 1 on failure |

`validate-bundle.mjs` also takes `--schemas <dir>` in any form, to load more schemas, and `--help`. `validate-skills.mjs` takes `--help`.

`npm test` at the repository root runs the work schema test, the installer test, the claim test, the tiers test and the skill-release tagger test.
