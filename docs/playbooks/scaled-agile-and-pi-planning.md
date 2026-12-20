# Playbook: Agile, scaled Agile and quarterly (PI) planning

How to run Agile delivery, Programme Increment (PI) planning and quarterly planning with the `work` skill (`3.4.0` or later, `schema_version: 4`), including starting a quarter with epics and deliverables alone and decomposing stories just in time as sprints begin.

Quarterly or PI planning itself, its backlog, sizing and approval, comes from a planning bundle or your organisation's own practice; the work model has none of it. The work model supplies what that planning works on: initiatives, epics (bounded or ongoing, with a `planning_period` for the slice committed to each period), their deliverables, and optional cadences (`SP-NNN`, whose `kind` may be `pi`).

## In one paragraph

An initiative groups the multi-quarter theme or programme goal. Each epic is a work item holding a single living `scope.md` and a `progress.yaml` that names the deliverables (products) the epic must leave behind, with their quality criteria and approvers. At quarterly or PI planning you only need epics and deliverables: `activities` stays empty until sprint refinement, when each deliverable is broken into stories (`activities`, each declaring `produces: WI-NNN-D{N}`) and sub-tasks (`tasks`). Bounded epics close at `done` when every deliverable is accepted; standing or BAU capability epics run with `ongoing: true` and rest in `idle` between increments.

## How the pieces map

| Agile / scaled Agile concept | `work` skill (`schema_version: 4`) | Notes |
|---|---|---|
| Strategic theme or programme | Initiative (`IN-NNN`) | Lightweight container (`scope.md`, `progress.yaml`); no activities or locks |
| Multi-quarter grouping (optional) | Workstream (`work_item_level: workstream`) | Only needed when a programme splits into parallel multi-epic groupings under an initiative |
| PI or quarterly epic (or feature) | Bounded work item (`work_item_level: epic`, `ongoing: false`) | Sets `planning_period` (e.g. `Q2-FY27`); closes at `done` when all deliverables are accepted |
| Standing BAU / platform / governance epic | Ongoing work item (`work_item_level: epic`, `ongoing: true`) | Has a start and no fixed end; rests in `idle` between increments |
| Committed output / acceptance target | Deliverable (`WI-NNN-D{N}` in `deliverables:`) | Carries `why_needed`, `depends_on` (product flow), `quality_criteria`, `approver` and `state` (and `approval`, where a planning bundle adds it) |
| User story or enabler story | Activity (`WI-NNN-A{N}` in `activities:`) | Always sets `produces: WI-NNN-D{N}`; claimed by one worker or one branch/PR |
| Sprint sub-task | Task (`WI-NNN-A{N}-T{M}` in `tasks:`) | Sequential atomic steps inside one story, marked `actor: agent`, `human` or `any` |
| PI Objectives and Sprint Goals (optional) | OKR layer (`OBJ-NNN`, `KR-NNN`, `SP-NNN`) | Work items link via `advances_kr_ids`; sprints pull activities via `pulls_activity_ids` |
| Jira / Azure DevOps / GitHub Issues | External link (`artifacts.jira`, or `issues: github`) | `progress.yaml` remains the source of truth agents read and update |

## Set up once

1. Install the `work` skill (`3.4.0` or later) into the repository; see [Installing the skills](../../DEPLOYMENT.md).
2. Add `.aaw-config.yaml` at the repository root (optional if defaults suit):

   ```yaml
   work_items_path: ./change/work-items/
   initiatives_path: ./change/initiatives/
   deliverables_register: ./governance/deliverable-types.csv   # optional standard catalogue
   coordination: files                                         # or github for parallel PR delivery
   ```

3. Check the workspace:

   ```bash
   node .agents/skills/work/bin/check.mjs
   ```

## The cadence, from quarterly planning to sprint delivery

