# Playbook: working with Obsidian, Logseq and Git-native note tools

How to open an AI-Assisted Work repository inside Obsidian, Logseq or any other Git-native Markdown tool so your work items stay visually browsable and editable for you, while chat and IDE agents read the exact same files to tell you what is next, distil your rough notes and execute tasks. Works for personal repositories and scales cleanly to formal work and architecture repositories. Pairs with [Personal and life work](personal-and-life-work.md) and [Agile, scaled Agile and quarterly (PI) planning](scaled-agile-and-pi-planning.md).

## In one paragraph

An AI-Assisted Work repository is plain Markdown and YAML in Git, which means you can open the same folder both in a note app (Obsidian, Logseq, VS Code with Foam, Zettlr or SilverBullet) and in any AI coding or chat agent. Keep a clear division of labour: you browse, think, drop PDFs into `inputs/` and jot rough notes directly in Markdown (`notes.md`, `scope.md` or daily journals), while your agent maintains `progress.yaml`, distils notes into `scope.md`, answers "what is next?" and runs tasks. You get a visual cockpit without giving up Git history, agent automation or portability.

## Git-native tools that fit this workflow

Only tools that operate directly on plain local Markdown files inside a Git repository belong here (skip tools locked behind proprietary cloud databases).

| Tool | How it works with an AAW repo | Strengths | Real caveats |
|---|---|---|---|
| Obsidian | Opens the repo folder directly as a vault with no restructuring | Best overall cockpit: fast search, inline PDF/image viewing in `inputs/`, live dashboards via Obsidian Bases (`.base`) or Dataview, hides `.yaml` clutter by default, `obsidian-git` for sync | Ignore `.obsidian/workspace*.json` in `.gitignore` so UI layout churn never pollutes commits; bare `[[scope]]` wikilinks collide across `WI-NNN/` folders |
| Logseq | Opens the same repo using `journals/` and `pages/` | Great for rapid daily-journal capture and block-level outlining; compatible with Obsidian on the same repo if configured carefully | Rewrites plain Markdown paragraphs into hyphenated outliner bullets when you edit a file; must exclude `.agents/`, `skills/` and `archive/` in `logseq/config.edn` so it never mangles skill files |
| VS Code + Foam | Runs directly inside the editor where your coding agent already lives | Zero app switching between PKM and AI agent; supports `[[wikilinks]]`, backlinks, graph view and daily notes without rewriting Markdown into bullets | Less pleasant than Obsidian on mobile or for casual reading and PDF annotation |
| Zettlr, Typora, iA Writer | Opens the repo folder as a lightweight Markdown workspace | Clean distraction-free writing on `scope.md`, `discovery.md` and `notes.md` with zero extra config files | No built-in query dashboards across work items |
| SilverBullet | Self-hosted Markdown workspace backed by a local Git folder | Live queries like Obsidian Bases/Dataview and works from any browser or phone | Requires running a local or self-hosted server |
| GitHub / GitLab web UI (plus mobile Git apps) | Reads the repo directly over Git | Zero install on any device; pull requests give formal review history for team work | Only renders standard Markdown and relative links cleanly (proprietary Obsidian/Logseq syntax degrades) |
| GitBook, MkDocs or Quartz (optional read-only publishing) | Publishes the same Git repo as a browsable site | Clean read-only web view for stakeholders or personal reference alongside Obsidian/Logseq | Publishing layer only; edits still happen in Obsidian, your IDE or Git |

## Two repository topologies (combined vs separate `change` repo)

Before laying out folders, decide whether your enduring reference knowledge and your active change work belong in one repository or in separate repositories. Both work cleanly with `work` via `.aaw-config.yaml`.

| Topology | Best for | How it is organised | When to split |
|---|---|---|---|
| Combined domain + change repository | Personal life vaults, solo consulting, early-stage projects | Top-level folders are your enduring life or domain areas (for example `home/`, `finances/`, `health/`, `career/`, `learning/`, `planning/`). Evergreen notes live inside those areas; active work items live in one `change/work-items/` folder (at the root or inside a planning area via `.aaw-config.yaml`). | Spin out a separate repository only when something becomes an independent venture with its own lifecycle, collaborators, IP or access boundary. |
| Separate domain repositories + one dedicated `change` repository | A business, programme or multi-team organisation | Enduring domains keep their own repositories (for example `business/`, `research/`, `architecture/`, `delivery/`), while one dedicated `change` repository holds `work-items/`, `initiatives/`, quarterly plans and `capacity.yaml` coordinating work across them. | Start here once multiple teams, distinct access controls or separate release cadences exist; a single epic often spans research, architecture and delivery repos at once. |

