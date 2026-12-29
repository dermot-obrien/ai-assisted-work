# Design Decisions

Key design decisions for AI-Assisted Work.

## DD-01: Domain-Agnostic Design

### Context

Work management patterns are similar across domains but often get coupled to specific project types.

### Decision

Keep all agents and templates **completely domain-agnostic**:

- No architecture-specific terminology
- No development-specific assumptions
- No research-specific patterns

### Rationale

- Maximizes reusability
- Enables embedding in any project
- Reduces maintenance burden
- Single source of truth for work management

### Consequences

- Domain-specific extensions live in domain repositories
- Templates are generic (users add specificity)

---

## DD-02: Independent Clone, Installed In

> **Superseded 2026-09.** The original decision was submodule-first. See the revision below.

> Note, 5.0.0: the clone stands, but `aaw install`, `bin/aaw.js` and `packages/` are gone. `bin/skills.mjs` installs the skills from the clone, records what it installed in `.agents/skills.lock.json` rather than in `.aaw-config.yaml`, and a workspace can declare its skills in `.agents/skills.json` instead of keeping a clone at all (DD-17). The text below is kept as the record of the 2026-09 decision.

### Context

Need to share agents across repositories without duplication, in organisations where npm
registry access is often restricted but git and GitHub access are not.

### Decision

AAW is an **independent clone**, not a submodule, and installs itself into a workspace:

```
domain-project/
├── .ai-assisted-work/     # Independent clone (or elsewhere on disk)
│   ├── skills/            # Agent Skills — the maintained definitions
│   └── packages/          # CLI, installer, protocol
├── .agents/skills/        # Installed skills (generated)
└── change/work-items/     # Domain work items
```

`aaw install` copies the skills into the workspace. One clone can serve several workspaces;
each records the source path in its own `.aaw-config.yaml`.

### Rationale

- **The clone is the single source of truth**, and the installed copy is generated. Workspaces
  should gitignore the installed skills rather than track them, or the same content ends up in
  several repos and drifts.
- Submodules coupled the consuming repo's history to AAW's, needed `--init` and `--remote`
  discipline that teams routinely got wrong, and offered nothing the clone does not.
- npm git-dependency (`npm i github:dermot-obrien/ai-assisted-work`) works for teams that want
  it, without needing registry access, because `bin/aaw.js` is a committed bundle.

### Revision history

| Date | Decision |
|------|----------|
| 2026-02 | Submodule-first |
| 2026-09 | Independent clone plus `aaw install`; submodules no longer recommended |
| 2026-10 | 5.0.0: `aaw install` removed; `bin/skills.mjs` installs from a clone, a declaration or a local folder |

### Alternatives Considered

| Alternative | Rejected Because |
|-------------|------------------|
| Git submodule | Couples consuming repo history; error-prone update ritual; no benefit over a clone |
| Copy-paste | No update path |
| Monorepo | Too coupled |

---

## DD-03: File-Based Work Tracking

### Context

Work items need tracking without requiring external tools.

### Decision

Track work in files within the repository:

```
work/WI-001/
├── scope.md           # Human-readable scope
├── plan.md            # Human-readable plan
└── progress.yaml      # Machine-readable status
```

### Rationale

- Version controlled with the work
- AI agents can read and update
- No external dependencies
- Portable across tools and organizations

### Trade-offs

| Benefit | Trade-off |
|---------|-----------|
| Portable | No real-time collaboration |
| Version controlled | Manual sync with PM tools |
| AI-readable | Less rich than dedicated tools |

---

## DD-04: Single-Responsibility Agents

### Context

Agents need clear, predictable behavior.

### Decision

Each agent has **one clear purpose**:

| Agent | Single Purpose |
|-------|----------------|
| Start Work | Initialize work item structure |
| Progress Work | Execute tasks, update progress |
| Work Status | Report current status |
| Next Task | Identify the next task to work on |

### Rationale

- Easier to test and validate
- Predictable behavior
- Composable for complex workflows
- Clear documentation

---

## DD-05: Tool-Neutral Instructions

### Context

Users have different AI tools (Cursor, Claude Code, Copilot).

### Decision

Write agent instructions that work with **any AI tool**:

- Markdown-based instructions
- No tool-specific syntax in core
- Cursor rules as optional layer

### Rationale

- Maximum compatibility
- Users choose their tools
- Future-proof as tools evolve

### Implementation

Originally a canonical instruction file plus a per-tool wrapper. Since 2026-09 the wrappers are
unnecessary: the Agent Skills format is itself tool-neutral, so one definition is the artefact
every tool reads. See DD-10.

```
skills/
├── work/
│   ├── SKILL.md            # the definition every tool reads
│   ├── references/         # loaded on demand
│   └── assets/templates/
└── thread/
    └── ...
```

---

## DD-06: YAML for Machine-Readable State

### Context

AI agents need to read and update work status.

### Decision

Use **YAML** for machine-readable state (`progress.yaml`):

```yaml
version: 1
status: in_progress
activities:
  - id: A1
    status: completed
    tasks:
      - id: T1
        status: completed
```

### Rationale

- Human-readable
- AI-parseable
- Git-friendly diffs
- Schema-validatable

### Alternatives Considered

| Format | Rejected Because |
|--------|------------------|
| JSON | Less human-readable |
| Markdown | Harder to parse reliably |
| Database | External dependency |

---

## DD-07: Permissive Dual Licence (CC BY 4.0 + Apache-2.0) via REUSE 3.3

### Context

