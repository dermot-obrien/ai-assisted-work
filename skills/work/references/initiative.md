# Start Initiative

An initiative (`IN-NNN`) is a lightweight strategic container grouping related work items (`workstream` or `epic`) toward a shared goal. No `plan.md`, no `deliverables/`, no `locks/`. If the request is bounded, tell the user it is an epic (which may span several planning periods, one slice committed per period) and route to `/work start` instead of creating a one-member initiative.

## Phase 1: Scoping (read-only)

1. Record the user's strategic goal verbatim.
2. Clarify: strategic goal, time horizon (in the organisation's calendar), measurable success criteria (reject vague criteria like "improve reliability"), in/out of scope, existing work items to link, and, when the user states them, the vision and the priority.
3. Summarise Goal, Time Horizon, Success Criteria, Work Items and, when stated, Vision and Priority, and get explicit confirmation before writing files.

## Phase 2: Creation

1. Resolve `initiatives_path` from `.aaw-config.yaml` (default `./change/initiatives/`; create if absent).
2. Scan `IN-*/` folders and assign the next zero-padded `IN-{NNN}`.
3. Create `{initiatives_path}/IN-{NNN}-{kebab-title}/` with:
   - `scope.md`: Header (`# IN-NNN Title`), Goal (verbatim/clear strategic outcome), Success Criteria (measurable checklist), Time Horizon, Work Items table (`ID | Title | Status | Link`), Context (why it exists), Scope (In / Out).
   - `progress.yaml` from [assets/templates/initiative-progress.yaml](../assets/templates/initiative-progress.yaml): set `initiative_id`, `title`, `status: proposed`, `owner`, `created`/`updated` (ISO-8601 UTC), `target_start`, `target_end`, `work_items`, optional `vision` and `priority`, and optional `root_work_item`.
4. Register existing work items: set `initiative_id: IN-NNN` in each work item's own `progress.yaml` (canonical source of truth), then mirror in the initiative's `work_items` array (convenience cache; back-pointer always wins on drift).
5. Present the created initiative, location, registered WIs and next step (`/work start` with `initiative_id: IN-NNN`).

## Optional: OKR layer (only when asked)

Orthogonal to the work hierarchy: Objectives (`OBJ-NNN`, quarterly) hold measurable Key Results (`KR-NNN`, 2 to 4 per objective), and Cadences (`SP-NNN`, week/sprint/iteration) hold a time-boxed goal advancing a KR.

- Use [assets/templates/objective-progress.yaml](../assets/templates/objective-progress.yaml) and [assets/templates/cadence.yaml](../assets/templates/cadence.yaml).
- Record links on the work item via `advances_kr_ids` (source of truth; `advanced_by_work_item_ids` on the objective is a cache).
- A cadence stays optional. Its goal may cite outcome measure ids, in the form of the system that owns the measures, in `measure_ids`. It may record capacity held back in `capacity_held_back`. Fields that a framework's profile adds to a cadence go there when the workspace composes it. A budget check belongs to a planning layer above this one. A catalogue need not exist.