### Keeping work items visible when nested inside a top-level area

In a combined personal vault, placing `work_items_path` inside a dedicated planning area keeps your top-level Obsidian sidebar purely organised by enduring areas:

```yaml
# .aaw-config.yaml
work_items_path: planning/change/work-items
initiatives_path: planning/change/initiatives
```

The trade-off is that work items sit two folders deep when browsing manually. Pair that layout with either a root-level `Home.md` landing note or a root-level `Work-Items.base` dashboard (below) pointing at your `work_items_path`, so your top-level taxonomy stays clean while active work items remain one click away.

### Coordinating across domain repositories from a dedicated `change` repo

When a business splits `business/`, `research/`, `architecture/` and `delivery/` into separate repositories with one `change/` repository:
- Every cross-cutting epic (`WI-NNN`) lives once in the `change/` repository rather than being duplicated or hidden inside one engineering repo.
- Each epic's `scope.md` links to the relevant architecture docs, research notes or pull requests in the sibling repositories.
- Open `change/` alongside the relevant domain repositories in a multi-root IDE workspace (or clone them as sibling folders) so chat agents can read domain context while updating `change/work-items/WI-NNN/progress.yaml`.

## A clean layout compatible with Obsidian, Logseq and agents

You can open one combined repository in Obsidian, Logseq and an AI agent at the same time by keeping enduring areas at the top level alongside shared PKM folders and one `change/` tree (at the root or pointed to by `.aaw-config.yaml`):

```text
my-work-repo/
├── .agents/skills/work/                # installed work skill (excluded from Logseq & Obsidian search)
├── .aaw-config.yaml                    # sets work_items_path / initiatives_path if nested under an area
├── .gitignore                          # ignores UI state (.obsidian/workspace*.json, logseq/bak/)
├── .obsidian/                          # Obsidian vault settings
├── logseq/
│   └── config.edn                      # hides .agents, .claude, skills and archive from Logseq
├── journals/                           # shared daily notes (set Obsidian Daily Notes here too)
├── pages/                              # evergreen reference notes and topic hubs
├── Home.md                             # optional root landing page with links to key areas and active work
├── Work-Items.base                     # optional Obsidian Base dashboard over WI-*/scope.md
├── <domain-or-life-areas>/             # enduring top-level areas (health, finances, career, research, etc.)
└── change/                             # (or <area>/change/ configured in .aaw-config.yaml)
    ├── initiatives/
    │   └── IN-001-goal/
    └── work-items/
        ├── WI-001-home-maintenance/
        │   ├── scope.md                # living brief + optional 6-line frontmatter mirror
        │   ├── progress.yaml           # canonical agent-maintained state
        │   ├── notes.md                # human free-form notes (edit freely in Obsidian/Logseq)
        │   ├── discovery.md            # research and comparisons
        │   └── inputs/                 # PDFs, quotes, screenshots (viewable inline in Obsidian)
        └── archive/                    # closed bounded work items
```

### Making Obsidian and Logseq coexist peacefully on the same repo

Running both apps on one Git repository works well once you prevent four common clashes:

1. Share one daily-notes folder: Logseq writes daily notes to `journals/YYYY_MM_DD.md`. Point Obsidian's Daily Notes core plugin at `journals` with date format `YYYY_MM_DD` so both tools open the exact same daily note.
2. Stop Logseq from touching skill files or archives: add hidden folders in `logseq/config.edn` so Logseq never indexes or rewrites agent machinery:
   ```clojure
   {:hidden [".agents" ".claude" ".github" "skills" "change/work-items/archive" "node_modules"]}
   ```
   In Obsidian, add `.agents/`, `.claude/` and `change/work-items/archive/` under Settings -> Files and links -> Excluded files so quick-switcher and search stay focused on active work.