Repository contains both code (TypeScript / JavaScript / build scripts) and content (Markdown skill definitions, YAML templates, agent shims). Each kind needs a licence that fits its medium and that contributors can apply mechanically.

The previous v1 model used AGPL-3.0 + Commercial + CC BY 4.0 — a copyleft-with-paid-escape-hatch arrangement intended to monetise commercial use. In practice this:

- Discouraged adoption: many organisations refuse AGPL outright, regardless of how the framework is used.
- Created friction for the framework's actual use case (instructions consumed by an AI agent), where AGPL's "network use as distribution" clause has unclear application.
- Burdened the maintainer with licence-grant correspondence for legitimate commercial use cases.
- Was inconsistent with the framework's own goal (broad reuse).

### Decision

Permissive dual licence, governed by SPDX identifiers and REUSE 3.3:

- **CC BY 4.0** for content — documentation, skill definitions, agent shims, templates, examples, diagrams (Markdown, YAML, JSON, CSV, images).
- **Apache-2.0** for code — TypeScript, JavaScript, build scripts under `packages/`, `bin/`, and root build files.

Per-file licensing is declared via:

- Inline SPDX headers in source code files (`SPDX-FileCopyrightText`, `SPDX-License-Identifier`).
- Bulk `REUSE.toml` rules at the repository root for content where inline headers are impractical.

A `LICENSE` file at the root explains the model in plain language; full licence texts live in `LICENSES/`.

### Rationale

- **Permissive removes the largest adoption barrier.** AGPL was the single most-cited reason organisations declined to evaluate the framework. CC BY 4.0 and Apache-2.0 are universally accepted in corporate, academic, and government contexts.
- **Two licences, one file each, machine-checkable.** REUSE 3.3 was designed for repositories with mixed asset types. SPDX headers make licensing decisions visible at the file level and verifiable by tooling.
- **Apache-2.0 carries an explicit patent grant** — important for code that ships in commercial products.
- **CC BY 4.0 is the correct fit for the content half.** Skill definitions and templates are creative works, not source code; CC BY 4.0 was designed for them.
- **Attribution-only model preserves the recognition the maintainer cares about** without the enforcement burden of copyleft.
- **Trademark protection is handled separately** in the LICENSE file — names and logos are not part of the licence grant, so forks can use the framework freely without diluting the brand.

### Trade-offs

| Benefit | Trade-off |
|---|---|
| Maximum adoption | No copyleft "give back" requirement |
| No commercial-licence sales pipeline | No revenue from commercial use |
| Simpler contribution process | Contributors should add SPDX headers to new code |
| Standard tooling (REUSE) catches violations early | Light upfront effort to set up `REUSE.toml` |

The maintainer's intent for v2 is broad framework adoption, not licence-fee revenue. The trade-off is consistent with that goal.

### Consequences

- Existing v1 forks that rely on AGPL retain that licence in their own copies; the v2 licence change applies forward, not retroactively to past releases.
- A migration note in CHANGELOG.md captures the change for users tracking the project.
- New contributions must include SPDX headers on new code files (covered in CONTRIBUTING.md).

---

## DD-08: Contribution Model

### Context

Need to enable community contributions while maintaining quality.

### Decision

Open contribution model with quality gates:

1. Issues for discussion
2. PRs for contributions
3. Domain-agnostic requirement
4. Maintainer review

### Rationale

- Low barrier to contribute
- Quality through review
- Community can improve foundation
- Domain-specific stays in domain repos

---

## DD-09: Template Extensibility

### Context

Organizations need to customize templates.

### Decision

Base templates with clear extension points:

```markdown
---
# Core fields (don't modify)
id: "{ID}"
status: "{STATUS}"

# Extension point (add your fields)
# org_metadata:
#   your_field: ""
---
```

### Rationale

- Core structure maintained
- Organizations add fields
- Upgrades don't break extensions
- Clear boundary

---

## DD-10: Agent Skills as the Distribution Format

> Note, 5.0.0: the decision stands. What places the skills changed: `bin/skills.mjs` replaced `aaw install`, and the install-time sweep of old shims went with it (DD-17). Statements below about `aaw install` describe the framework up to 4.0.0.

### Context

AAW originally shipped each workflow as a canonical Markdown instruction file plus one thin
shim per AI tool, because every tool had its own incompatible layout and the only portable
artefact was a pointer.

Anthropic released the Agent Skills format as an open standard in December 2025. It is now
stewarded by the Agentic AI Foundation, a Linux Foundation project, and `.agents/skills/` is
read natively by OpenAI Codex, Cursor, GitHub Copilot, VS Code and Gemini CLI.

### Decision

Ship each workflow as a standalone **Agent Skill**: a directory holding a `SKILL.md` with
`name` and `description` frontmatter, plus optional `references/`, `scripts/` and `assets/`.

`aaw install` places them at `.agents/skills/<name>/` and links `.claude/skills/<name>` at the
same directory, because Claude Code reads only `.claude/skills/`.

### Rationale

- **The premise behind the shim is gone.** The portable artefact is now the skill itself.
- **Shims cost model invocation.** The Claude, Cursor and Copilot shims carried no
  `description`, so those tools could only run AAW when the user typed the slash command. A
  skill's description lets an assistant reach for it when a request matches.
- **Shims defeat progressive disclosure.** A shim points at one large instruction file read
  whole on every invocation. A skill loads its name and description at startup, its body on
  activation, and its references only when a branch needs them.
- **One definition, not five.** Twenty-five hand-maintained shim files became five skills.

