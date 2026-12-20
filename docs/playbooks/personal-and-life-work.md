# Playbook: personal and life work

How to use a private personal repository and the `work` skill (`3.4.0` or later) as durable, tool-agnostic long-term memory across everything bigger than a to-do list item: ad hoc life admin, bounded personal projects, ongoing open-ended life tracks, and multi-year goals. If you browse and annotate your repository in Obsidian, Logseq or VS Code/Foam, pair this with [Obsidian, Logseq and Git-native note tools](obsidian-logseq-and-git-pkm.md).

## In one paragraph

Put a private git repository on your machine (or private remote) and install `work` into it. Quick single-step tasks stay in your to-do app and never touch the repo. Anything that needs research, multiple steps, external documents or picking up again weeks later becomes a work item with two files (`scope.md` and `progress.yaml`) plus an optional `inputs/` folder for PDFs, quotes and screenshots. Bounded items close when done; open-ended tracks run with `ongoing: true` and rest in `idle` between bursts of effort; multi-year ambitions group related work items under an initiative. Because state lives in plain files, you can return months later in any IDE or AI tool and pick up cold in seconds.

## Where a to-do list ends and this begins

Most personal tasks do not deserve a work item. Triage ruthlessly so the repo stays useful rather than turning into a noisy task list:

| Kind of personal work | Examples | Where it lives |
|---|---|---|
| Single-step task (Chore) | Pay an invoice, book the dentist, reply to an email, buy groceries | Your to-do app or calendar. No `WI-NNN/` folder. |
| Small multi-step ad hoc item (Change) | Switch broadband provider, file annual tax return, plan a long weekend trip | Bounded `WI-NNN` (`scope.md` + `progress.yaml`, optional `inputs/`, no `plan.md`) |
| Major bounded life project (Intervention) | Renovate the kitchen, buy a car or house, plan an overseas move | Bounded `WI-NNN` (`inputs/` + `discovery.md` + `scope.md` + `progress.yaml`, optional `decisions.md`) |
| Open-ended life track (Ongoing epic) | Home maintenance, investing and retirement, health and fitness, homelab | Ongoing `WI-NNN` (`ongoing: true`, rests in `idle` between sessions, never closed) |
| Multi-year life goal | Financial independence, career transition, write and publish a book | Initiative (`IN-NNN`, optional `OBJ-NNN`/`KR-NNN`) grouping bounded and ongoing epics |
| Open question (Inquiry) | Should we install solar and a battery? Which school zone makes sense? | Research first, write down the answer or lesson, then open a work item only if you decide to act |

## Set up once

1. Create a private repository for your personal context:

   ```bash
   mkdir personal-work && cd personal-work
   git init
   ```

2. Install the `work` skill into it (with no `.aaw-config.yaml` needed; defaults put work items in `./change/work-items/` and initiatives in `./change/initiatives/`):

   ```bash
   node <path-to-ai-assisted-work>/bin/skills.mjs install work --copy
   ```

3. Keep `coordination: files` (the default). You need no GitHub issues, no pull requests and no external tracker; git commits give you full history and backup to a private remote whenever you want it.

## Workflow 1: Ad hoc personal work without bureaucracy

Example: switching broadband or insurance, preparing a tax return, or resolving a complex dispute.

1. Run `/work start compare broadband and mobile plans and switch before renewal`.
2. Triage classifies it as a `change` (small bounded item, `ongoing: false`).
3. Drop your current bills, renewal emails or screenshots into `change/work-items/WI-004-broadband-switch/inputs/`.
4. Let the agent read `inputs/`, summarise options into `discovery.md` (if comparing providers), write a 10-line `scope.md` (Intent, Where things stand, Constraints such as minimum upload speed and budget), and create a short `progress.yaml` with one or two deliverables (for example `WI-004-D1: Comparison table and chosen plan`, `WI-004-D2: New contract active and old plan cancelled`).
5. Split agent work from human work cleanly:
   - `actor: agent`: extract terms from PDFs in `inputs/`, compare annual cost, draft cancellation email, build checklist.
   - `actor: human`: phone the provider, enter payment details, sign the contract.
6. Run `/work progress WI-004`. The agent completes all agent tasks, marks your phone call and sign-up `awaiting_human`, prints a short Manual Tasks Report, and stops.
7. Two days later, in a completely fresh chat (or another IDE), tell the agent you finished the call and ask `/work progress WI-004` to wrap up and mark the item `done`.

## Workflow 2: Ongoing life tracks (long-term memory with no end date)

Example: home maintenance, investing and retirement, health check-ups, or a home server.

These tracks have a start and no finish line. You might touch "Home maintenance" intensely for two weekends in spring, then ignore it for four months until a roof quote arrives.

1. Create an ongoing epic (`ongoing: true`) with `/work start`:
   - `scope.md` holds evergreen facts you never want to re-explain to a new chat: property details, preferred tradespeople, standing budget rules, settled decisions ("switched from gas to heat pump in 2026; do not quote gas appliances"), and a 3-line "Where things stand" note.
   - `inputs/` holds raw quotes, warranties, manuals and inspection PDFs.
   - `progress.yaml` holds only the current increment of deliverables and activities.
2. When the current batch of jobs is finished and accepted, `/work progress` moves the epic to `status: idle` instead of `done`.
3. Because the epic is `idle`, `/work status` lists it cleanly under resting tracks and never nags you to close it after 7 days.
4. Four months later, drop a new PDF quote into `inputs/` and tell any agent: "Read WI-002 and add an activity for the gutter replacement quote." The agent already has your full context from `scope.md`.
5. Once `progress.yaml` has more than 10 completed activities, which may take a year or two, the agent compacts older completed entries into `history.yaml` so cold-start context stays tiny; `bin/check.mjs` warns above 15 if that has not happened.

