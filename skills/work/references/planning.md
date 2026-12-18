# Planning (Phase 2)

Plan products first, then derive activities. Follow the steps in order.

## 1. Confirm shape and complexity

- Bounded epic (`work_item_level: epic`, `ongoing: false`): has a finite end (`done`) and optional `planning_period`. It may span periods: `planning_period` names the period its current slice is committed to, and each slice is sized to land in its period.
- Ongoing epic (`work_item_level: epic`, `ongoing: true`): has a beginning and no fixed end; directly holds rolling deliverables and activities, resting in `idle` between increments.
- Optional `workstream` (`work_item_level: workstream`): only for formal multi-epic programmes that need a grouping lane above bounded epics.
- Complexity: 1 to 3 deliverables -> single activity; 4 to 10 deliverables -> multiple activities; 10+ deliverables with significant unknowns -> consider an explicit `WI-NNN-D1` specification deliverable or escalating to BMAD (`/bmad:bmm:workflows:create-tech-spec` or `create-prd`).

## 2. Name products (product breakdown)

List tangible, verifiable things that will exist at the end of this work (or this increment, for an ongoing epic): documents, diagrams, running services, datasets, decisions of record, or measurable outcomes. Never start from a task list and invent products afterwards.

Check `deliverables_register` in `.aaw-config.yaml`:
- Absent (default): leave `type: null` and write testable `quality_criteria` and `approver` inline (`approver: null` means the work item owner).
- Configured (plain path or map with `path`, `id_column`, optional `standard_only` gate, and `columns` mapping): pick each product's `type` from the register (honouring `standard_only` if set). Inherit quality criteria, quality method, approver, base `points`, `governance_forum` and `system_of_record`; override on the product only where genuinely different, stating why (always set `points_override_reason` when overriding `points`). If no type fits, ask rather than inventing an id.

Product fields:
- `id`: `WI-NNN-D{N}`, `type`, `name`, `element_ref` (optional string naming the building block, service or context this product changes), `why_needed`, `depends_on` (deliverable ids on this WI), `quality_criteria`, `approver`, `path`, `files_changed`
- `state`: `planned | drafted | in_review | accepted` (tracks the product)
- `approval`: `draft | sized | validated | approved` (tracks the planning record; keep distinct from `state`)
- Optional capacity fields: `owner`, `points`, `points_override_reason`, `actual_points`

## 3. Product flow and definition of done

- Declare `depends_on` across deliverables: the order products must be built in.
- Definition of done is composed from the product breakdown: every product reaches `accepted` against its `quality_criteria`. For complex requirements, make the specification itself an early deliverable (`WI-NNN-D1`) that downstream products depend on.

## 4. Derive activities

For each product, ask what must happen for it to exist:
- Every activity must set `produces: WI-NNN-D{N}`. An activity producing nothing is invalid.
- Several activities may feed one product; one activity never feeds several.
- Derive activity `depends_on` from the product flow: if D2 depends on D1, activities producing D2 depend on those producing D1. Where the two graphs disagree, the product flow wins.
- Group sequential tasks into one activity (1 to 5 atomic tasks, no cross-activity task dependencies); separate independent work into parallel activities.
- Set `actor` (`agent | human | any`) on tasks and activities.
- An activity changes one context where it can. That is guidance, not a schema constraint.
- Optional fields, all omitable. Record the ids as written. A catalogue need not exist.
  - On an epic: `platform` (`PL-NNN`, for reporting; work items are otherwise unchanged), `context_ids` (short ids of the bounded contexts its flows change), `changes_published_language` (true when it changes a language another team has published), `evidence_control_ids` (the `C-NNN` it must evidence).
  - On an activity: `capability` (`CAP-NNN`), `architecture_building_block` (`ABB-NNN`), `solution_building_block` (`SBB-NNN`), `enforcement_control_ids` (the control ids of the enforcement point it builds), `control_ids` (the control ids it changes).

## 5. Write progress.yaml (and optional plan.md / changes.md)

- `progress.yaml` (required) from [assets/templates/progress.yaml](../assets/templates/progress.yaml):
  - Set `schema_version: 4`, identity, `status: planning`, `work_item_level`, `ongoing`, `parent_work_item_id`, `planning_period`, the optional epic fields when known (`platform`, `context_ids`, `changes_published_language`, `evidence_control_ids`), `deliverables` (all `state: planned`), `activities` (each with `produces`, and the optional `capability`, `architecture_building_block`, `solution_building_block`, `enforcement_control_ids` and `control_ids` when known), and populated `artifacts.*` (`scope`, `discovery`, `inputs`, `decisions`, `plan`, `jira`). As pass 0, tier every activity and task ([tiers.md](tiers.md)).
  - If the workspace uses `quarter-planning`, optionally populate epic planning fields (`lane`, `flows`, `home`, `site_route`, `approval`, `request_ids` on activities; leave `budget_points` and `planned_points` to quarter planning).
- `plan.md` (optional; write when you want a human-readable view of `progress.yaml`, dependency graphs, risks or rollback notes): Work Type, Level/Ongoing, Analysis Summary, Product Breakdown table, Product Flow, composed Definition of Done, Activity Graph and Activities, Risks and Mitigations, Verification and Rollback. Set `artifacts.plan: "./plan.md"` when created.
- `changes.md` (optional; useful for PR descriptions or release notes): Summary, Deliverables Index, per-activity file changes. Set `artifacts.changes: "./changes.md"` when created.

## 6. Present for approval

Show Work Item ID/title/type/shape/location/JIRA/branch, Summary, Products (with approvers and product flow), Definition of Done, Activity Graph, Activities (each with Produces and dependencies), and Documents Created. Ask for approval before moving to Phase 3.