### Trade-offs

| Benefit | Trade-off |
|---------|-----------|
| One definition for every tool | Claude Code needs a link, since it does not read `.agents/skills/` |
| Model invocation, not just slash commands | Descriptions must be written carefully, since they are the whole trigger surface |
| Progressive disclosure | Long procedures must be split into `references/`, which is more authoring work |
| Self-contained and droppable | Shared templates are bundled per skill, so a few small files are duplicated |

A workspace also configured for Claude Code may list each skill twice in Cursor and Copilot,
which read both paths. Because the second is a link to the first, both entries are the same
content.

### Consequences

- The per-tool shims under `skills-for-agents/` and the instruction files under
  `packages/skills/work-management/` were removed in 3.0.0, and the shim machinery itself in
  3.1.0 once AI-Assisted Architecture and AI-Assisted Research had both migrated and nothing
  declared `shims` any more. Gone with it: the `shims` and `source_token` manifest keys, the
  `source_token` rewrite that existed only to keep shim pointers resolving, and a second copy
  of the same copy-and-rewrite machinery in the interactive bootstrap.
- What remains is the install-time sweep that removes shims a framework previously wrote.
  That is a migration aid rather than shim support, and it can go once no workspace predates
  the migration. `aaw install` sweeps
  away shims it previously wrote, since they point at files that no longer exist.
- The reference documentation that lived alongside those instruction files — concepts,
  lifecycle, scaling limits, work-type notes, agent boundary rules — moved to `docs/concepts/`
  rather than being deleted with them.
- Skills are validated against the spec with `skills-ref validate`.

## DD-11: Skill Bundles, Versioned Skill Identifiers and a Layered Ontology

> Note, 5.0.0+: the single installer this decision called for is `bin/skills.mjs`, and `aaw install` is removed. The protocol package and its `schema.ts` projection are gone with the rest of `packages/`, so `scripts/check-protocol-schema.mjs` is too. The work ontology lives at `schemas/work.schema.json` (kept outside `skills/work/` so installed workspaces stay minimal), with the same identifier. The text below is kept as the record of the decision.

### Context

DD-10 made each workflow an Agent Skill. Since then, general-purpose skills have left the
frameworks for repositories of their own: `markdown-deck` and `model` left AAW, and `pattern`
left AI-Assisted Architecture (AAA), for the markdown-deck, diagram-model and
architecture-pattern repositories. Quarter planning is following, into a delivery-planning
repository. Doing that exposed seven things the frameworks had left implicit:

1. A skill declared what it needed by name alone (`x-skill-requires: "model@^0.6.0"`), with
   no owner or repository, so two repositories shipping a skill of the same name were
   indistinguishable.
2. Where an identifier did name a repository, it named the hosting service too
   (`github.com/<owner>/<repo>`), so moving to another host or an internal mirror would have
   changed every identifier.
3. Versions and release tags belonged to the repository (`diagram-model--v0.6.0`), not to
   the skill it held, and the only packaging that resolved dependencies was one agent's
   plugin system, which treated the whole repository as one package.
4. The Agent Skills specification has no namespace. A skill installs at
   `.agents/skills/<name>`, so two skills with the same name cannot be installed side by
   side, whatever repository each came from.
5. The concepts AAW originated were defined elsewhere. WorkItem and Activity were defined in
   each workspace's own schema, Initiative in AAA's base ontology, and AAW itself held only
   TypeScript types (`packages/protocol/src/schema.ts`) that had fallen behind its own
   skills: they carry no `work_item_level` and no `produces`.
6. Delivery-planning concepts (programmes, milestones, gates, commitments) sat in AAA's base
   ontology, so the architecture framework defined the delivery vocabulary that architecture
   work depends on, which is the dependency inverted.
7. Two installers existed: `aaw install` for the frameworks and a per-workspace script for
   the standalone repositories.

### Decision

Nothing below depends on a particular agent or a particular hosting service. Where an agent
or host has its own packaging, that packaging is an adapter generated from what is decided
here, never the source of it.

**Bundles.** A bundle is one version-controlled repository holding one or more skills under
`skills/<name>/`, an optional ontology module under `ontology/`, and a bundle manifest,
`bundle.json`, at its root. The manifest names the bundle, lists each skill with its version
and its requirements, names each ontology module with its version, and states the bundle's
licence and lineage. It is the only source of that information: an agent's plugin or
marketplace file, where an agent has one, is generated from it. A bundle declares its
dependencies on other bundles' skills and ontology modules, never on a framework being
installed. The frameworks are bundles too: AAW, AAA and AI-Assisted Research (AAR) are
bundles that happen to hold several skills.

**Identifiers are URIs, and say nothing about where a skill is hosted.** A skill is
identified by a Package URL (purl, ECMA-427) of the `generic` type, with the owner and the
bundle as its namespace and the skill as its name:

```
pkg:generic/<owner>/<bundle>/<skill>@<version>
pkg:generic/dermot-obrien/diagram-model/model@0.6.0
```

The `generic` type names no registry and no host. The same skill keeps the same identifier
whether its bundle lives on GitHub, another Git host, an internal mirror or an archive. Where
a bundle is fetched from is resolution, not identity: an installer maps an owner, or an
owner and bundle, to a base location through a source map the workspace configures, and a
default entry covers the public source. Moving host or adding a mirror changes one source
map entry and no identifier.

A requirement is an identifier without its version, followed by a Semantic Versioning range,
comma separated in `metadata.x-skill-requires`:

