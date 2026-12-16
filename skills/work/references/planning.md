# Planning (Phase 3)

Plan products first, then derive activities. Follow the steps in order.

## 1. Confirm level and complexity

- If the work cannot land within one planning period (three months at most), set `work_item_level: workstream`, decompose it into epics, and plan each epic.
- Complexity: 1 to 3 deliverables with clear scope -> single activity; 4 to 10 deliverables -> multiple activities; 10+ deliverables with significant unknowns -> after writing `scope.md`, recommend escalating to BMAD (`/bmad:bmm:workflows:create-tech-spec` or `create-prd`) using the work item folder for artifacts.

## 2. Name products (product breakdown)

List tangible, verifiable things that will exist at the end (documents, diagrams, running services, datasets, decisions of record, or measurable outcomes). Never start from a task list and invent products afterwards.

Check `deliverables_register` in `.aaw-config.yaml`:
- Absent (default): leave `type: null` and write testable `quality_criteria` and `approver` inline (`approver: null` means the work item owner).
- Configured (plain path or map with `path`, `id_column`, optional `standard_only` gate, and `columns` mapping): pick each product's `type` from the register (honouring `standard_only` if set). Inherit quality criteria, quality method, approver, base `points`, `governance_forum` and `system_of_record`; override on the product only where genuinely different, stating why (always set `points_override_reason` when overriding `points`). If no type fits, ask rather than inventing an id.

Product fields:
- `id`: `WI-NNN-D{N}`, `type`, `name`, `why_needed`, `depends_on` (deliverable ids on this WI), `quality_criteria`, `approver`, `path`, `files_changed`
- `state`: `planned | drafted | in_review | accepted` (tracks the product)
- `approval`: `draft | sized | validated | approved` (tracks the planning record; keep distinct from `state`)
- Optional capacity fields: `owner`, `points`, `points_override_reason`, `actual_points`

## 3. Product flow and definition of done

- Declare `depends_on` across deliverables: the order products must be built in.
- Definition of done is composed from the product breakdown: every product reaches `accepted` against its quality criteria. Do not author a separate conflicting checklist.

## 4. Derive activities

For each product, ask what must happen for it to exist:
- Every activity must set `produces: WI-NNN-D{N}`. An activity producing nothing is invalid.
- Several activities may feed one product; one activity never feeds several.
- Derive activity `depends_on` from the product flow: if D2 depends on D1, activities producing D2 depend on those producing D1. Where the two graphs disagree, the product flow wins.
- Group sequential tasks into one activity (1 to 5 atomic tasks, no cross-activity task dependencies); separate independent work into parallel activities.
- Set `actor` (`agent | human | any`) on tasks and activities.

## 5. Write plan.md, progress.yaml and changes.md

- `plan.md` (keep lean; move detailed specs to `deliverables/D{N}-{name}.md`):
  - Header: Work Type, Level (`workstream | epic`)
  - Analysis Summary (Problem Statement, Current State, Proposed Approach, or Discovery skip note)
  - Product Breakdown table (`ID | Product | Why needed | Quality criteria | Approver | State`)
  - Product Flow and composed Definition of Done
  - Activity Dependency Graph and Activities (each naming Produces, Depends on, Outcome, Deliverable path, and Tasks table)
  - Decisions, Risks and Mitigations, Verification Approach, Rollback/Recovery
- `progress.yaml` from [assets/templates/progress.yaml](../assets/templates/progress.yaml):
  - Fill identity, `status: planning`, `work_item_level`, `parent_work_item_id`, `planning_period`, `deliverables` (all `state: planned`), `activities` (each with `produces`), and `artifacts.jira`.
  - If the workspace uses `quarter-planning`, optionally populate epic planning fields (`lane`, `flows` with `flow`, `description`, `rung_from`, `rung_to`, `rung_reached`, `home`, `site_route`, `approval`, `request_ids` on activities; leave `budget_points` and `planned_points` to quarter planning).
- `changes.md` (optional; create when preparing a PR or tracking workspace edits): Summary, Deliverables Index, per-activity sections (Deliverable, Decision, Files Created/Modified/Deleted), Release Notes. Set `artifacts.changes: "./changes.md"`.

## 6. Present for approval

Show Work Item ID/title/type/location/JIRA/branch, Summary, Products (with approvers and product flow), Definition of Done, Activity Graph, Activities (each with Produces and dependencies), and Documents Created. Ask for approval before moving to Phase 4.
