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
| Change | Assign `WI-NNN`, short `scope.md` + `progress.yaml` (no `plan.md` needed), branch `wi/WI-NNN-...`. | Phase 2 (light) -> Phase 3 |
| Intervention | Assign `WI-NNN`, discovery and input processing before finalising scope and plan. | Phase 1 -> 2 -> 3 |
| Inquiry | Hand to an installed research skill (e.g. `/aar-start-hypothesis`), or record the open question and stop. Re-triage once research concludes. | Stop |

Triage rules:
- Never create a work-item folder unless the class is change or intervention.
- Promotion is cheap: if a chore grows or needs multi-agent coordination, assign `WI-NNN` and attach it to the existing branch.
- A request arriving from a research hypothesis (e.g. AAR experiment) is already triaged: treat it as an intervention (or change if specified) and never bounce it back to research.

## Work item shape and type

- Work Item / Epic (`work_item_level: epic`, default): either bounded (`ongoing: false`, optional `planning_period` for its current slice, may span periods, finishes at `done`) or ongoing (`ongoing: true`, has a beginning and no fixed end, directly holds rolling deliverables and activities, rests in `idle` between increments). An epic may also record, all optional, its platform (`PL-NNN`, for reporting), the short ids of the bounded contexts its flows change, a flag that it changes a language another team has published, and the control ids (`C-NNN`) it must evidence. See [planning.md](planning.md).
- Optional `workstream` (`work_item_level: workstream`): use only in formal multi-epic programmes that need a grouping lane between an Initiative and bounded Epics (never sets `parent_work_item_id`).
- Type (`type`): `development`, `architecture`, `consultancy`, `mixed`, or a namespaced (`<prefix>:<value>`) or workspace (`x-<value>`) type.

## Creating the work item folder

1. Resolve `work_items_path` from `.aaw-config.yaml` (default `./change/work-items/`; create if absent).
2. Scan `WI-*/` in both `{work_items_path}` and `{work_items_path}/archive/` (if present), take the highest number and increment to `WI-{NNN}`.
3. Create `{work_items_path}/WI-{NNN}-{kebab-title}/` with `deliverables/` (and `locks/` in `coordination: files`, plus `inputs/` when the user has raw files to drop in).

## Phase 1: Intake, Input Processing and Discovery (interventions, or when inputs exist)

Preserve the user's exact words verbatim. For larger items, process inputs and do discovery before finalising `scope.md` and `progress.yaml`:

1. Check `inputs/` (or create the folder and `inputs/` early if the user wants to drop in raw files such as briefs, PDFs, transcripts or screenshots). Keep `inputs/` strictly for raw external files; never overwrite them.
2. Skip heavy discovery when the work is straightforward with no choice of approach (clear bug fix, established pattern, known docs update, or user already chose the approach).
3. Otherwise, read-only first:
   - Process `inputs/`, explore the workspace (code, patterns, prior ADRs/WIs) and search the web (record every web source with URL and retrieval date).
   - Clarify outcomes, motivation, constraints, exclusions and whether the epic is bounded or ongoing.
   - Present 2 to 3 options with pros, cons, effort and a recommendation; get the user's decision rather than assuming one.
4. Write `discovery.md` (Sources with URL + date, Processed Inputs summary, Key Findings, Options and Implications) if discovery was done, and optional `decisions.md` if a formal decision record is wanted.

## Phase 2: Finalise Scope and Plan

Confirm your summary (intent, constraints, exclusions, bounded vs ongoing) and offer to link an existing JIRA ticket (never auto-create one). Then write:

1. `scope.md` (required for every `change` and `intervention`; single living agent-ready brief):
   - Intent (synthesised goal plus brief verbatim origin quote)
   - Where things stand (3 to 5 lines updated as work moves, for cold-start pickup)
   - Constraints and settled decisions (rules, terminology, non-negotiables with one-line rationale)
   - Boundaries (In scope / Out of scope with deferral reasons so future sessions do not relitigate them)
   - References (key workspace files, relevant files in `inputs/`, external specs or related WIs)
   Do not add a duplicate Acceptance Criteria checklist here; testable verification criteria live on `deliverables[].quality_criteria` in `progress.yaml`.
2. Read [planning.md](planning.md) to write `progress.yaml` (and optional `plan.md` / `changes.md`). For a `change` (light path), write a short `scope.md` and `progress.yaml` with at least one deliverable and its activities, skipping `plan.md`.

## Documents by class

| Document | Chore | Change | Intervention |
|---|:---:|:---:|:---:|
| Branch + changelog line | yes | yes | yes |
| `scope.md` | no | short | yes |
| `progress.yaml` | no | yes | yes |
| `inputs/` | no | optional | optional |
| `discovery.md` / `decisions.md` | no | optional | when discovery done / decided |
| `plan.md` | no | no | optional |
| `changes.md` / `notes.md` | no | optional | optional |

With `coordination: github`, work items must live inside the repository; set `artifacts.branch: wi/WI-{NNN}-{kebab-title}` and plan activities to touch separate files where possible ([github.md](github.md)).

## Phase 3: Hand-off

This flow stops after planning; it does not implement the plan.

- With `coordination: files` (default): set `status: in_progress`, claim the first eligible activity, and hand off to `/work progress WI-NNN`.
- With `coordination: github`, or when parallel execution is requested: hand off to `/work dispatch WI-NNN` ([dispatch.md](dispatch.md)). If parallel work is requested under `coordination: files`, offer to switch to `coordination: github`.