```
x-skill-requires: "pkg:generic/dermot-obrien/diagram-model/model ^0.6.0, pkg:generic/dermot-obrien/markdown-deck/markdown-deck ^0.6.0"
```

Ranges use the familiar `^`, `~` and comparison forms of Semantic Versioning. When the
Version Range Specifier (VERS) completes standardisation beside purl, ranges may also be
written in its `vers:semver/...` form, which states the same constraint. A bare skill name
is allowed only for a skill in the same bundle.

**Versions.** Each skill is versioned with Semantic Versioning in `metadata.version` and in
the bundle manifest, and the two must agree. The bundle has no version of its own: two
version streams for one release would drift. A framework that also ships code, such as
AAW's installer and protocol packages, versions that code separately, as it does today. A
release of a skill is tagged `<skill>--v<version>` in its repository, so a bundle holding
several skills releases each independently. Where an agent's packaging versions packages,
its adapter packages each skill separately, so the agent sees the skill's version.

What is a breaking change is stated, not assumed. A major version, or a minor version before
1.0.0, is required for any of:

- renaming the skill
- removing or renaming a binding in `inputs.toml`, or making an optional one required
- removing or renaming a field, file or identifier shape the skill reads (its data contract)
- removing or changing the meaning of a command-line option or command
- changing the shape or location of a file the skill writes
- a new major version of an ontology module the skill depends on

A requirement states a range. An installation pins an exact commit, so a build is
reproducible and moves only when someone moves the pin.

**Skill names.** An identifier distinguishes skills; it does not let two skills of one name
be installed together, because the install path is the name. Skill names are unique across
the bundles a workspace installs. Families use a prefix (`aaw-`, `aaa-`); a standalone skill
takes a distinctive name. Generic names already published (`model`, `pattern`) are debt,
renamed at their next major version with the old name kept as an alias for one release.

**Ontology layering.** Each bundle that defines domain concepts publishes them as a JSON
Schema module. A module's `$id` is a purl in the same form, naming the module as a component
of its bundle, such as `pkg:generic/dermot-obrien/ai-assisted-work/work-ontology@1.0.0`. It
identifies the module and is resolved from the installed bundle, never fetched from a host.
Modules reference each other by `$ref` and never copy a definition. The layers, each
depending only on those beneath it:

| Layer | Bundle | Holds |
|---|---|---|
| Work | AAW | WorkItem, Activity, Task, Initiative, Deliverable, Stakeholder, and the shared primitives (external references, notes) |
| Delivery | delivery-planning | Epic and story as profiles of WorkItem and Activity, the work plan, capacity and resourcing, deliverable types, products and feature requests, programmes, milestones, gates, commitments and slips |
| Architecture | AAA | Capabilities, platforms, building blocks, interfaces and integrations, patterns, decisions, risks, controls, standards, views |

A higher layer extends a lower one's types with `allOf`, adding its fields, rather than
redefining them. An epic is a WorkItem whose `work_item_level` is `epic`, with the planning
fields added; a story is an Activity with its page route and request references added. A
workspace composes the modules it uses into its active schema and adds its own extensions.

A bundle depends on another bundle's ontology module, not on that framework being installed.
A skill reads data through its own documented data contract, so it runs in a workspace that
produces the data some other way.

**One installer.** A single installer reads bundle manifests, resolves identifiers through
the workspace's source map at their pinned commits, installs into `.agents/skills`, links
the directory each configured agent reads (`.claude/skills` for Claude Code, for example),
and reports drift. It knows agents only as a list of directories to link. It replaces both
the skills wiring in `aaw install` and the per-workspace script.

#### The manifest

`bundle.json` is defined by `schemas/bundle.schema.json` in AAW, whose `$id` is
`pkg:generic/dermot-obrien/ai-assisted-work/bundle-schema@1.0.0`. It holds the bundle's
`name`, `owner`, `description`, `license` (an SPDX expression), `homepage` and optional
`derived_from`; each skill's `name`, `path`, `version`, `purl`, `requires` (each a purl
without its version, and a `range`) and optional `check`; an optional `ontology` module
(`id`, `path`, and the modules it `extends`, each a purl and a range); and optional
`adapters`, each an agent packaging's file, such as `claude-plugin` for a Claude Code
marketplace. `scripts/validate-bundle.mjs` checks a manifest against the schema and against
the skills: versions and requirements equal each `SKILL.md`'s, purls are formed from the
fields, every skill directory is listed, the ontology module's `$ref`s resolve to modules it
declares, and adapters list each skill at its version. A module references another by its
purl without a version (`pkg:generic/dermot-obrien/ai-assisted-work/work-ontology#/$defs/WorkItem`),
and `extends` states the range, so a minor release of the lower layer changes no reference.

#### Post-install check

Every skill should declare a `check` in the manifest: a command, as an argument vector
relative to the installed skill's directory, with the `runtime` it needs. An installer runs
each installed skill's check straight after installing it, and on demand, such as from a
skills check command. The contract:

- It runs from the workspace root, the repository the skills are installed into, with
  `SKILL_DIR` set to the installed skill's directory.
- Exit 0: the skill and the workspace configuration it depends on are correct. Exit 1:
  problems, each printed as one line saying what is wrong, where, and how to fix it. Exit 2:
  a usage or environment error, such as a missing runtime.
- It is fast, offline and read-only. It never requires an optional tool: an optional tool's
  absence is a warning, and the exit stays 0.

A bundle without checks is valid, but discouraged: a skill whose configuration is wrong
otherwise fails the first time someone uses it, far from the install that caused it.