```
Quarterly / PI Planning
  │
  ├─ 1. Open or review Initiatives (IN-NNN) and optional PI Objectives (OBJ-NNN / KR-NNN)
  ├─ 2. Create quarterly Epics (WI-NNN) with planning_period, living scope.md and deliverables[]
  │       leave activities: [] while stories are not yet needed
  │       capture dependencies across deliverables in deliverables[].depends_on
  │
  ▼
Pre-sprint Refinement (just in time)
  │
  ├─ 3. Drop briefs, architecture notes, Jira exports or workshop notes into WI-NNN/inputs/
  ├─ 4. Run discovery into discovery.md, refine scope.md and tighten deliverable quality_criteria
  ├─ 5. Decompose the next deliverable(s) into stories (activities[], each with produces: WI-NNN-D{N})
  │       mark approvals, workshops and portal steps actor: human
  │
  ▼
Sprint / Iteration Execution
  │
  ├─ 6. Work stories with /work progress WI-NNN (single checkout)
  │       or /work dispatch WI-NNN (parallel agents via branches and PRs)
  ├─ 7. Update "Where things stand" in scope.md at natural breakpoints
  │
  ▼
Inspect, Adapt and Quarter Close
  │
  ├─ 8. Review product acceptance separately from story completion (/work status)
  ├─ 9. Close bounded epics (done -> optional archive/); rest ongoing epics (idle -> history.yaml)
```

### Stage 1: Quarterly or PI planning (epics and deliverables only)

At PI planning you usually know the epics and the deliverables you are committing to, not the sprint-level stories. Do not force premature story decomposition:

1. Create or update the parent initiative (`/work initiative <goal>`) if several epics advance one strategic outcome.
2. For each epic, create `WI-NNN-<slug>/` with two files:
   - `scope.md`: Intent, Where things stand, Constraints and settled decisions, Boundaries (explicit deferrals out of this quarter), and References (including any Jira epic link).
   - `progress.yaml`: `schema_version: 4`, `work_item_level: epic`, `ongoing: false`, `planning_period: "Q2-FY27"`, `initiative_id: IN-NNN`, `status: planning`, the full `deliverables:` list, and `activities: []`.
3. Define each deliverable cleanly up front:
   - Set `depends_on` between deliverables to capture the product flow (what must exist before downstream deliverables can start).
   - Where `.aaw-config.yaml` configures `deliverables_register`, set `type` to the standard deliverable ID so quality criteria, quality method and approver (and base points, with a planning bundle) are inherited rather than restated.
   - Where a planning bundle adds `approval`, track planning readiness with it separately from build progress (`state`: `planned` -> `drafted` -> `in_review` -> `accepted`).

Leaving `activities: []` at the end of quarterly planning is completely valid under [schemas/work.schema.json](../../schemas/work.schema.json). You keep the quarter's commitments crisp without maintaining dozens of stale, unrefined stories.

### Stage 2: Just-in-time refinement (turning deliverables into stories)

Just before an iteration (or as soon as an epic enters active work), refine only the deliverables coming up next:

1. Drop raw source material (stakeholder emails, Jira dumps, design sketches, PDFs, transcripts) into `WI-NNN-<slug>/inputs/`.
2. Ask the agent to process `inputs/` and run discovery into `discovery.md` (and `decisions.md` if an explicit architectural choice was made), then update `scope.md`.
3. Derive stories (`activities`) directly from each ready deliverable:
   - Every activity must set `produces: WI-NNN-D{N}`. Several stories may contribute to one deliverable; one story never spans two deliverables.
   - Derive story `depends_on` from the deliverable product flow.
   - Keep each story small enough to finish in one focused pass or one reviewable pull request (1 to 5 tasks).
   - Tag human-only stories or tasks (`actor: human`) such as sign-offs, governance reviews, production approvals or stakeholder workshops so agents skip them and surface a Manual Tasks Report instead.
4. Create `plan.md` only if you want a human-readable summary or dependency diagram for a stakeholder review; `progress.yaml` is sufficient for agents.

### Stage 3: Sprint execution

- Single agent or small shared checkout (`coordination: files`): run `/work next WI-NNN` to orient or `/work progress WI-NNN` to claim and execute stories one by one under `locks/`.
- Parallel agents in separate checkouts (`coordination: github`): run `/work dispatch WI-NNN` so each story becomes its own branch (`wi/WI-NNN-A1`) and pull request; see [Parallel delivery through GitHub](github-parallel-delivery.md).
- Keep Jira or Azure DevOps lightweight: store the external URL in `artifacts.jira` and mirror status at sprint boundaries rather than copying task-by-task state manually between two tools.

### Stage 4: Deliverables backlog, ongoing epics and ad hoc work

In a real quarter, committed epics never account for 100% of your time. Three shapes run cleanly side by side:

