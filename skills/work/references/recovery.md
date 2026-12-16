# Recovery, Blockers and Errors

Load this reference when recovering an interrupted activity, raising a blocker, handling file/version errors, or reading older schema versions.

## Interrupted activity (expired lock)

An activity with `status: in_progress` and a lock whose `expires < now` (verified against the system clock) had a worker die mid-flight.

1. Review state: tasks already `completed`, the task marked `in_progress` (may be half done), `changelog.log`, and the product's `state` and `files_changed`.
2. Claim: delete the expired lock and atomically create a new one with your ID. If either fails or the file changes, stop (the original worker is alive).
3. Verify: sanity-check that tasks marked `completed` actually produced valid output before trusting them.
4. Resume from the first incomplete task, log `resumed_activity`, and report the recovery (previous holder, expiry, verified tasks, resume point).

In `coordination: github`, use `bin/claim.mjs takeover WI-NNN-AN --worker <id> --checkout` on an expired claim with no open PR, then verify completed tasks before resuming ([github.md](github.md)).

## Raising a blocker

Never hold a lock on work you cannot progress.

1. Set the task and activity `status: blocked`.
2. Append to `blockers:` with `id: WI-NNN-B{N}`, `activity_id`, `task_id`, `description`, `raised_at`, `raised_by`, `resolved_at: null`, `resolution: null`.
3. Update `progress.yaml`, then delete the lock (or comment + label `blocked` on the sub-issue/draft PR in `github` mode).
4. Log `blocked` and report every blocked activity and what depends on it.

## Missing or malformed files

- Missing `progress.yaml`, `scope.md` or `plan.md`: stop and report which required file is missing; direct the user to `/work start`.
- Missing `scope-ai.md`: optional; proceed using `scope.md` and ask if unclear.
- Malformed `progress.yaml`: report the parse error and likely cause (indentation, quoting, stray colon) and offer to reconstruct from `plan.md`; never silently overwrite.

## Contention errors

- Lock creation fails: another worker won the race; immediately look for another available activity or report why none are available.
- Version conflict on `progress.yaml`: re-read the file, verify your activity is still yours, merge compatible changes with an incremented `version`, or stop and show both sides if conflicting.

## Backward compatibility (`schema_version <= 2`)

Read any schema version using defaults; write forward by adding fields rather than restructuring unless asked.

- Missing `schema_version`: treat as `1`.
- Missing `activity.actor` or `task.actor`: default `any`.
- Missing top-level `deliverables` / `activity.produces`: pre-v3 legacy mode; track deliverables per activity under `artifacts.deliverables` (`id`, `title`, `path`, `activity`, `status: pending|draft|complete`, `files_changed`).
- Missing `files_changed`: default `[]`; missing optional `artifacts.*`: default `null`.