### Rationale

- **An identifier should outlive its host.** A purl of the `generic` type names an owner, a
  bundle, a skill and a version, and nothing about where the bytes live, so a repository can
  move, or be mirrored inside an organisation, without a single reference changing.
- **A standard beats a convention.** Purl is an Ecma standard (ECMA-427) already used by
  software bills of materials (CycloneDX, SPDX) and vulnerability databases, so skills
  identified this way fit the tooling organisations use to inventory what they run.
- **No agent is the source of truth.** Agent Skills is read by many agents, and each packages
  plugins differently, if at all. A neutral manifest, with generated adapters, keeps every
  agent equal and lets a new one be supported by writing an adapter.
- **A repository is a unit of release and ownership, not of meaning.** Planning skills for a
  sprint, an increment and a year share one data model and travel together, so they belong
  in one bundle, yet each has consumers of its own and a version of its own.
- **Per-skill versions keep a dependency honest.** A requirement on `model ^0.6.0` should not
  move because an unrelated skill in the same repository shipped a breaking change.
- **Concepts belong where they originate.** Work items, activities, tasks and initiatives are
  general work management, AAW's domain (DD-01). Delivery planning specialises them for
  delivering technology; architecture work builds on both. Defining each once, where it
  began, ends parallel definitions drifting apart.
- **Depending on a schema rather than a framework keeps skills portable.** A team can use the
  delivery-planning skills without adopting AAW's workflow, as long as its data meets the
  contract.

### Trade-offs

| Benefit | Trade-off |
|---------|-----------|
| Identifiers survive a move of host or a mirror | A purl is longer than a bare name, and an installer needs a source map to resolve it |
| One standard format, understood by inventory tooling | `generic` purls are not resolved by any public registry; the source map does that job |
| No agent or host is privileged | Each agent's packaging needs an adapter, generated from the manifest |
| Skills version and release independently | More tags, and one agent package per skill rather than per repository |
| Breaking changes are defined | Every skill must keep its data contract and bindings documented |
| Concepts are defined once, where they originate | AAW must publish and maintain a real schema, and AAA's base loses types its consumers use today |
| Skills do not require a framework | A bundle's ontology module is a second artefact to version beside its skills |

### Alternatives considered

- **Hosting URLs as identifiers** (`github.com/<owner>/<repo>/skills/<skill>`): the form
  existing installers accept, but it ties identity to one host.
- **A purl of a host-specific type** (`pkg:github/...`): standard, but still names the host.
- **A domain the owner controls, redirecting to the current host**, as Go's vanity import
  paths do: host-independent, but it needs a domain and a redirect service kept running, and
  an identifier that fails to resolve when that service is down.
- **`tag:` URIs (RFC 4151)**: stable and host-independent, but not recognised by any
  inventory tooling.

### Prerequisites and open points

- AAW's ontology module must exist before anything references it. It becomes the source of
  truth for the work layer, `packages/protocol/src/schema.ts` is generated from it or
  checked against it, and the `progress.yaml` templates are tested against it. Done:
  `schemas/work.schema.json`, `work-ontology@1.0.0`; `scripts/check-protocol-schema.mjs`
  compares `schema.ts` with it and `scripts/test-work-schema.mjs` tests the templates, both
  in CI.
- "Deliverable" and "product" must be disambiguated before the modules split. AAW's
  Deliverable is what a work item produces. Delivery's typed, sized deliverable extends it.
  A registered product that consumers use and raise feature requests against is a delivery
  concept, not AAW's. Settled so: the work module defines Deliverable and has no product.
- AAW's `WorkType` enumerates domains (development, architecture, consultancy), against
  DD-01. It becomes open, with each bundle contributing its values. Done, without breaking
  anything: the four values stay valid, and a layer adds `<prefix>:<value>` (such as
  `delivery:enabler`) or a workspace `x-<value>`.
- AAA's base ontology moves Initiative to the work layer and the programme and delivery types
  to the delivery layer. That is a breaking change to AAA's schema and ships as a major
  version with a migration note.
- The `bundle.json` schema is defined, with AAW as its first user, before other bundles adopt
  it. Done: `schemas/bundle.schema.json`, and AAW's own `bundle.json`.

### Consequences

- The standalone bundles gain `bundle.json`, their `x-skill-requires` moves to purl
  requirements, and their tags to `<skill>--v<version>`, at each skill's next release. Their
  existing agent packaging is regenerated from the manifest.
- The delivery-planning bundle ships the `quarter-planning` skill with a documented data
  contract first, and its ontology module once AAW's work module exists.
- `aaw install` keeps working until the single installer replaces its skills wiring.
- A workspace that mirrors bundles configures one source map entry; no identifier changes.
- Each extraction records its lineage in the new bundle's `NOTICE`, in its manifest, and in
  each `SKILL.md` as `metadata.x-derived-from`, the source path at the source commit.

---

## DD-12 to DD-16: moved

Thread sources, the board, source paths and the merge queue, one list of work, and capture and curation are the `thread` skill's decisions. They moved with the skill to its own repository on 13 October 2026, with their numbers kept.

---

## DD-17: Standalone Skills, AI-Assisted Work as a Bundle

