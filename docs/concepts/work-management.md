# Work Management

## Work Hierarchy

Work is organised into four levels, from strategic to operational:

| Level | Term | Agile Equivalent | Time Horizon | Contains |
|-------|------|-------------------|--------------|----------|
| 4 (highest) | **Initiative** | Initiative (Jira Plans, Linear) | Several planning periods | Work Items |
| 3 | **Work Item** | Epic | One or more planning periods, one slice committed per period | Activities |
| 2 | **Activity** | Story | ≤ 1 sprint (2 weeks) | Tasks |
| 1 (lowest) | **Task** | Task | ≤ 1 day | — |

**Initiatives** are optional strategic containers that group related Work Items toward a shared goal. Work Items function independently with or without an Initiative parent. See [Initiatives](#initiatives) for details.

## Outcomes (OKRs) — optional layer

An optional, **context-free** outcome layer so work can ladder to measurable goals and a time-box can carry a goal. It is **orthogonal** to the hierarchy (not a fifth level): work items *advance* Key Results — they do not contain them.

| Concept | What it is | Horizon | ID |
|---|---|---|---|
| **Objective** | a qualitative outcome to pursue | quarter | `OBJ-{NNN}` |
| **Key Result** | measurable signal the Objective is being met (2-4 per Objective; leading or lagging) | quarter | `KR-{NNN}` |
| **Milestone** | a checkpoint toward a Key Result | monthly | `MS-{NNN}` |
| **Cadence** | a time-box (sprint / iteration / week) carrying a **Goal** | 1 wk - quarter | `SP-{NNN}` |

**Linkage (orthogonal):** Objective -> Key Results. A **Work Item** (or Activity) declares `advances_kr_ids: [KR-...]` — the KRs it moves (many-to-many). A **Cadence** carries a `goal` + `advances_kr_ids`, and pulls specific Activities/Tasks from in-flight Work Items for that period.

So an Initiative, which spans several planning periods, ladders to several Objectives. An Epic (a Work Item, which may span planning periods) advances each period's KRs through the slice committed in that period. A sprint or week goal is a step that advances a KR; it is not the Objective, so keep them distinct. The planning periods themselves, and any quarterly planning around them, come from a planning bundle or the organisation's own practice.

**Measures owned elsewhere:** where another system already defines the outcome measures, a Key Result cites one with `measure_ref` and adds the period and the owner. Its baseline, target and current then come from that measure, so the two never disagree.

This layer is optional and additive: work items function with or without it, and it carries no domain or tenant vocabulary (a host context maps its own Strategic Themes, value areas, etc. onto Objectives/KRs). Records live alongside work items, e.g. `objectives/OBJ-NNN/`. Templates ship with the `work` skill, at `skills/work/assets/templates/objective-progress.yaml` and `cadence.yaml`, beside the initiative templates, because an Objective is a strategic container like an Initiative.

The sprint cadence already exists as an optional `SP-NNN`. It stays optional. Its goal may cite outcome measure ids in `measure_ids`. A cadence may record capacity held back in `capacity_held_back`, and a framework's profile may add its own fields to it. A budget check belongs in a planning layer above. A catalogue need not exist.

## Work Items

A **work item** is a bounded unit of work with a clear outcome or deliverable. A work item has the following characteristics:

> **AI Agents:** Read [agent-boundaries.md](agent-boundaries.md) before working with work items. It contains critical rules about concurrency, lock handling, and boundaries that must not be violated.

## Quick Start

**Creating a new work item:**
```
/work start "Add user authentication to the API"
```

**Continuing work on an existing item:**
```
/work progress WI-001
```

**Checking status:**
```
/work status
```

See [Commands](#commands) for full list.

## Invoking Commands

Commands can be invoked using slash notation:

| Command | Purpose |
|---------|---------|
| `/work initiative` | Create new initiative (strategic container for work items) |
| `/work start` | Triage, then scope and plan a work item |
| `/work progress [WI-NNN]` | Execute work item (Implementation phase) |
| `/work status [WI-NNN \| IN-NNN]` | Check status of work items or initiatives |
| `/work next [WI-NNN]` | Identify next task to work on |
| `/work pass <0\|1\|2> WI-NNN` | One pass by capability tier: plan, specify or execute |
| `/work dispatch WI-NNN` | Execution with parallel agents in separate checkouts |
| `/work flow [IN-NNN \| WI-NNN] [period]` | Read flow measures from the work records |

**Note**: These are the eight flows of the one `work` skill; [docs/skills/work.md](../skills/work.md) lists every flow and its arguments.

---

## External Integration

Work items integrate with external systems for tracking and isolation:

### Tracker Ticket (Optional)

A ticket in another tracker, such as Jira, is optional. Link one only where the organisation requires it:

1. When `/work start` confirms the scope, it offers to link an existing ticket. When `/work progress` first runs on a work item whose `artifacts.jira` is null, it asks for the URL only if the organisation requires a ticket, and proceeds without one if you skip.
2. The URL is recorded in `progress.yaml` under `artifacts.jira`.
3. Keeping the ticket's status current is up to you, where your organisation expects it.

The work skill never creates a ticket.

### Git Branch

Each work item is developed on an isolated branch:

1. **Branch naming**: `wi/{WI-NNN}-{kebab-case-name}` (e.g., `wi/WI-001-user-profile-api`)
2. **Create branch** before execution starts; `/work progress` creates it on its first run when `artifacts.branch` is null
3. **All changes** for the work item go on this branch
4. **Record branch** in `progress.yaml` under `artifacts.branch`
5. **Create PR** when work is complete for review

This isolation ensures:
- Work items don't interfere with each other
- Changes can be reviewed as a cohesive unit
- Rollback is straightforward if needed

With several agents in separate checkouts (`coordination: github`), each activity also gets
its own branch, `wi/WI-NNN-AN`, created on the remote as the claim, and its own pull request.
See [Parallel delivery through GitHub](../playbooks/github-parallel-delivery.md).

### Work Item Location

Work items live at a single configured path, set in `.aaw-config.yaml` at the workspace root. Pointing it outside the artefact repo keeps work-state out of the artefact repo's history:

```yaml
# .aaw-config.yaml
tenant: demo
mode: local-fs
work_items_path: ~/aaw/{tenant}/{repo}/work-items/
initiatives_path: ~/aaw/{tenant}/{repo}/initiatives/
```

If a workspace has no config, or the config sets no path, agents use the defaults, `./change/work-items/` and `./change/initiatives/` in the artefact repo.

There is **one numbering series** for work items (`WI-NNN`) and **one for initiatives** (`IN-NNN`). The deliverables and outputs of a work item can still be committed to the artefact repo as decisions, ADRs, code, or other deliverables — those are produced *by* the work item, not stored *as* it.

#### Publishing a work item as documentation

If you want to ship a specific work item as documentation (e.g. demonstrating a pattern), copy a sanitised snapshot into the artefact repo's `docs/work-items/` directory. This is a deliberate publishing action, not a side effect of where the folder lives.

---

## Core Concepts

A work item has the following characteristics:

- Has a defined scope and completion criteria.
- Contains multiple **activities**, each with sequential **tasks**.
- Supports parallel work when activities have no dependencies.
- Works the same way regardless of who (human or agent) does the work.

## Supported Work Types

| Type | Description | Example Activities |
|------|-------------|-------------------|
| **Development** | Software development work | Implement API, Write tests, Deploy service. |
| **Architecture** | Platform strategy and solution design | Document current state, Evaluate options, Create diagrams. |
| **Consultancy** | Advisory and analysis work | Stakeholder interviews, Gap analysis, Write recommendations. |
| **Mixed** | Combination of the above | Research + Design + Implementation. |

## Worker Types

Work items can be progressed in parallel by assigning, locking and progressing activities via:

- **Humans** - Longer assignment lock durations (8h activity, 4h task)
- **AI Agents** - Shorter lock durations (1h activity, 30m task)
- **Mixed teams** - Humans and agents working different activities in parallel

## Key Concepts

### Activities

An **activity** is the unit of work assignment. A worker claims and locks an activity and works through its tasks sequentially.

An activity changes one part of the system where it can. That is guidance, not a schema constraint.

Frameworks above the work layer add their own fields to epics, activities and cadences, through a profile the workspace composes, and the work layer keeps whatever it finds. A domain profile, for instance, records which parts of its own model an epic or an activity changes. The architecture fields were defined here until work-ontology 1.4.0, which deprecates them; they leave this schema in 2.0.0 and keep their names in the profile that defines them, so no work item changes ([DD-20](../about/design-decisions.md#dd-20-the-work-layer-names-no-other-frameworks-concepts)).

- Tasks within an activity are done in order
- Tasks have no dependencies outside their activity
- Multiple workers can work different activities in parallel

**ID Convention (hierarchical, globally unique):**

| Entity | Format | Example |
|--------|--------|---------|
| Initiative | `IN-{NNN}` | `IN-001`, `IN-042` |
| Work Item | `WI-{NNN}` | `WI-001`, `WI-042` |
| Activity | `{work_item_id}-A{N}` | `WI-001-A1` |
| Task | `{activity_id}-T{N}` | `WI-001-A1-T1` |
| Deliverable | `{work_item_id}-D{N}` | `WI-001-D1` |
| Blocker | `{work_item_id}-B{N}` | `WI-001-B1` |

### Activity Dependencies

Activities can depend on other activities completing first:

```
WI-001-A1 (Backend) ──┬──> WI-001-A3 (Integration Tests)
                      │
WI-001-A2 (Frontend) ─┘

WI-001-A4 (Documentation) - no dependencies, can run in parallel with all
```

This enables:
- **Parallelism**: WI-001-A1 and WI-001-A2 can be worked simultaneously
- **Ordering**: WI-001-A3 waits for both A1 and A2
- **Independence**: WI-001-A4 can be done anytime

### Locks and Recovery

**One agent per activity.** This is the fundamental concurrency rule.

- **Activity locks** are stored as separate files in `locks/` directory
- **Lock files** are created atomically when claiming, deleted when releasing
- **Locks expire** automatically (1 hour for agents, 8 hours for humans)
- **Expired locks** can be claimed by any worker for recovery
- **Task state** is tracked within the activity lock file (for observability, not claiming)

**Critical:** Agents claim activities, not tasks. An agent holding an activity lock works ALL tasks in that activity. No other agent may work any task in that activity until the lock is released or expires. See [agent-boundaries.md](agent-boundaries.md) for detailed rules.

**Writeback Requirement:** Before releasing a lock, agents MUST update `progress.yaml` to reflect completed work. This ensures the next agent can trust the documented state. Releasing a lock without updating progress.yaml corrupts the system for subsequent agents.

### Concurrency Safety

The system uses file-based coordination:

| File | Access Pattern | Safety Mechanism |
|------|---------------|------------------|
| `progress.yaml` | Read-modify-write | Version field (optimistic locking) |
| `changelog.log` | Append-only | Atomic line appends |
| `locks/*.lock` | Create/delete | Atomic file operations |

These mechanisms hold for workers sharing one checkout. Workers in separate worktrees, clones
or cloud sessions each have their own copy of the files, so they use `coordination: github`
instead: the claim is a branch created atomically on the remote, and state arrives by merge
([DD-18](../about/design-decisions.md#dd-18-coordination-through-github-plan-in-the-repository-claims-as-branches)).

**Version Check Protocol:**
1. Read progress.yaml, note `version`
2. Do work
3. Re-read progress.yaml before writing
4. If version changed: conflict detected, merge or retry
5. If same: increment version and write

### Scaling Limits

**Recommended: 2-5 workers per work item, maximum 10.**

See [scaling-limits.md](scaling-limits.md) for detailed analysis of structural and technical constraints.

## Work Item Workspace

Each work item gets its own folder. Its core is two files, `scope.md` and `progress.yaml`; everything else is optional and appears only when the work needs it:

```
WI-{NNN}-{kebab-title}/
├── scope.md         # [CORE] Living agent-ready brief: intent, where things stand, constraints, boundaries, references
├── progress.yaml    # [CORE] Source of truth for state (versioned): deliverables, activities, tasks, artifacts
├── inputs/          # [OPTIONAL] Raw external files (briefs, PDFs, transcripts, screenshots); never overwritten
├── discovery.md     # [OPTIONAL] Sources, processed inputs, key findings, options and implications
├── decisions.md     # [OPTIONAL] A formal decision record, when one is wanted
├── plan.md          # [OPTIONAL] A human-readable view of progress.yaml: product breakdown, graphs, risks, rollback
├── history.yaml     # [OPTIONAL] Compacted completed activities of a long-lived ongoing epic
├── deliverables/    # [OPTIONAL] Document products, one file each
│   ├── D1-{name}.md     # Deliverable WI-NNN-D1
│   └── D2-{name}.md     # Deliverable WI-NNN-D2
├── locks/           # [coordination: files] Activity lock files (atomic create/delete)
│   └── WI-001-A1.lock
├── changes.md       # [OPTIONAL] Files changed per activity, for a PR or release notes
├── changelog.log    # [OPTIONAL] Append-only event log (multi-agent audit trail)
├── notes.md         # [OPTIONAL] Ad-hoc narrative and findings
└── agents.md        # [OPTIONAL] Work-specific agent instructions
```

`scope-ai.md` and `research.md` belong to work items before schema version 4: `scope.md` absorbs the first and `discovery.md` replaces the second. `/work progress` offers to upgrade an older work item in place, as the work skill's `references/migrate.md` describes.

### Documents by Class

Only a change or an intervention opens a work item folder ([work-classification.md](work-classification.md)). A chore is a branch and a changelog line.

| Document | Chore | Change | Intervention |
|---|:---:|:---:|:---:|
| Branch and changelog line | yes | yes | yes |
| `scope.md` | no | short | yes |
| `progress.yaml` | no | yes | yes |
| `inputs/` | no | optional | optional |
| `discovery.md`, `decisions.md` | no | optional | when discovery was done, or a decision recorded |
| `plan.md` | no | no | optional |
| `changes.md`, `notes.md` | no | optional | optional |

### What Each Document Holds

| Document | Holds | Written |
|----------|-------|---------|
| `scope.md` | The single living brief an agent reads first on a cold start: intent with a verbatim origin quote, where things stand (3 to 5 lines), constraints and settled decisions, boundaries (in and out of scope, with deferral reasons), references. It has no acceptance criteria checklist: testable criteria live on `deliverables[].quality_criteria` in `progress.yaml`. | Phase 2; "Where things stand" is updated whenever work pauses or an increment completes |
| `progress.yaml` | The source of truth for all state: deliverables with their quality criteria and state, activities, tasks, blockers, escalations, artifacts. | Phase 2, then after every task |
| `inputs/` | Raw external files for intake. | Phase 1, or whenever you drop files in |
| `discovery.md` | Sources with URL and retrieval date, processed inputs, key findings, options and implications. | Phase 1, when discovery was done |
| `decisions.md` | A formal decision record. | When one is wanted |
| `plan.md` | A human-readable view of `progress.yaml`, with dependency graphs, risks and rollback notes. When it is missing, work proceeds without it. | Phase 2, optionally |
| `history.yaml` | Older completed activities, compacted out of `progress.yaml`. | When an ongoing epic compacts |
| `deliverables/` | Document products, `D{N}-{name}.md`. | Execution |
| `changes.md` | Files changed per activity; can be generated from `progress.yaml`. | When preparing a PR or release notes |
| `changelog.log` | Append-only JSON Lines event log. | Multi-agent work with `coordination: files` |
| `notes.md`, `agents.md` | Ad-hoc notes; work-specific agent instructions. | Any time |

### Deliverables

**Every completed activity should produce a deliverable.** A deliverable is:

1. **A file created or modified** (tracked in progress.yaml deliverables section)
2. **A decision documented** (captured in deliverable document)
3. **Both**

Even a "decision to do nothing" is a deliverable - document the analysis and rationale. Deliverables are tracked at the activity level, not individual tasks.

A deliverable may name the component, service or context it changes with `element_ref`, an optional string. The value is that element's own identifier.

**Deliverable ID Convention:**

| Entity | Format | Example |
|--------|--------|---------|
| Deliverable | `D{N}` | `D1`, `D2`, `D3` |
| Full ID | `{work_item_id}-D{N}` | `WI-001-D1`, `WI-008-D3` |

`progress.yaml` always records the full id (`WI-001-D1`). The short id (`D1`) is shorthand within the work item, and names a document product's file, `deliverables/D1-{name}.md`.

**Deliverable Document Structure:**

A document product is built up as its activity's tasks complete, in these sections:

```markdown
# D1: {Deliverable Name}

Deliverable ID: WI-NNN-D1
Activity: WI-NNN-A1 ({Activity Name})
State: planned | drafted | in_review | accepted
Date: YYYY-MM-DD

## Decision

{One-line summary of what was decided}

## Context

## Options Considered

## Chosen Approach

## Implementation Details

## Files Created/Modified

| File | Action | Purpose |
|------|--------|---------|
| `path/to/file` | created, modified or deleted | Description |

## Verification

- [ ] {Each quality criterion from the deliverable in progress.yaml}
```

**Deliverables vs Changes:**

| Document | Purpose | Scope |
|----------|---------|-------|
| `deliverables/D1-*.md` | **What was decided** - detailed analysis, rationale, specifications | Activity-level outputs |
| `changes.md` | **What files changed** - quick reference for PR review, links to deliverables | All file changes across work item |

**Keep `plan.md` lean:** When you write one, it should list tasks and reference deliverables, not contain detailed design content. Move detailed proposals, options analysis, and specifications into deliverable documents.

### Changes Document (Optional)

The `changes.md` file is **optional** and can be generated from `progress.yaml` when preparing a PR or release changelog. It provides a human-readable summary of:

- Files modified/created per activity
- Decision summaries
- Deliverables produced

**When to create changes.md:**
- When preparing a PR for review
- When creating release notes
- When handing off to stakeholders

**Generating from progress.yaml:**

Since `progress.yaml` is the source of truth and tracks all tasks, deliverables, and file changes, you can generate `changes.md` by:
1. Reading the deliverables list from progress.yaml
2. Reading task notes and completed_at timestamps
3. Reading the artifacts section for file references

This avoids maintaining two places during active work.

### Why This Structure?

- **Separation of concerns**: Discovery and decisions don't clutter the state in `progress.yaml`.
- **Concurrency**: `progress.yaml` uses optimistic locking, changelog.log is append-only.
- **Flexibility**: A change keeps to `scope.md` and `progress.yaml`; an intervention adds discovery and decisions when it needs the trail.

## Work Item Lifecycle

> **Ceremony is set by the work's class.** `/work start` triages every request first ([work-classification.md](work-classification.md)). A chore is a branch and a changelog line, with no work item. A change gets a work item folder with a short `scope.md` and `progress.yaml`, and skips discovery and `plan.md`. An intervention goes through every phase below. An inquiry goes to research first. Default to the lightest class.

`/work start` runs four phases and stops after planning; `/work progress` executes. The phases that gather information are read-only: dialogue, reading and analysis, with nothing written until you confirm. The phases that write create and change files.

| Phase | Flow | Interaction Style | Purpose |
|-------|------|-------------------|---------|
| 0. Triage | `/work start` | Read-only | Classify as chore, change, intervention or inquiry |
| 1. Intake, input processing and discovery | `/work start` | Read-only → Write | Process `inputs/`, explore, present options; write `discovery.md` (and `decisions.md`) when discovery was done |
| 2. Finalise scope and plan | `/work start` | Write | Write `scope.md` and `progress.yaml`, optionally `plan.md` and `changes.md`, and present for approval |
| 3. Hand-off | `/work start` | Write | Set `status: in_progress` and hand off to `/work progress`, or to `/work dispatch` for parallel work |
| Execution | `/work progress`, `/work pass`, `/work dispatch` | Write | Claim activities, work their tasks, advance their products |

**Note:** The "Read-only → Write" pattern means: gather information and confirm with the user before creating files.

### Phase 0: Triage

Classify along certainty, blast radius and kind (behaviour change or enabler). Default to the lightest class, and ask only when the class is genuinely ambiguous. Only a change or an intervention creates a work item folder.

### Phase 1: Intake, Input Processing and Discovery

For an intervention, or whenever inputs exist:

1. Capture the request verbatim (read-only)
2. Process `inputs/`, explore the workspace and search the web, recording every web source with its URL and retrieval date (read-only)
3. Clarify outcomes, motivation, constraints, exclusions, and whether the epic is bounded or ongoing (read-only)
4. Present two or three options with pros, cons, effort and a recommendation, and get your decision (read-only)
5. Write `discovery.md` (Sources, Processed Inputs, Key Findings, Options and Implications) if discovery was done, and `decisions.md` if a formal decision record is wanted (write)

**Note**: Discovery is skipped when the work is straightforward with no choice of approach.

### Phase 2: Finalise Scope and Plan

1. Confirm the summary: intent, constraints, exclusions, bounded or ongoing. Link a ticket in another tracker only where the organisation requires one
2. Write `scope.md`
3. Name the products first (`deliverables`, each with `quality_criteria` and an approver), declare the order they are built in, then derive the activities that produce them, and write `progress.yaml`; optionally write `plan.md` and `changes.md`. A change writes a short `scope.md` and `progress.yaml` and skips `plan.md`
4. Present the plan for approval

### Phase 3: Hand-off

`/work start` stops here; it does not implement the plan. With `coordination: files` (the default) it sets `status: in_progress` and hands off to `/work progress WI-NNN`. With `coordination: github`, or when parallel execution is wanted, it hands off to `/work dispatch WI-NNN`.

### Execution

1. Claim available activities
2. Work through tasks, advancing each product's `state`
3. Update `progress.yaml` after every task

A bounded epic is `done` when every product is `accepted`. An ongoing epic (`ongoing: true`) rests in `idle` between increments.

### Status Values

| Status | When | Description |
|--------|------|-------------|
| `scoping` | Phase 1 | Refining intent with the user. |
| `discovery` | Phase 1 | Processing inputs and gathering options. |
| `planning` | Phase 2 | Writing the scope and plan. |
| `in_progress` | Execution | Execution underway. |
| `idle` | Between increments | An ongoing epic resting until its next increment, with every product accepted. It is not stale. |
| `blocked` | - | Waiting on external input or resolution. |
| `review` | Execution | Every activity complete, with products not yet all accepted. |
| `abandoned` | - | Work is abandoned. |
| `done` | - | A bounded epic with every product accepted. |

The `scoping` and `discovery` statuses apply only to the intervention path. A chore has no work item, so it has no status. A change goes from `planning` to `in_progress`, then to `review` or `done`. See [work-classification.md](work-classification.md).

## Commands

| Command | Interaction Style | Purpose |
|---------|-------------------|---------|
| `/work initiative` | Read-only → Write | Create initiative (strategic container for work items). |
| `/work start` | Read-only → Write | Triage, then intake and discovery, scope and plan. |
| `/work progress [WI-NNN]` | Write | Execution (implement the plan). |
| `/work pass <0\|1\|2> WI-NNN` | Write | One pass by capability tier: plan, specify or execute. |
| `/work dispatch WI-NNN` | Write | Execution with parallel agents in separate checkouts. |
| `/work status [WI-NNN \| IN-NNN]` | Read-only | Check status of work items or initiatives. |
| `/work next [WI-NNN]` | Read-only | Identify the next task to work on. |
| `/work flow [IN-NNN \| WI-NNN] [period]` | Read-only | Read flow measures from the work records. |

### Progress Work Agent

The `/work progress` flow is designed to continue implementation after planning is complete. It:

1. **Reads Work Item Context**: Loads progress.yaml and scope.md, and plan.md, discovery.md or notes.md only when present and relevant
2. **Assesses State**: Checks current status, locks, activity dependencies
3. **Finds Available Activity**: Identifies activities with no dependencies or all dependencies met
4. **Claims Activity**: Locks the activity to prevent conflicts
5. **Works Tasks Sequentially**: Completes each task in order within the activity
6. **Updates Progress**: Marks tasks and activities complete as it goes
7. **Verifies**: Checks each product against its `quality_criteria` before advancing its state

**Key Features**:

- **Parallel-Ready**: Multiple agents can work different activities simultaneously
- **Resumable**: Any agent session can pick up where another left off
- **Lock-based**: Activity and task locks prevent conflicts
- **Progress Tracking**: progress.yaml is the source of truth
- **Dependency Aware**: Respects activity `depends_on` in progress.yaml

**Usage**:
```
/work progress WI-001
```

or simply:

```
/work progress
```

(Will find the most recent work item automatically)

## Handling Interruptions and Agent Failures

If an agent session ends unexpectedly:

1. Run `/work progress WI-XXX`
2. Agent reads progress.yaml to see current state
3. Finds activity with expired lock (**must verify expiry, not assume**)
4. Claims the activity (new lock via delete-then-create)
5. Reviews completed tasks (doesn't redo them)
6. Continues from last incomplete task
7. Updates changelog with recovery action

**Critical:** Recovery only applies when a lock is genuinely expired. If the lock file is being modified by another agent, that agent is still active - do not attempt recovery. See [agent-boundaries.md](agent-boundaries.md) for the recovery protocol.

## Parallel Work

Multiple agents can work on the same work item when:

1. **Independent Activities**: Activities with no dependencies between them
2. **All Dependencies Met**: Activities whose prerequisites are complete
3. **Not Locked**: Activities not currently held by another agent

Example scenario with 3 workers:
```
Worker 1: Claims WI-001-A1, working through tasks
Worker 2: Claims WI-001-A2 (no dependency on A1)
Worker 3: Waits - WI-001-A3 depends on A1 and A2

Worker 1: Completes WI-001-A1
Worker 3: Still waiting - WI-001-A2 not done

Worker 2: Completes WI-001-A2
Worker 3: Claims WI-001-A3 (both dependencies met)
```

## Planning for Parallelism

When deriving activities in progress.yaml, structure them to maximise parallel work:

**Good**: Independent activities that can run in parallel
```
WI-001-A1: Backend API      depends_on: []
WI-001-A2: Frontend UI      depends_on: []
WI-001-A3: Integration      depends_on: [WI-001-A1, WI-001-A2]
```

**Less Optimal**: Linear chain that forces sequential work
```
WI-001-A1: Backend API      depends_on: []
WI-001-A2: Frontend UI      depends_on: [WI-001-A1]
WI-001-A3: Integration      depends_on: [WI-001-A2]
```

## Work Type Specifics

**All work types** share these requirements:

- **Git branch**: `wi/WI-{NNN}-{kebab-name}` - isolates work from other work items
- **Tracker ticket**: Optional; only where the organisation requires one, linked in `artifacts.jira`
- **Changes document**: `changes.md`, when used, updated as files are modified/created
- **PR created**: When work is complete, for review before merging

### Development Work

- Commits after each task or logical group
- Conventional commits: `feat(WI-001): {activity}.{task} - {description}`
- Artifacts: documents, code, tests, deployment configs

### Architecture Work

- **See [architecture-work.md](architecture-work.md)** for guidance
- Deliverables: the architecture documents, decision records, roadmap, operating model, business case, presentation and diagrams; the architecture bundle the workspace installs says which kinds it recognises and where each is written
- Review checkpoints at key milestones
- Artifacts: documents, diagrams, specifications, decision records

### Consultancy Work

- Discovery sources, with URL and retrieval date, and findings in `discovery.md`
- Interview notes and analysis in `notes.md`
- Final deliverables tracked in `progress.yaml` under `deliverables`, each with its quality criteria and state
- Artifacts: working documents, reports, recommendations, presentations

## Templates

Templates live in two places:

- `skills/work/assets/templates/` holds what the skill copies when it writes a record: `progress.yaml`, `initiative-progress.yaml`, `objective-progress.yaml` and `cadence.yaml`. They install with the skill.
- `docs/templates/` holds annotated copies of those YAML templates, with every key explained, and the Markdown documents.

**Initiative Templates:**

- `initiative-scope.md` - Initiative scope (goal, success criteria, time horizon, work item list)
- `initiative-progress.yaml` - Initiative progress tracking (work item references)

**Work Item Templates (Core):**

- `scope.md` - The living agent-ready brief (intent, where things stand, constraints, boundaries, references)
- `progress.yaml` - Source of truth for state tracking (versioned for concurrency)

**Work Item Templates (Optional):**

- `discovery.md` - Sources, processed inputs, key findings, options and implications
- `decisions.md` - A formal decision record
- `plan.md` - A human-readable view of `progress.yaml`
- `deliverables/D01-template.md` - A document product
- `changes.md` - Files modified summary - can be generated from progress.yaml when preparing PR
- `changelog.log` - Append-only event log - for multi-agent scenarios
- `notes.md` - Session logs and ad-hoc findings
- `agents.md` - Work-specific agent instructions

## Error Handling

### Missing Required Files

If required files are missing when running `/work progress`:

| Missing File | Action |
|--------------|--------|
| `progress.yaml` | Cannot proceed. Run `/work start` to create the work item. |
| `scope.md` | Cannot proceed for an intervention: scoping did not finish. For a change from before schema version 4, proceed, or create a brief `scope.md`. |
| `plan.md`, `discovery.md`, `decisions.md` | Optional. Proceed without them. |

### Malformed progress.yaml

If `progress.yaml` cannot be parsed:

1. Report the parse error and its likely cause (indentation, colons, quotes)
2. Validate against the template structure
3. If unrecoverable, restore from git history, or reconstruct it from `scope.md` and `plan.md` where present; never overwrite it silently

### Lock Conflicts

If lock acquisition fails:

1. **If lock file was modified since you read it**: STOP. Another agent is actively working. Find a different activity.
2. **If lock exists and is not expired**: STOP. Lock is valid. Find a different activity.
3. **If lock exists and is expired**: Use delete-then-create pattern (not overwrite). If create fails, another agent claimed it first.
4. **Never forcefully delete non-expired locks** without user approval.
5. **Never overwrite lock files** - use atomic create operations only.

See [agent-boundaries.md](agent-boundaries.md) for the lock acquisition decision tree.

### Version Conflicts

If version conflict detected in `progress.yaml`:

1. Re-read the file to see what changed
2. If changes are compatible: merge and retry with incremented version
3. If changes conflict: report to user for resolution
4. Never overwrite without version check

### Work Items Location Discovery

Work items live at the path declared in `.aaw-config.yaml` at the workspace root:

```yaml
work_items_path: ~/aaw/{tenant}/{repo}/work-items/
```

If the config is missing, fall back to `./change/work-items/` in the artefact repo.

**Work Item ID format**: `WI-{NNN}` (zero-padded: 001, 002, etc.). One series.

**Folder naming**: `WI-{NNN}-{kebab-case-title}/`.

**Finding the next available ID**: Scan the resolved root and its `archive/` folder, when there is one, for `WI-*/` folders, take the highest number, increment.

## Initiatives

An **initiative** is a strategic container that groups related Work Items toward a shared goal. Initiatives are optional — Work Items function identically with or without a parent Initiative.

An initiative may carry a vision and a priority. `vision` is the future state it is working towards. `priority` is where it stands against other work, in the organisation's own words. Both are optional strings on the initiative's `progress.yaml`.

### When to Use Initiatives

- When multiple Work Items share a strategic goal spanning several planning periods
- When you need to track progress across related Work Items
- When coordinating work across multiple agents or team members at a strategic level

### Initiative Lifecycle

| State | Description |
|-------|-------------|
| `proposed` | Identified, scope being defined. No Work Items yet. |
| `active` | Work Items being created and/or progressed. |
| `on_hold` | Paused. Existing Work Items may remain. |
| `completed` | All Work Items done, outcomes achieved. |
| `done` | Verified and closed. |
| `cancelled` | Abandoned. Reason documented. |

### Initiative Workspace

Initiatives have a lightweight workspace compared to Work Items:

```
IN-{NNN}-{name}/
├── scope.md          # [REQUIRED] Goals, success criteria, work item list
├── progress.yaml     # [REQUIRED] Tracks work items and overall status
└── notes.md          # [OPTIONAL] Strategic notes, decision log
```

No `plan.md`, `deliverables/`, or `locks/` — planning, deliverables, and concurrency control happen at the Work Item level.

### Initiative ↔ Work Item Relationship

The `initiative_id` field on a Work Item's `progress.yaml` is the **canonical membership indicator** (source of truth). The initiative's `work_items` array is a **convenience cache** maintained by periodic sync.

```yaml
# In Work Item progress.yaml — SOURCE OF TRUTH for membership
initiative_id: IN-001    # null = standalone work item
```

```yaml
# In Initiative progress.yaml — CONVENIENCE CACHE (synced periodically)
work_items:
  - id: WI-005
    title: "API Redesign"
    status: in_progress
    path: "change/work-items/WI-005-api-redesign/"

# Optional: designate a root work item for domain-specific artifacts
root_work_item: WI-032   # null if not applicable
```

**Housekeeper sync convention**: Agents performing housekeeping should scan work items for `initiative_id` back-pointers and update the initiative's `work_items` array accordingly. This keeps the cache in sync without requiring real-time updates.

### Root Work Item

An initiative may optionally designate a **root work item** via the `root_work_item` field in its `progress.yaml`. This is useful for domain-specific integrations where one work item holds foundational artifacts (e.g., a research hypothesis DAG, an architecture baseline document). The root work item is a regular work item — it just has a special role within the initiative.

### Initiative Location Discovery

Initiatives live at the path declared in `.aaw-config.yaml` at the workspace root:

```yaml
initiatives_path: ~/aaw/{tenant}/{repo}/initiatives/
```

If the config is missing, fall back to `./change/initiatives/` in the artefact repo. Initiative ID format is `IN-{NNN}` — one series, no separate prefix.

### WIP Limits (Recommended)

| Constraint | Recommendation |
|------------|---------------|
| Active Initiatives per team | 2-3 maximum |
| Work Items per Initiative | 2-8 typical, max 12 |

### Initiative Templates

- `docs/templates/initiative-scope.md` - Initiative scope template
- `skills/work/assets/templates/initiative-progress.yaml` - Initiative progress tracking template, annotated in `docs/templates/initiative-progress.yaml`

## Decision Trees

### When to Skip Discovery Phase

```
START: Is this a simple, well-understood task?
  |
  ├─ YES: Does it require research?
  |   |
  |   ├─ NO: Does it require choosing between approaches?
  |   |   |
  |   |   ├─ NO: → SKIP Discovery (go directly to Planning)
  |   |   |
  |   |   └─ YES: → DO Discovery (options in discovery.md)
  |   |
  |   └─ YES: → DO Discovery (findings in discovery.md)
  |
  └─ NO: Is the problem space well-documented in workspace?
      |
      ├─ YES: Are best practices already established?
      |   |
      |   ├─ YES: → SKIP Discovery (use existing patterns)
      |   |
      |   └─ NO: → DO Discovery (need to research options)
      |
      └─ NO: → DO Discovery (need to understand problem)
```

**Examples of skipping Discovery:**
- Bug fix with clear reproduction steps
- Adding a field to an existing API following established patterns
- Updating documentation with known information

**Examples requiring Discovery:**
- Implementing new feature with multiple possible approaches
- Performance optimization (need to profile first)
- Integration with unfamiliar external system

### When to Revise vs Create New Work Item

If scope changes after work has started:
- **Minor changes** (no completed work affected): Update scope.md and progress.yaml directly (and plan.md, if there is one)
- **Moderate changes** (<50% completed work affected): Revise scope and replan remaining activities
- **Major changes** (>50% affected, original intent still valid): Reset remaining activities
- **Fundamental changes** (original intent no longer valid): Abandon and create a new work item

## Reference

- [agent-boundaries.md](agent-boundaries.md) - **Critical rules for AI agents** (read first)
- [work-classification.md](work-classification.md) - **Work classes & ceremony** — classify work by certainty × impact × kind (chore / change / intervention / inquiry); ceremony scales with class
- [scaling-limits.md](scaling-limits.md) - Scaling limits and system constraints
- the `/work initiative` flow - Creating initiatives (strategic containers)
- the `/work start` flow - Triage, then scoping and planning work items
- the `/work progress` flow - Executing work items
- the `/work pass` flow - One pass by capability tier
- the `/work dispatch` flow - Executing with parallel agents
- the `/work status` flow - Checking work item and initiative status
- the `/work next` flow - Identifying the next task to work on
- the `/work flow` flow - Reading flow velocity, flow time, flow load and distribution from the work records
- [architecture-work.md](architecture-work.md) - **Architecture work type guidance** (deliverables, activities, decision records)
- `skills/work/assets/templates/` and `docs/templates/` - template files: the first bundled with the skill, the second annotated