3. Respect Logseq's outliner rewriting: Logseq turns regular paragraphs into bullet lists whenever you edit a page in Logseq. Use Logseq freely for `journals/` and `WI-NNN/notes.md`, and prefer Obsidian, your IDE or an agent when editing structured `scope.md` or formal deliverables.
4. Avoid bare `[[scope]]` wikilinks: because every work item folder contains a `scope.md`, bare wikilinks like `[[scope]]` become ambiguous in both Obsidian and Logseq. Use standard relative Markdown links (`[WI-004 scope](change/work-items/WI-004-broadband/scope.md)`) or Obsidian path links (`[[change/work-items/WI-004-broadband/scope|WI-004 Broadband]]`). Standard Markdown links work everywhere: Obsidian, VS Code, GitHub and agents.

### Essential `.gitignore` rules for PKM repos

Commit shared vault config if you want consistent settings across machines, but never commit noisy editor state or backup churn:

```gitignore
# Obsidian transient UI state
.obsidian/workspace.json
.obsidian/workspace-mobile.json
.obsidian/cache
.trash/

# Logseq transient backups and local graph cache
logseq/bak/
logseq/.recycle/
logseq/version-files/
```

## Making work items visible in Obsidian without creating a second master

Obsidian hides `.yaml` files by default. Leave it that way: hiding `progress.yaml` keeps the sidebar clean and stops accidental YAML syntax errors while your agent reads `progress.yaml` directly.

To see all your active and resting work items in Obsidian at a glance, mirror a small 6-line YAML frontmatter block at the top of each work item's `scope.md` (`progress.yaml` remains the single canonical master; the agent refreshes these lines whenever `progress.yaml` changes):

```yaml
---
work_item_id: WI-004
title: Broadband and mobile switch
status: in_progress
ongoing: false
planning_period: Q2-FY27
initiative_id: IN-001
---
```

Use standard `---` YAML frontmatter (not Logseq `key:: value` lines) on `scope.md` because both Obsidian and Logseq parse standard YAML frontmatter cleanly.

With those six properties mirrored onto `scope.md`, drop a `Work-Items.base` file at the root of your vault for a live, zero-maintenance Obsidian Bases dashboard (replace `change/work-items` with your `work_items_path` from `.aaw-config.yaml` if your work items sit inside a top-level area folder):

```yaml
filters:
  and:
    - file.inFolder("change/work-items")
    - '!file.inFolder("change/work-items/archive")'
    - file.name == "scope.md"
views:
  - type: table
    name: Active work items
    filters:
      and:
        - status != "done"
        - status != "abandoned"
        - status != "idle"
    order:
      - work_item_id
      - title
      - status
      - planning_period
      - initiative_id
  - type: table
    name: Resting ongoing tracks
    filters:
      and:
        - ongoing == true
        - status == "idle"
    order:
      - work_item_id
      - title
      - initiative_id
```

Clicking any row opens that work item's `scope.md` directly. You never maintain a hand-edited index page.

## The human-and-agent loop

### Division of labour

| You do (in Obsidian, Logseq or your editor) | Your agent does (in chat or IDE) |
|---|---|
| Browse `Work-Items.base`, `scope.md` and `discovery.md` to see the big picture | Run `/work status` and `/work next` to tell you what is ready, blocked or stale |
| Drop raw PDFs, quotes, meeting notes and screenshots into `WI-NNN/inputs/` | Read `inputs/` and distil structured summaries into `discovery.md` and `scope.md` |
| Jot rough thoughts, meeting notes or decisions into `WI-NNN/notes.md` or `journals/` | Reconcile your notes into `scope.md` ("Where things stand"), `decisions.md` and `progress.yaml` |
| Complete `actor: human` tasks (calls, approvals, sign-offs) | Execute `actor: agent` tasks, refresh `scope.md` frontmatter and run `bin/check.mjs` |

### Workflow 1: Ask the agent "what is next?"

Open a chat agent against the repository (in VS Code, Cursor, Claude Code, Codex, Gemini CLI or Antigravity) and ask:

```text
Run /work status and tell me what needs my attention today:
1. Any human tasks waiting on me (awaiting_human) or open blockers.
2. The top 2 ready next steps across active work items.
3. Any work item untouched for more than 7 days (excluding idle ongoing tracks).
```

When you pick one, open its `scope.md` or `inputs/` in Obsidian to review visually while the agent runs `/work progress WI-NNN`.

### Workflow 2: Take rough notes in Obsidian or Logseq, then let the agent absorb them