> Note, 5.0.0: the framework scaffolding is removed (WI-005 step 3): `bin/aaw.js`, `packages/`, `framework.manifest.yaml`, the npm workspace, changesets and the release workflow. `bundle.json` lists `thread` and `work` only; the skills that live elsewhere are no longer listed with a `source`, and a workspace declares them by repository in `.agents/skills.json`. AI-Assisted Architecture and AI-Assisted Research are plain bundles of skills installed with `skills.mjs`, so no framework depends on AI-Assisted Work. The last commit with the framework is tagged `v4.0.0`.

> Note, 13 October 2026: `thread` moved to its own repository. `bundle.json` now lists `work` only.

> Note, work 3.12.4: later decisions added flows. The work skill now has eight: start, progress, status, next, initiative, dispatch, flow and pass. The five flows named below are the ones this decision created.

### Context

AAW installed as a framework: six skills, an install engine shared with AI-Assisted Architecture and Research, packages and a CLI. Four skills had already left for repositories of their own. A workspace that needed one skill, such as a work laptop with no npm registry and no access to personal repositories, still had to take the framework, and the five work-item skills depended on each other through the files they share.

### Decision

**Every skill stands alone.** It installs by itself, names no other skill as a requirement, and says what to do with or without another skill installed. Configuration stays in `.aaw-config.yaml`, a workspace file each skill reads only its own keys from.

**The five work-item skills are one skill, `work`,** with five flows. They are one method over one set of files, so splitting them would mean five copies of the format kept in step. The old names stay in its description so they still trigger it.

**The repository is a bundle.** `bundle.json` lists each skill with its version and, for one that lives elsewhere, a `source` (repository and tag); `bin/skills.mjs` installs from it, from one repository, from a mirror or from a local folder, with a lock file.

### Rationale

- One skill can now be brought into a constrained environment without the rest.
- A lock file with hashes makes drift visible without a framework owning the copies.
- `--from` and a mirror cover machines that cannot reach the repositories.

### Consequences

- `thread` moves to its own repository; until then the bundle carries it.
- AI-Assisted Architecture and Research still install through `aaw install`; they follow (WI-004 A9).
- `pattern` and `use-case` still declare requirements; the installer reports them and fetches nothing.

---

## DD-18: Coordination Through GitHub: Plan in the Repository, Claims as Branches

### Context

The work skill's concurrency protocol (lock files in `locks/`, an optimistic `version` in `progress.yaml`) is sound when every worker shares one filesystem. Contemporary delivery does not look like that. A feature is implemented on branches, reviewed in pull requests and tracked in issues, and parallel agents each run in their own worktree, clone or cloud session. The question was how work items, activities and tasks fit that flow, and in particular whether the plan could live on a GitHub issue and still give workers the isolation the files give them.

What gives the files their isolation is a single operation that refuses: an exclusive create that fails if the file exists. Each candidate home for the plan and the claims was judged by whether it offers one.

| Option | Shared between checkouts | An operation that refuses | Verdict |
|---|---|---|---|
| Lock files and `progress.yaml` in each checkout | No: each clone has its own copy until merge | Only within one filesystem | Two workers in two clones both claim the same activity. Fine for one checkout, wrong for parallel agents |
| `progress.yaml` as YAML in an issue body | Yes | No: an edit replaces the whole body without checking what it replaced | Concurrent updates are silently lost. Also unreviewed, outside the code's history, and capped in size |
| Issue assignees or labels as the claim | Yes | No: both adds succeed | Two workers both assign themselves; nothing tells either |
| One issue per activity, each worker writing only its own | Yes | No, but writes are partitioned | Removes contention on state, not on the claim: two workers can still start the same activity |
| A branch per activity on the remote, created with `--force-with-lease=<ref>:` | Yes | Yes: the server applies a ref update only if the ref still has the expected value, here "absent" | Exactly one of several racing workers creates it. This is the compare-and-swap the files had |

Two details matter. A push of a commit the remote already has reports success ("up to date") whatever the lease, so the claim must be a commit no other worker could have made: an empty commit carrying the holder, the lease and a nonce. And a lease needs a clock the holder renews without extra work: every push renews it, because expiry counts from the newest commit on the branch.

### Decision

**A workspace chooses its coordination.** `coordination: files`, the default, keeps the protocol as it was, for one checkout. `coordination: github` is for workers in separate checkouts:

- **The plan lives in the repository.** `scope.md`, `plan.md` and `progress.yaml` are committed, reviewed and versioned with the code. `progress.yaml` stays the source of truth.
- **The claim is a branch.** Activity `WI-012-A3` is claimed by creating `wi/WI-012-A3` on the remote, with `bin/claim.mjs`. A worker refused (exit 3) picks other work. An expired claim is taken over with the same compare-and-swap against the observed head, building on the dead worker's commits.
- **The state is what has merged.** Each activity branch changes only its own block of `progress.yaml`, never the version header, so parallel pull requests merge without conflict. The base branch says what is done; claim branches and pull requests say what is in flight. A merge is the acceptance of the product it completes.
- **Issues are a view.** With `issues: github`, the work item becomes a tracking issue and each activity a sub-issue, written from `progress.yaml` and never read back. They are where people talk and where human tasks are assigned.
- **Two shapes.** Trunk: activity pull requests go into `main`, each merged by a person, the plan having merged first. Integration: they go into the work item's own branch, which a person merges into `main` once; with `integration_merge: agent`, agents may merge reviewed activity pull requests into it, which is what lets "implement this feature" run to a single pull request without a person in the loop until the end.
- **A flow to start the workers.** `/work dispatch WI-NNN` puts the plan on the remote, mirrors it to issues, and starts one worker per available activity, each in its own checkout running `/work progress`.

### Rationale

