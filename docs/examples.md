# Examples

Where to find worked examples and the templates the skills fill in.

## Start small

The [quick start](quick-start.md) builds a two-activity work item, `WI-001 Onboarding checklist`, by hand in step 5. It is the smallest `progress.yaml` the skill accepts at `schema_version: 4`: one product, one agent activity, and one human activity that waits on it.

## A real work item

[change/work-items/WI-001-agent-configuration/](../change/work-items/WI-001-agent-configuration/)
is a finished work item from this repository's own history, with every document an intervention produced at the time: `scope.md`, `scope-ai.md` (since folded into `scope.md`), `plan.md`, `progress.yaml`, `changes.md`, and a deliverable under `deliverables/`. It predates product-based planning, so its
`progress.yaml` is `schema_version: 2`, with no `produces` on its activity.

[change/work-items/WI-research-speckit-analysis.md](../change/work-items/WI-research-speckit-analysis.md)
is a research write-up of the kind discovery produces.

## Worked examples

| File | Shows |
|------|-------|
| [/work start worked examples](examples/start-examples.md) | A development, an architecture and a consultancy intervention, which phases ran and what each left behind, and a chore for contrast |
| [/work initiative worked examples](examples/initiative-examples.md) | A research, a platform and an enabler initiative, and when not to create one |
| [Lock files and changelog format](reference/locks.md) | A lock file, the lock protocol and the JSON Lines changelog format |

## Annotated templates

Every field is explained in a comment where it appears. The installed skill under `skills/work/assets/templates/` ships minimal YAML skeletons only, to keep agent context small.

| Template | Used for |
|----------|----------|
| [progress.yaml](templates/progress.yaml) | A work item's state: deliverables, activities, tasks, blockers |
| [scope.md](templates/scope.md) | Single living brief and cold-start agent memory (replaces `scope-ai.md`) |
| [plan.md](templates/plan.md) | Optional human-readable product breakdown, product flow and activities |
| [discovery.md](templates/discovery.md), [decisions.md](templates/decisions.md) | Discovery findings from `inputs/` and workspace/web, and decisions |
| [changes.md](templates/changes.md), [notes.md](templates/notes.md) | A pull request summary; session notes |
| [D01-template.md](templates/deliverables/D01-template.md) | A deliverable |
| [initiative-progress.yaml](templates/initiative-progress.yaml), [initiative-scope.md](templates/initiative-scope.md) | An initiative |
| [objective-progress.yaml](templates/objective-progress.yaml), [cadence.yaml](templates/cadence.yaml) | The optional OKR layer |
| [weekly-checkin-page.md](templates/weekly-checkin-page.md) | Low-friction Confluence check-in template for weekly team and personal reporting |

## Configuration examples

- An example `.aaw-config.yaml`: [Configuration](reference/configuration.md#aaw-configyaml)
- A deliverables register mapping: [Configuration](reference/configuration.md#deliverables_register)
- A `bundle.json`: [Skill bundles](integration/skill-bundles.md#bundlejson), and this
  repository's own [bundle.json](../bundle.json)