- Quarterly deliverables backlog: for a team or programme maintaining a persistent deliverables backlog across quarters, keep one quarter-independent backlog, which a planning bundle defines and this model only reads, where every deliverable gets a stable backlog ID (`D001`, `D058`; `D-001` is also accepted) plus mutable `epic_id` and `planning_period` fields. Moving `D058` to another epic or another quarter changes one field without renaming its ID, and stories in `WI-NNN/progress.yaml` simply reference `produces: D058`. For smaller repositories without a team-wide backlog, keep deliverables embedded directly inside each epic's `progress.yaml` (`WI-NNN-D1` or `D001`).
- Standing ongoing epics: BAU, platform upkeep or architecture governance runs with `ongoing: true`. When the current batch of deliverables is accepted, the epic moves to `status: idle` rather than `done`. `/work status` will not nag you with a 7-day stale warning while it rests, and when new work arrives next sprint you add new deliverables and stories to the same epic. Once an ongoing epic has more than 10 completed activities, `/work progress` compacts older completed entries into `history.yaml` so `progress.yaml` stays small; `bin/check.mjs` warns above 15 if that has not happened.
- Ad hoc work items (standalone or spanning multiple epics): unexpected requests that earn a work item do not need to be forced under a single epic. Create a standalone `WI-NNN` (`initiative_id: null`, `parent_work_item_id: null`) with its own deliverable(s). When an ad hoc work item cuts across multiple committed epics (for example a shared library upgrade, vendor review or cross-programme briefing), record an optional `related_work_item_ids: ["WI-010", "WI-014"]` list in `progress.yaml` (accepted by the open schema) and cite any affected epic deliverables (e.g. `WI-010-D2`, `WI-014-D1`) in `scope.md`. That keeps your single-parent hierarchy clean while making cross-epic impact visible in weekly reporting.

For formal weekly reporting against your committed quarterly deliverables and ad hoc work, see [Weekly status reporting against a quarterly plan](weekly-status-reporting.md).

### Stage 5: Inspect, adapt and quarter close

1. Run `/work status` (or `/work status IN-NNN`) for the quarter review. Product state and story progress are reported separately: an epic with 100% of stories `completed` but one deliverable still `in_review` stays in `status: review`, not `done`.
2. Record actual sizes on deliverables if a planning bundle recalibrates sizes against a deliverables register.
3. For closed bounded epics (`done` or `abandoned`), optionally move the folder into `{work_items_path}/archive/` to keep the active folder uncluttered; `/work start` still scans `archive/` when assigning the next `WI-NNN` number.
4. For any carry-over epic, update "Where things stand" in `scope.md` and roll its `planning_period` to the next quarter so the next session picks up cleanly.

## Common pitfalls

| Pitfall | Why it hurts | What to do instead |
|---|---|---|
| Writing all stories during PI planning | Stories go stale before Sprint 3 and add maintenance noise | Capture epics, deliverables, `quality_criteria` and `depends_on` at PI planning; leave `activities: []` until sprint refinement |
| Treating story completion as epic completion | Deliverables sit unreviewed while status looks green | Keep `deliverables[].state` separate from `activities[].status`; only close when every deliverable is `accepted` |
| Forcing BAU or standing work into fake quarterly epics | Endless close-and-reopen churn every 12 weeks | Use `ongoing: true` so the epic rests in `idle` between increments and compacts old history to `history.yaml` |
| Duplicating acceptance criteria in `scope.md` and `progress.yaml` | The two checklists drift apart during the quarter | Keep global constraints in `scope.md` and testable acceptance criteria on each deliverable in `progress.yaml` |
| Leaving raw PDFs and transcripts in the agent's hot path | Every sprint session burns context re-reading source dumps | Drop raw files in `inputs/`, distil once into `discovery.md` and `scope.md`, and keep workers reading only `scope.md` and `progress.yaml` |

## Checklist

- [ ] Initiatives (`IN-NNN`) capture multi-quarter themes; bounded epics carry `planning_period`
- [ ] Every committed epic has `scope.md`, `progress.yaml` (`schema_version: 4`) and named `deliverables` with `quality_criteria` and `approver`
- [ ] Standing capability or BAU work uses `ongoing: true` rather than artificial quarterly splits
- [ ] Stories (`activities`) are derived just in time before sprint start, each declaring `produces: WI-NNN-D{N}`
- [ ] Human approvals, workshops and manual tasks are marked `actor: human`
- [ ] `node .agents/skills/work/bin/check.mjs` passes with no configuration errors