- The guarantee comes from git's own ref update, which every host implements, so it holds on GitHub, on any other host, and on a bare repository in a test.
- Plans in the repository are reviewed like code and survive a change of tracker. Issues mirror them for people without becoming a second source of truth.
- Partitioning `progress.yaml` by activity block and leaving the header alone turns the one shared file into many small, non-overlapping edits that git merges by itself.
- Nothing in the method changes: products first, activities derived from them, one worker per activity, state updated before the claim is released (in this mode: before the pull request is marked ready).

### Consequences

- `bin/claim.mjs` (claim, list, takeover, release) joins the work skill, with tests that race several clones for one activity.
- `progress.yaml` gains optional `issue` and `pr` per activity and `artifacts.issue` and `artifacts.base`; older files are unaffected.
- `.aaw-config.yaml` gains `coordination`, `base_branch`, `coordination_remote`, `issues` and `integration_merge`. With `coordination: github`, work items must be inside the repository.
- Branch protection must allow workers to create branches matching `wi/*`.
- Two activities editing the same lines still conflict at merge. Planning for parallel workers means activities that touch different files where possible.
- The playbook [Parallel delivery through GitHub](../playbooks/github-parallel-delivery.md) is the operating guide.

---

## DD-19: Capability Tiers: Plan High, Specify Down, Escalate Up

> Status: implemented in work 3.10.0. The detail is in [Capability tiers](../concepts/capability-tiers.md); the flow is `references/tiers.md` in the work skill.

### Context

Agents now come in clearly different capabilities and costs. A highly capable model can plan and decide; a cheaper, faster one is reliable only when nothing is left to interpret. Run everything at the top and judgement is paid for on every line; run everything at the bottom and the cheap model guesses. AAW's three levels of work (work item, activity, task) already separate planning from doing, but nothing says how much judgement each level needs, when a task is exact enough to hand down, or what an agent does when it meets a gap.

### Decision

- **Three numbered passes over every work item**, each started with one line, `Run /work pass <n> on WI-NNN as a <tier> worker, id <id>.`, given to one agent or to a pool. The numbers (0 plan, 1 specify, 2 execute) are set in one table. Pool agents find their work by the tier each activity waits for, and avoid each other through the existing branch claims. A `high` plan pass sets scope, products, the activity graph and a tier per task. A `medium` specify pass goes through every activity end to end, does the tasks that need judgement or are quicker to do than to specify, writes the rest out to the low standard, and hands the activity down. A `low` execute pass has one agent per activity work all its specified tasks. An 80/20 heuristic guides how far to push work down: about 80% done by the low tier, about 20% by the tiers that reason and plan. It is guidance only; nothing measures or records it.
- **Three tiers, named by capability, never by model.** `high` plans (scope, products, activity graph, decisions, final quality checks), `medium` specifies and interprets at activity level, `low` executes exact specs. A workspace maps its current models to tiers in `.aaw-config.yaml`. Activities and tasks carry an optional `capability_tier`; untiered work behaves as today.
- **A spec standard for the low tier.** Ordered steps, every value given or copied from a named source, the files read and written listed, and a mechanical `done_when` check (a command and its expected result). No step asks the executor to describe, summarise, decide or choose.
- **An explicit rule for when to stop pushing down.** A task is specified for the tier below only when its spec is no more than half the output it describes, counted over every task that shares the spec (`push_down_ratio`, default 0.5). Otherwise the tier that found it does it.
- **Escalation at every tier.** An agent stops as soon as the work needs judgement its tier does not carry, marks the task `escalated` with `escalated_to` the next tier, records the question in the work item's `escalations` list, and hands the activity up. The tier above respecifies it and sends it back down, does it, or escalates again; `high` escalates to the owner through the existing `actor: human`.
- **Passes and escalations are claim handovers.** With `coordination: github`, `claim.mjs handover` (down after the specify pass, up to escalate) ends the holder's lease at once, and only a worker at or above the named tier may take the claim branch over, keeping the commits and the pull request. A worker that states its tier may claim only an activity whose `capability_tier` on the base branch is that tier.

### Rationale

- Judgement is spent once, where the plan is made, and the volume of the doing runs where it is cheapest. The 80/20 heuristic gives planners a shared sense of how far to push without spending tokens measuring it.
- Tiers outlive models: when a model changes, one configuration line changes; when a cheaper model gets better, plans move work down and the escalation counts show whether that held.
- A mechanical `done_when` means nobody judges a low-tier result, and a mechanical set of escalation triggers means the executor never has to judge whether to guess.
- Escalations land in the record, so a spec that keeps failing is visible as a planning defect, and the fix goes into the spec for every task that shares it.

### Consequences

- The schema gains optional fields on tasks, activities and the work item, and an `escalated` status. Older files stay valid.
- The planning, progress, next and dispatch flows learn tiers, and `/work pass` is a new flow; `claim.mjs` gains `--tier`, `handover`, `escalate`, a tier-gated `claim` and `takeover`; a new `bin/done.mjs` runs a task's `done_when`; the work check gains tier findings. The scripts read `progress.yaml` with a small YAML reader of their own, `bin/yaml-lite.mjs`, so the skill still installs with no dependencies.
- Specs for the low tier are longer and more exact. The stop-pushing-down rule keeps that cost from exceeding the saving.

---

## DD-20: The Work Layer Names No Other Framework's Concepts

> Status: accepted 19 December 2026; the fields were deprecated in work-ontology 1.4.0 (work 3.12.0) and removed in 2.0.0. DD-21 replaces its first decision, the strict chain of dependencies.

