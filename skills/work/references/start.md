# Start Work

Classify first, then apply only the ceremony the class earns. Most requests are chores and must not open a work item.

## Phase 0: Triage (always first)

Classify along certainty, blast radius and kind (behaviour change vs enabler). Default to the lightest class; ask only when genuinely ambiguous.

```
Uncertain what to do?                          -> INQUIRY
  no
Changes observable behaviour or output?  no -> -> CHORE (enabler / cosmetic / docs / trivial fix)
  yes
Reaches beyond one unit (shared / many / safety)?
  no  -> CHANGE
  yes -> INTERVENTION
```

| Class | Ceremony | Next |
|---|---|---|
| Chore (default) | Branch `chore/{kebab-desc}`, do the work, add a changelog line (patch). No `WI-NNN/` folder. | Done |
| Change | Assign `WI-NNN`, short `progress.yaml` (at least one product) and a one-paragraph `plan.md`, branch `wi/WI-NNN-...`. | Phase 3 (light) -> Phase 4 |
| Intervention | Assign `WI-NNN`, full workspace. | Phase 1 -> 2 -> 3 -> 4 |
| Inquiry | Hand to an installed research skill (e.g. `/aar-start-hypothesis`), or record the open question and stop. Re-triage once research concludes. | Stop |

Rules for triage:
- Never create a work-item folder unless the class is change or intervention.
- Promotion is cheap: if a chore grows cross-cutting or needs multi-agent coordination, assign `WI-NNN` and attach it to the existing branch.
- A request arriving from a research hypothesis (e.g. AAR experiment) is already triaged: treat it as an intervention (or change if specified) and never bounce it back to research.

## Work item level and type

- Level (`work_item_level`): `epic` lands inside one planning period (three months at most) and decomposes into activities; `workstream` is durable, accretes scope and decomposes into epics (never sets `parent_work_item_id`). An epic with `parent_work_item_id: null` hangs directly off its initiative.
- Type (`type`): `development`, `architecture`, `consultancy`, `mixed`, or a namespaced (`<prefix>:<value>`) or workspace (`x-<value>`) type.

## Phase 1: Scoping (interventions only)

Read-only for dialogue; write only after confirmation.

1. Preserve the user's exact words verbatim.
2. Clarify outcomes, motivation, constraints, out-of-scope items and measurable acceptance criteria.
3. Summarise intent, outcomes, constraints and exclusions, and get explicit confirmation before writing files.
4. Offer to link an existing JIRA ticket (never auto-create one); leave `artifacts.jira: null` if skipped.
5. Create `{work_items_path}/WI-{NNN}-{kebab-title}/` (next sequential number from existing `WI-*/` folders; create root if missing) with `deliverables/` and `locks/`.
6. Write:
   - `scope.md` (required, stakeholder-facing): Summary, Intent (clean synthesis), Acceptance Criteria, Scope (In / Out), Context (related docs, WIs, code), Notes.
   - `scope-ai.md` (recommended for complex items or substantial dialogue): Original User Instruction (verbatim), Clarifying Questions and Answers (with rationale), Synthesised Intent, Agent Instructions (terminology, strict exclusions, phase notes), Key Concepts.

## Phase 2: Discovery (interventions only)

Skip when the task is simple and well understood with no choice of approach (clear bug fix, established pattern, known docs update, or user specified the approach); record the skip under Analysis Summary in `plan.md` and proceed to Phase 3.

Otherwise, read-only first:
1. Research the workspace (code, patterns, prior ADRs/WIs) and the web (current practices, library docs). Record every web source with URL and retrieval date.
2. Present 2 to 3 options with pros, cons, effort and a recommendation. Get the user's decision; do not assume one.
3. Write `research.md` (Sources with URL + date, Key Findings, Implications) if research was done, and `decisions.md` (Summary table, Context, Options, Trade-offs, Chosen Option and Rationale) if a significant decision was made.

## Phase 3: Planning

Read [planning.md](planning.md) before writing `plan.md` and `progress.yaml`.

For a change (light path): write a short `progress.yaml` (at least one product and its activities) and a one-paragraph `plan.md`, then go straight to Phase 4.

## Documents by class

| Document | Chore | Change | Intervention |
|---|:---:|:---:|:---:|
| Branch + changelog line | yes | yes | yes |
| `progress.yaml` | no | yes | yes |
| `plan.md` | no | light | yes |
| `scope.md` / `scope-ai.md` | no | no | yes / recommended |
| `research.md` / `decisions.md` | no | no | when done / decided |
| `changes.md` / `notes.md` | no | optional | optional (PR / notes) |

With `coordination: github`, work items must live inside the repository; set `artifacts.branch: wi/WI-{NNN}-{kebab-title}` and plan activities to touch separate files where possible ([github.md](github.md)).

## Phase 4: Hand-off

This flow stops after planning; it does not implement the plan.

- With `coordination: files` (default): set `status: in_progress`, claim the first eligible activity, and hand off to `/work progress WI-NNN`.
- With `coordination: github`, or when parallel execution is requested: hand off to `/work dispatch WI-NNN` ([dispatch.md](dispatch.md)). If parallel work is requested under `coordination: files`, offer to switch to `coordination: github`.