During a call, research session or burst of personal admin, do not bother editing YAML. Either:
- Open `change/work-items/WI-NNN/notes.md` in Obsidian or Logseq and type raw bullets under a dated heading, or
- Jot bullets in today's `journals/YYYY_MM_DD.md` tagged with the work item ID (for example `WI-004: called provider, received revised monthly quote; uploaded PDF to inputs/`).

When you next open an agent session, run:

```text
Read my recent notes in <change/work-items/WI-004/notes.md or journals/YYYY_MM_DD.md> and any new files in inputs/.
Propose updates to WI-004/scope.md (including its frontmatter mirror), discovery.md and progress.yaml:
1. Update "Where things stand" and any settled decisions.
2. Mark completed tasks/activities and surface any new blockers or follow-up steps.
3. Tell me what is next.
Wait for my confirmation before writing progress.yaml.
```

### Workflow 2b: Journal-first daily loop (Logseq home screen + automated voice/chat summaries)

When you prefer Logseq for daily journalling (or run a background voice/AI pipeline that injects stream-of-consciousness summaries into `journals/YYYY_MM_DD.md`), make today's journal page the shared daily inbox between you, your background pipeline and your agent skills:

- Separate sections so nothing clobbers: let the background pipeline own its summary heading (for example `## Recordings` or `## Notes`), while your check-in skill owns its own Logseq-native bullet block (`- ## Check-in`).
- Write Logseq-native bullet blocks (`- ` indentation): when a skill injects today's focus (pulled from `This-Week.md`) and a short `- TODO` habit/floor checklist into `journals/YYYY_MM_DD.md`, using `- ` bullets prevents Logseq from reformatting the file on open.
- Sweep weekly back into work items: at the end of the week, let an agent sweep the last 7 `journals/YYYY_MM_DD.md` files (both ticked `- DONE` blocks and injected voice/chat summaries) to tally daily floors, surface progress or blockers against active `change/work-items/WI-*`, and draft next week's commitments.

### Workflow 3: Using this style for formal work

The same vault-plus-agent pattern scales well to formal team, architecture or programme repositories:

- Personal vs shared team repo: in a personal repo, commit directly to `main` whenever you like (`coordination: files`). In a shared team or architecture repo, keep `obsidian-git` auto-push off (or commit onto your own branch) and open pull requests into `main` so reviews and CI checks stay intact.
- Architecture and quarterly planning vaults: architects browse epics (`scope.md`), ADRs (`decisions.md`), discovery notes and linked deliverables in Obsidian or VS Code with Foam, while `quarter-planning --sanity` and `register-sync` operate on `progress.yaml` and `capacity.yaml` underneath.
- Weekly updates with zero duplicate effort: rough daily bullets in `journals/` or `notes.md` feed straight into the weekly reconciliation prompt in [Weekly status reporting against a quarterly plan](weekly-status-reporting.md).

## Avoiding Git and editor conflicts

- Pause auto-commit while an agent is editing: if you use `obsidian-git` on a short auto-commit timer, avoid running a long `/work progress` session simultaneously on the same file, or commit your manual notes first before handing control to the agent.
- Blur Logseq blocks before running an agent: Logseq buffers edits briefly before flushing to disk. Click outside the active block (or wait two seconds) before asking an agent to read a note you just typed in Logseq.
- Keep `inputs/` reasonably sized: plain Markdown and small PDFs/screenshots fit Git easily. If you accumulate huge multi-hundred-megabyte videos or raw archives, keep those in cloud storage and link them from `scope.md` rather than bloating the Git repository.

## Checklist

- [ ] Repository opened in Obsidian, Logseq or VS Code/Foam with `work` installed
- [ ] Transient UI state (`.obsidian/workspace*.json`, `logseq/bak/`) added to `.gitignore`
- [ ] `.agents/`, `.claude/`, `skills/` and `change/work-items/archive/` excluded from Logseq `:hidden` and Obsidian excluded files
- [ ] Shared `journals/` folder configured if using both Obsidian and Logseq on the same repo
- [ ] Standard relative Markdown links used between work items (no ambiguous bare `[[scope]]` wikilinks)
- [ ] Optional 6-line YAML frontmatter mirrored on `scope.md` and `Work-Items.base` added for live Obsidian dashboards (`progress.yaml` remains master)
- [ ] Human edits prose in `notes.md`, `journals/` and `scope.md`; agent maintains `progress.yaml` and tells you what is next