### Context

DD-11 layers the ontology as work, delivery and architecture, each depending only on the layers beneath it. The work layer imports nothing, but since work 3.8.0 its schema has defined architecture fields with the architecture framework's identifier forms: an epic's `platform` (`PL-NNN`), `context_ids`, `changes_published_language` and `evidence_control_ids`; an activity's `capability` (`CAP-NNN`), `architecture_building_block`, `solution_building_block`, `enforcement_control_ids` and `control_ids`; a cadence's `evidence_due`. So the lowest layer knows the vocabulary of the highest, and a change in the architecture framework's identifiers would be a change here.

### Decision

- The dependencies form a strict chain: delivery-planning depends on the work layer, and architecture-continuum depends on delivery-planning, reaching the work layer only through it. This is stricter than DD-11, which let a layer depend on any layer beneath it.
- The work layer names no other framework's concepts. The architecture fields above are deprecated in work-ontology 1.4.0 and removed in 2.0.0. The framework that owns them defines them in its own profile, which extends the work layer's types through the layers between, under the same names and forms.
- The work layer's objects stay open, so a work item that records the fields stays valid against this schema before and after their removal, and valid against the composed schema of a workspace that uses the profile.
- The bundle format and the installer (`bundle.json`, its schema and `bin/skills.mjs`) remain this repository's and are shared by every bundle. They are a packaging foundation, not a dependency between frameworks, and carry no domain concepts.

### Rationale

- A framework that knows nothing above it can change without asking those frameworks, and can be adopted alone.
- Keeping the names means moving a field changes which schema defines it, not what a work item says, so no workspace migrates data.

### Consequences

- The templates no longer carry the fields; a workspace that uses an architecture profile adds them where that profile's guidance says.
- The work skill's flows read such fields generically, as fields a workspace's profiles add, and the flow report groups by them where set.
- Outcome measure ids on a cadence's `measure_ids` and a key result's `measure_ref` stay, as free-form ids: from work-ontology 1.5.0 the work layer no longer fixes their form (it fixed `OC-NNN-Mn` before), and the framework that owns the measures types them.

---

## DD-21: AI-Assisted Work Stands Alone

> Status: accepted 29 December 2026; work-ontology 2.0.0 (work 3.13.0).

### Context

DD-20 stopped the work layer from defining another framework's fields, but it still placed that layer at the bottom of a named chain, and the descriptions still spoke of layers and frameworks above. Work and the thing it changes are separate: work is done, and the target is changed. A work model that describes which frameworks sit over it is still tied to them.

### Decision

- AI-Assisted Work depends on nothing else. Its schema, skill and templates name no other framework, and say nothing of how other frameworks depend on one another. That is theirs to decide.
- The fields deprecated in 1.4.0, and their identifier types, are removed in work-ontology 2.0.0.
- One generic field says what the work changes: `element_refs`, a list on an epic or an activity, beside the `element_ref` a deliverable already has. Each value is the element's own identifier in any form. It is optional and never looked up, so any platform can use it.
- A field is added here only when it means the same in any domain. Anything else belongs to an extension.

### Consequences

- No work item changes. Objects are open, so a file that carries a removed field stays valid, though its form is no longer checked here.
- An ontology that references a removed type defines its own before it moves to 2.0.0. [Moving to work-ontology 2.0.0](../integration/skill-bundles.md#moving-to-work-ontology-200) lists them.

---

## Decision Log

| ID | Decision | Date | Status |
|----|----------|------|--------|
| DD-01 | Domain-Agnostic Design | 2026-02 | Implemented |
| DD-02 | Independent Clone, Installed In | 2026-09 | Implemented (supersedes the 2026-02 submodule-first model); `aaw install` replaced by `bin/skills.mjs` in 5.0.0 |
| DD-03 | File-Based Tracking | 2026-02 | Implemented |
| DD-04 | Single-Responsibility | 2026-02 | Implemented |
| DD-05 | Tool-Neutral | 2026-02 | Implemented |
| DD-06 | YAML for State | 2026-02 | Implemented |
| DD-07 | Permissive Dual Licence (CC BY 4.0 + Apache-2.0) | 2026-05 | Implemented (v2.0; supersedes the v1 AGPL-3.0 + Commercial model) |
| DD-08 | Contribution Model | 2026-02 | Implemented |
| DD-09 | Template Extensibility | 2026-02 | Implemented |
| DD-10 | Agent Skills as the Distribution Format | 2026-09 | Implemented |
| DD-11 | Skill Bundles, Versioned Skill Identifiers and a Layered Ontology | 2026-09 | Accepted; manifest, checks and work module implemented |
| DD-17 | Standalone Skills, AI-Assisted Work as a Bundle | 2026-10 | Implemented (4.0.0); framework scaffolding removed (5.0.0); `thread` moved to its own repository on 13 October 2026 |
| DD-18 | Coordination Through GitHub: Plan in the Repository, Claims as Branches | 2026-10 | Implemented (work 3.2.0) |
| DD-19 | Capability Tiers: Plan High, Specify Down, Escalate Up | 2026-12 | Implemented (work 3.10.0) |
| DD-20 | The Work Layer Names No Other Framework's Concepts | 2026-12 | Implemented; fields removed in work-ontology 2.0.0. Its chain of dependencies is superseded by DD-21 |
| DD-21 | AI-Assisted Work Stands Alone | 2026-12 | Implemented (work-ontology 2.0.0, work 3.13.0) |
