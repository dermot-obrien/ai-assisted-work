# Skill Bundles

A bundle is a repository holding one or more Agent Skills, an optional ontology module and a
`bundle.json` manifest at its root. [DD-11](../about/design-decisions.md#dd-11-skill-bundles-versioned-skill-identifiers-and-a-layered-ontology), as narrowed by [DD-20](../about/design-decisions.md#dd-20-the-work-layer-names-no-other-frameworks-concepts) (the work layer names no other framework's concepts),
is the decision; this page is the reference for writing and checking one.

## bundle.json

```json
{
  "$schema": "pkg:generic/dermot-obrien/ai-assisted-work/bundle-schema@1.0.0",
  "name": "diagram-model",
  "owner": "dermot-obrien",
  "description": "Diagrams and documents as two views of one model.",
  "license": "CC-BY-4.0 AND Apache-2.0",
  "homepage": "https://github.com/dermot-obrien/diagram-model",
  "derived_from": ["https://github.com/dermot-obrien/ai-assisted-work/tree/<commit>/skills/model"],
  "skills": [
    {
      "name": "model",
      "path": "skills/model",
      "version": "0.7.0",
      "purl": "pkg:generic/dermot-obrien/diagram-model/model@0.7.0",
      "requires": [],
      "check": {
        "command": ["python", "bin/model.py", "doctor"],
        "runtime": "python",
        "description": "The workspace's bindings for model resolve"
      }
    }
  ],
  "adapters": { "claude-plugin": ".claude-plugin/marketplace.json" }
}
```

| Field | Meaning |
|---|---|
| `name`, `owner` | The bundle and its owner: the namespace of every purl the bundle issues |
| `license` | An SPDX expression for the bundle |
| `homepage` | Where a person reads about it. Never used to resolve it |
| `derived_from` | Optional lineage: the source path at the source commit it was taken from |
| `skills[].version` | Equal to `metadata.version` in the skill's `SKILL.md` |
| `skills[].purl` | `pkg:generic/<owner>/<name>/<skill>@<version>` |
| `skills[].requires` | Equal to `metadata.x-skill-requires`: each `{ "purl": <purl without version>, "range": <semver range> }` |
| `skills[].check` | The post-install check, below |
| `ontology` | Optional: `{ "id": <module purl>, "path": <schema file>, "extends": [<requirement>] }` |
| `adapters` | Optional: an agent packaging's file, generated from this manifest, keyed by adapter |

The bundle has no version of its own; each skill and the ontology module carry theirs.

## Post-install check

`skills[].check` is `{ "command": [argv...], "runtime": "python" | "node" | ..., "description": "..." }`.
Paths in `command` are relative to the installed skill's directory. When `runtime` is set,
`command[0]` names it, and an installer may substitute the interpreter it resolved, such as
`python3` or `py -3`.

An installer runs every installed skill's check straight after installing it, and on demand:

- from the workspace root, with `SKILL_DIR` set to the installed skill's directory
- exit 0: the skill and the workspace configuration it depends on are correct
- exit 1: problems, each printed as one line: what is wrong, where, and how to fix it
- exit 2: a usage or environment error, such as a missing runtime
- fast, offline and read-only; an optional tool's absence is a warning, and the exit stays 0

A bundle without checks is valid but discouraged.

`bin/skills.mjs` runs each installed skill's declared `check` straight after `install` and `sync` (`--no-check` skips it). You can also run checks on demand with `validate-bundle.mjs --run-checks`, below, or one at a time with `node .agents/skills/<skill>/bin/check.mjs` from the workspace root.

## Checking a bundle

```bash
node scripts/validate-bundle.mjs .                        # the manifest, against the schema and the skills
node scripts/validate-bundle.mjs --run-checks <workspace> .   # run each skill's check as an installer would
```

The validator has no dependencies. A bundle in another repository keeps a copy of it and of the schema under `scripts/vendor/`, which says which commit of this repository it was taken from.

This repository's `bundle.json` lists only the skill it holds, `work`. A skill that lives in a repository of its own is listed in that repository's bundle, and a workspace declares it by repository in `.agents/skills.json` ([Installing the skills](../../DEPLOYMENT.md#declare-a-workspaces-skills)).

## The work ontology

`schemas/work.schema.json`, `pkg:generic/dermot-obrien/ai-assisted-work/work-ontology@2.0.0`, defines WorkItem, Activity, Task, Initiative, Deliverable, Stakeholder, Objective, Cadence and the
shared primitives as `progress.yaml` holds them. It depends on no other ontology and names none. Any ontology may reference it by `$ref` and extend its types with
`allOf`:

```json
{ "allOf": [ { "$ref": "pkg:generic/dermot-obrien/ai-assisted-work/work-ontology#/$defs/WorkItem" },
             { "properties": { "budget_points": { "type": ["number", "null"] } } } ] }
```

- A Deliverable is what a work item produces, identified per epic (`WI-001-D1`). Backlog-level ids (`D001`, `D-001`) are accepted too, so they stay stable as a deliverable moves between epics.
- Work changes something, and says what in one generic way: a deliverable's `element_ref`, and the `element_refs` list on an epic or an activity. Each value is the element's own identifier, in whatever form the system that holds it uses. All are optional, and none is looked up.
- WorkType is open: `development`, `architecture`, `consultancy` and `mixed` stay valid, a
  extension contributes `<prefix>:<value>`, and a workspace `x-<value>`.
- From `schema_version: 3`, every activity names the deliverable it `produces`.
- Objects are open, so a field an extension adds validates here.

The schema stays at `schemas/work.schema.json` outside the installed skill so installing `work` does not copy unused schema bytes into agent workspaces. A reference without a version, as in the example above, needs no change when a new version is released. One that names a version, such as `work-ontology@1.5.1`, keeps meaning that version until you change it.

### Moving to work-ontology 2.0.0

Version 2.0.0 removes the fields deprecated in 1.4.0 and their identifier types ([DD-21](../about/design-decisions.md#dd-21-ai-assisted-work-stands-alone)).

| Removed | From | Instead |
|---|---|---|
| `platform`, `context_ids` | An epic | `element_refs`, or keep the field |
| `capability`, `architecture_building_block`, `solution_building_block`, `control_ids`, `enforcement_control_ids` | An activity | `element_refs`, or keep the field |
| `changes_published_language`, `evidence_control_ids` | An epic | Keep the field |
| `evidence_due` | A cadence | Keep the field |

No work item has to change. A file that still carries these fields is valid, because objects are open, but this ontology no longer checks their form. A workspace that wants them checked validates against an extension that defines them. An ontology that references a removed type (`PlatformId`, `ControlId`, `CapabilityId`, `ArchitectureBuildingBlockId`, `SolutionBuildingBlockId`, `ShortId`) defines its own before it moves to 2.0.0.

## The bundles, and what is still needed

Bundles that build on the work ontology are documented in their own repositories, and nothing here depends on them. This page stays with the installer: the bundle format, the check and the work ontology.
