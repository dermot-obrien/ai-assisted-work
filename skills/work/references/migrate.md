# Migrating Older Work Items

Load this reference only when opening an existing work item whose `schema_version` is below `4`, or when legacy files (`scope-ai.md`, `research.md`) are present.

## Schema version history

| Version | What changed |
|---|---|
| `1` | Initial format (no `actor`, no top-level `deliverables`, no `produces`) |
| `2` | Added `actor` (`agent \| human \| any`) on activities and tasks |
| `3` | Added `work_item_level` (`epic \| workstream`), top-level `deliverables:` and required `activity.produces` |
| `4` | Single living `scope.md` (absorbs `scope-ai.md`), `discovery.md` (replaces `research.md`), optional `plan.md`, `inputs/`, `history.yaml`, `ongoing` epics and `idle` status |

## Principles

1. Read-only flows never migrate: `/work status` and `/work next` read any older version using safe defaults and simply note that an upgrade is available.
2. Upgrade opportunistically before writing: when modifying an older work item, upgrade it in place as a clean, reviewable first step unless the item is nearly finished and the user prefers leaving it on its current version.
3. Preserve all substance: never drop verbatim intent, settled decisions, constraints, completed history or custom workspace extension fields.
4. Apply lossless structural upgrades cleanly:
   - Fold `scope-ai.md` into `scope.md` (merge verbatim origin, constraints/terminology and key deferral rationale; remove `scope-ai.md` and clear `artifacts.scope_ai`).
   - Rename `research.md` to `discovery.md` (update `artifacts.discovery` and clear `artifacts.research`).
   - Fill missing safe defaults (`actor: any`, `ongoing: false`, `files_changed: []`) and bump `schema_version: 4`.
5. Confirm semantic changes: if upgrading from v1 or v2 (no top-level `deliverables:` or `activity.produces`), propose the inferred deliverables and confirm with the user before rewriting, or stay on v2 and track outputs under `artifacts.deliverables` (`pending | draft | complete`).

## Read-only defaults for older items

- Missing `schema_version`: treat as `1`.
- Missing `actor`: default `any`.
- Missing top-level `deliverables` / `produces`: legacy v1/v2 mode (`artifacts.deliverables`).
- Missing `ongoing`: default `false`; missing `files_changed`: default `[]`; missing `artifacts.*`: `null`.