## Workflow 3: Achieving long-term goals

Example: "Reach financial independence in five years", "Transition into independent consulting", or "Write and publish a book".

1. Open an initiative with `/work initiative <goal>`:
   - Capture the strategic goal, time horizon and measurable success criteria (for example "12 months of runway saved and three anchor clients signed", rather than "get finances sorted").
   - Optionally add quarterly Objectives (`OBJ-NNN`) and Key Results (`KR-NNN`) if you like scoring progress every quarter.
2. Attach a mix of bounded epics (concrete milestones you finish and close) and ongoing epics (recurring habits or tracks) by setting `initiative_id: IN-001` on each:
   - `WI-010` (bounded epic): Build cash-flow model and 12-month runway target.
   - `WI-011` (bounded epic): Register company, accounting setup and standard contract template.
   - `WI-012` (ongoing epic): Client pipeline, outreach and quarterly financial reviews.
3. Run `/work status IN-001` once a month or once a quarter. You see every bounded milestone closed, what is currently in flight, what is resting in `idle`, and any human tasks waiting on you.

## Staying on track: low-friction goal check-ins

Long-term personal goals rarely fail from a lack of plans; they fail when tracking becomes heavier than doing, when too many goals compete at once, or when passive files never prompt you on a tired week. Keep a tiny weekly check-in loop on top of your work items:

1. Rule of 3 (hard weekly WIP cap): pick at most 3 small, concrete, finishable commitments for the week (for example: 1 baseline health habit, 1 focused 60-minute step on one active goal, 1 life-admin task). Every other work item rests in `idle` without guilt.
2. Bad-Week Floor: give every weekly commitment both a normal target (e.g. 60 minutes or three sessions) and a minimum floor (e.g. 15 minutes or one session). On a chaotic or low-energy week, hitting the floor counts as a pass so you never fall into an all-or-nothing spiral.
3. One pinned 15-line note (`This-Week.md`): keep a single tiny file pinned at the top of your editor or vault showing only this week's 3 commitments, their bad-week floors and tick boxes. Do not mix multi-year roadmaps or full backlogs onto that screen.
4. 60-second daily anchor (zero forms): once a day, jot or speak two lines into your daily journal ("Today's one win is..." in the morning; "Did it move? If not, what got in the way?" in the evening). Never update YAML or scorecards daily.
5. Pull-first 5-minute weekly check-in (agent does the prep): once a week (or on a recurring schedule), ask your agent to read what already happened before asking you anything:

```text
Run my 5-minute weekly goal check-in.

1. Read This-Week.md, my daily journals from the last 7 days, recent git commits and active WI-*/progress.yaml files.
2. Summarise last week's 3 commitments factually (Done / Floor / Missed) and note what actually consumed my week, without guilt or lecturing.
3. Propose updates to any touched work items and draft any weekly accountability summary I share with others.
4. Ask me one question: what are my 3 concrete commitments (plus bad-week floors) for next week, and which calendar slot will I protect for the hardest one?
```

Once you answer, the agent overwrites `This-Week.md` for the new week and updates any relevant `progress.yaml` / `scope.md` files in one pass.

## Picking up cold after weeks or months

This is where plain-file memory pays off across IDE changes and fresh chats:

1. Start any session with `/work status`. Finished and archived items stay hidden by default; you see active items, resting (`idle`) ongoing epics, open blockers, and any active item left mid-flight for more than 7 days.
2. Pick one item with `/work next WI-NNN` (read-only orientation) or `/work progress WI-NNN` (resume work).
3. The agent reads `progress.yaml` and `scope.md` (especially "Where things stand" and "Constraints and settled decisions"), skipping raw dumps in `inputs/` unless a task asks for one.
4. If the `work` skill has moved to a newer `schema_version` since you last opened that item, the agent detects it from line 1 of `progress.yaml` and upgrades the item cleanly via `references/migrate.md` without losing any history.

## Keeping a personal repo tidy over years

- Archive finished bounded items: once a bounded epic reaches `done` or `abandoned`, move its folder into `change/work-items/archive/`. `/work status` skips `archive/` by default, while `/work start` still scans it so `WI-NNN` numbers never collide.
- Keep `inputs/` raw and `scope.md` evergreen: never let `scope.md` turn into a chronological diary. Update "Where things stand" in place and put long session logs in `notes.md` only if you want them.
- Run `node .agents/skills/work/bin/check.mjs` occasionally (or on `skills.mjs update`): it warns if any active work item is on an older `schema_version` or has more than 15 completed activities still in `progress.yaml` (compaction into `history.yaml` is due above 10).
- Separate contexts by repository: keep personal life in one private repo, side businesses in another, and formal work in your work repo. Each repo carries its own history, privacy boundary and installed `work` skill.

## Checklist

- [ ] Private personal git repository with `work` (`3.4.0` or later) installed
- [ ] Quick single-step errands stay in your to-do app, never as work items
- [ ] Ad hoc multi-step work uses bounded `change` items (`scope.md` + `progress.yaml`, no `plan.md`)
- [ ] Raw PDFs, bills, quotes and screenshots go into `inputs/`, distilled into `discovery.md` and `scope.md`
- [ ] Open-ended life tracks use `ongoing: true` and rest in `idle` between bursts of work
- [ ] Multi-year goals use an initiative (`IN-NNN`) grouping bounded milestones and ongoing tracks
- [ ] Finished bounded items move to `change/work-items/archive/`; long ongoing histories compact to `history.yaml`
