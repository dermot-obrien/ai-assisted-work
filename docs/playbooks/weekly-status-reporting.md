# Playbook: weekly status reporting against a quarterly plan

How to run one lightweight weekly collection habit and produce two tailored updates directly from your quarterly plan's `progress.yaml` and `scope.md` files: a programme-wide weekly update for the whole team and stakeholders, and a personal weekly update for your own management and direct team covering only your activities. Pairs with [Agile, scaled Agile and quarterly (PI) planning](scaled-agile-and-pi-planning.md).

The quarterly plan, its committed backlog and its approval stages come from a planning bundle or your organisation's own practice, not from the work model. The work model supplies the epics, their deliverables and optional cadences (`SP-NNN`); this playbook reports against them.

## In one paragraph

At the start of a quarter you agree on epics and commit to a backlog of deliverables, either in a team-level deliverables backlog that a planning bundle keeps, with stable IDs (`D001`, `D058`) that survive moves across epics and quarters, or inside each epic's `progress.yaml` (`deliverables:`). Every week, contributors drop 1 to 2 plain-English lines against their `D###` IDs on one low-friction check-in page (under 60 seconds each), putting anything without a committed `D###` ID under unplanned / ad hoc, and you add any private management notes locally. You copy-paste the week's check-in block into a Markdown file in the repo; an agent reconciles those raw notes into the backlog or `progress.yaml`, and `scope.md`, then generates two reports from the same source of truth: a programme-wide report anchored on committed deliverables across everyone, and a personal/management update filtered to your own deliverables, reviews, leadership work and escalations. Nothing is copied by hand between tools.

This playbook assumes a planning bundle that adds an approval stage to each deliverable (`approval`: `draft`, `sized`, `validated`, `approved`) and keeps the backlog's `epic_id` and `planning_period`. The work model itself has neither; without such a bundle, treat every deliverable of a committed epic as committed and drop the approval lines below.

## One capture, two audiences

Running two separate reporting processes is where weekly updates collapse. Keep one weekly capture and let the agent filter and shape the output by audience:

| Audience | What goes in | How it is filtered | Tone and structure |
|---|---|---|---|
| Programme update (whole team, sponsors, peer leads) | All committed quarterly epics and deliverables across every owner, programme-level ad hoc/cross-epic work, blockers, approvals needed and next week's focus | Every `WI-*/progress.yaml` matching `planning_period` (excluding `audience: management` items), plus cross-epic ad hoc work | Outcome-focused: Epic -> Deliverable table, objective RAG, decisions needed |
| Personal and management update (your manager and your direct team) | Only your own deliverables, reviews/approvals/unblocking you did on other people's epics, standalone leadership or ad hoc items, capacity trade-offs and asks for your manager | Deliverables with `owner: <you>` (or `approver: <you>`), activities you completed (`completed_by`), standalone `WI-*` you lead, plus optional private management notes | Accountability and leverage: what you landed, planned vs unplanned split, escalations for your manager, your focus next week |

### Protect the privacy boundary

Your management update will regularly include topics that do not belong on a shared programme Confluence page or in a programme-wide report (people/1:1s, hiring, performance, budget negotiation, candid escalation framing). Keep that separation mechanical so an agent never leaks private context:

- Shared programme intake: goes on the team check-in page and is reconciled into shared `progress.yaml` / `scope.md`.
- Personal and management-only notes: drop them into a local file such as `change/reports/inputs/<YYYY-WNN>-personal.md` (or mark standalone management work items with `audience: management` in `progress.yaml` or `scope.md`). Tell the reporting prompt to include those only in the management update and exclude them from the programme update.

## Choosing the collection surface (critical comparison)

When working with senior specialists and independent contributors, the collection tool lives or dies on one metric: can someone finish their update in under 60 seconds without irritation?

| Tool | Friction for contributors | Real failure modes (be critical) | Verdict |
|---|---|---|---|
| Confluence (one permanent page) | Lowest: click one bookmarked link, type 2 bullets under your name, click Publish | Fails badly if you turn it into a 6-column PMO table, create a brand-new page URL every week, leave 30 inactive deliverables on it, or treat Confluence as the system of record instead of a disposable intake scratchpad | Best default, provided it stays a slim per-person bullet page (one permanent URL, active items only) |
| Excel (shared workbook) | Medium-high: feels like timesheet compliance; multi-line text in cells (`Alt+Enter`, clipped rows) is unpleasant | Co-authoring filter collisions, desktop vs web quirks, and irresistible column creep ("RAG", "% complete", "Forecast date") until nobody opens it | Avoid for independent contributors; only worth considering if you have 30+ contributors who already live in a shared workbook |
| CSV (in git or SharePoint) | Highest for humans: raw quoting, broken columns, PR/commit ceremony just to write two sentences, Excel mangles dates and UTF-8 | Contributors simply will not touch it | Never use CSV as a human input surface; keep CSV strictly as a machine export format |
| Jira | High ceremony for architecture work: logging in, navigating multiple boards, transitioning tickets and commenting takes 5 to 10 minutes | Architecture, design reviews, stakeholder alignment and unblocking rarely map cleanly to Jira tickets, and ticket states ("In Progress") hide whether a deliverable is healthy or blocked on a human decision | Do not use Jira as the collection ask; use it only passively as a pull-first evidence source if tickets already exist |

### Why per-person bullet blocks beat a wide Confluence table

Even in Confluence, a 5- or 6-column table creates quiet friction: narrow cells wrap awkwardly on a laptop, pasting links or sub-bullets fights the table editor, and contributors waste time scanning rows to find their own work.

Instead, use one permanent Confluence page organised as per-person bullet blocks for the current week, pre-populated by your agent with only each person's 1 to 3 active deliverables. Contributors press `Ctrl+F` for their name, type 1 to 2 plain lines beneath each item, optionally jot unplanned work at the bottom of their block, and hit Publish.

Copy-paste template: [weekly-checkin-page.md](../templates/weekly-checkin-page.md) (includes both the recommended per-person bullet layout and a slim 3-column table fallback for co-owned deliverables).

## What the reports read (zero extra tracking files to maintain)

| Report section | Where the agent reads it |
|---|---|
| Committed quarterly backlog | Your team's deliverables backlog, where a planning bundle keeps one, and/or every `WI-*/progress.yaml` matching `planning_period` (e.g. `Q2-FY27`), reading `id` (`D001`, `D058`), `epic_id`, `name`, `owner`, `state`, `approval`, `approver` and `depends_on` |
| Weekly movement | Changes since last week from `git log` / merged pull requests, `activities[].completed_at`, and "Where things stand" in each epic's `scope.md` |
| Your personal activities | Deliverables where `owner` or `approver` is you, activities attributed to you, standalone `WI-*` you own, and optional `change/reports/inputs/<YYYY-WNN>-personal.md` |
| Unplanned and cross-epic work | Active standalone work items (`planning_period: null`) and any ad hoc item listing `related_work_item_ids` against committed epics |
| Blockers and escalations | Open entries in `blockers:` (`resolved_at: null`) and `actor: human` tasks marked `awaiting_human` (especially deliverable sign-offs) |
| Next week's focus | Ready activities and deliverables from `/work next` across active epics, plus any active `cadence.yaml` sprint goal |

## The weekly routine (15 minutes)

```
1. Collect low-friction updates (Thursday afternoon)
     one permanent Confluence page (per-person bullet blocks, active items only)
     fallback for page-averse contributors: 3-line chat nudge or pull-first confirm
     optional: jot your private management notes in change/reports/inputs/<YYYY-WNN>-personal.md

2. Reconcile raw updates into the files (3 min)
     copy the Confluence week block into change/reports/inputs/<YYYY-WNN>.md (or paste in chat)
     agent proposes updates to deliverables[].state, blockers:, scope.md and ad hoc items

3. Hygiene check and generate both reports (5 min)
     run node .agents/skills/work/bin/check.mjs and the dual-output reporting prompt below
     produces: (a) programme weekly update, (b) personal/management update, (c) next week's check-in block

4. Review, send and refresh (5 min)
     sense-check RAG, double-check no private items leaked into the programme report
     send both updates and paste next week's refreshed block to the top of the Confluence page
```

## Collecting updates from reluctant contributors (asymmetric friction)

Senior specialists and independent contributors rarely maintain YAML in git or fill out multi-column status forms. Keep friction radically low on their side (under 60 seconds, plain text, right where they already work) and let your agent do 100% of the parsing, normalisation and aggregation.

### Mechanism 1 (recommended): One permanent Confluence page (per-person bullet blocks, enforced by `D###` ID)

Use [weekly-checkin-page.md](../templates/weekly-checkin-page.md) on one permanent Confluence URL pinned in chat. Each week, prepend a new `## Week ending YYYY-MM-DD` block at the top and move last week's block under a collapsed archive divider:

```markdown
## Week ending 2026-05-08 (Q2-FY27)
Cutoff: Thursday 16:00. 1 to 2 plain lines per item; rough notes are fine. No RAG, no % complete.
Keep each update under its D### ID; anything without a committed D### ID goes under Unplanned / ad hoc.

### Alex
- D012 Service token policy (was: drafted, review booked Tue):
  - Review done; waiting on security input on rotation window before finalising.
- Unplanned / ad hoc (anything without a committed D### ID):
  - Spent half a day helping another team debug token expiry.

### Sam
- D058 Trace schema (was: in_review, waiting on Architecture Lead):
  - Still awaiting sign-off; no changes.
- Unplanned / ad hoc (anything without a committed D### ID):
  - (none)
```

How ID-based classification keeps committed vs unplanned scope honest when you copy-paste the block into `change/reports/inputs/<YYYY-WNN>.md`:
- Valid `D###` with `approval: approved` and current `planning_period`: matched strictly by ID (even if the contributor renamed or paraphrased the title) and reported under Committed Deliverables.
- Valid `D###` with `approval: draft` or another `planning_period`: flagged explicitly as uncommitted or early-start backlog work so it never inflates committed progress.
- No `D###` (or listed under `Unplanned / ad hoc`): routed automatically to Unplanned / Ad Hoc.

Rules that keep contributors updating it:
- Keep the exact same URL every week so it is one bookmark or one pinned link.
- Pre-fill each person's 1 to 3 active `D###` deliverables and "(was: ...)" state so they never stare at a blank page.
- Ask for plain English only (no RAG guessing, no percentage complete, no template ceremony).
- Give every person an `Unplanned / ad hoc` bullet right in their block so hidden capacity drains surface naturally.
- Treat Confluence strictly as a disposable intake scratchpad; `progress.yaml`, and any backlog file a planning bundle keeps, in git remain the single source of truth.

### Mechanism 2: 3-line async chat nudge (Slack, Teams or email)

When someone still ignores the Confluence page, let your agent generate a short Thursday nudge naming only their active deliverables:

```text
Quick check for Friday's Q2 report on your active deliverables:
- D012 Service token policy (currently: drafted)
- D058 Trace schema (currently: in_review)
Reply with a quick line against each D### ID, plus anything unplanned that took time. Bullets or rough notes are fine.
```

Copy the raw replies straight into `change/reports/inputs/<YYYY-WNN>.md` (or paste into chat); do not tidy them up by hand.

### Mechanism 3: Pull-first, confirm by exception (zero blank boxes)

For the most report-averse contributors, let your agent check git commits, pull requests, Confluence edits or existing Jira activity from the last 7 days first, draft a one-line status for their deliverables, and send a 10-second confirmation ("Looks like D058 went to review and D001 was accepted; let me know by Friday 10am if anything is wrong or blocked"). People correct a draft far faster than they write from scratch.

### Handling non-responses cleanly

If someone does not reply before the cutoff, do not chase repeatedly or invent progress. Let the report record "No update received this week (last moved YYYY-MM-DD)" factually alongside the last known state.

## Running the reconciliation and dual-output prompts

### Step 1: Reconcile team updates into `progress.yaml` and `scope.md`

Copy this week's Confluence block (plus any chat replies or 1:1 notes) into `change/reports/inputs/<YYYY-WNN>.md` (or paste into chat), then run:

```text
Read the raw team updates in <change/reports/inputs/YYYY-WNN.md or pasted below> and compare them against the team's deliverables backlog (if there is one), progress.yaml and scope.md for planning_period <Q2-FY27>.

Match every item strictly by its deliverable ID (D### or WI-NNN-D#):
- Valid ID with approval: approved in <Q2-FY27> -> Committed Deliverable update.
- Valid ID with approval: draft or a different planning_period -> flag as Uncommitted / Early-Start Backlog work.
- No valid deliverable ID (or under Unplanned / ad hoc) -> route strictly to Unplanned / Ad Hoc work.

Propose exact updates before editing:
1. Deliverable state transitions (planned / drafted / in_review / accepted). Never mark a deliverable accepted unless the approver accepted it.
2. New or resolved blockers in blockers:.
3. Updated "Where things stand" lines in each touched epic's scope.md.
4. Any newly mentioned standalone or cross-epic ad hoc work items to capture (linking related_work_item_ids where they touch committed epics).

List anyone with an active deliverable who sent no update so it is noted factually.
```

Once you confirm, let the agent apply the edits and run `node .agents/skills/work/bin/check.mjs`.

### Step 2: Verify deliverable states honestly

Before generating the reports, confirm:
- An epic with all activities `completed` while its deliverable sits waiting on a reviewer stays `in_review`, not `accepted`.
- `approval` (`draft | sized | validated | approved`) stays visible beside `state` so mid-quarter scope additions (`approval: draft`) stay distinct from the committed baseline (`approval: approved`).

### Step 3: Generate both weekly updates and refresh next week's check-in page

Paste this into any chat or IDE session inside the repository:

```text
Produce two weekly updates for planning_period <Q2-FY27> (week ending <YYYY-MM-DD>) and refresh next week's check-in page.

Read progress.yaml and scope.md for all work items in <Q2-FY27> (excluding archive/ unless closed this week), plus any active standalone or cross-epic ad hoc work items (check related_work_item_ids and recent git commits from the last 7 days). Also read <change/reports/inputs/YYYY-WNN-personal.md if present> ONLY for Output 2.

Output 1: Programme-wide weekly status report (for the whole team and stakeholders)
Exclude any work items marked audience: management and exclude private notes from *-personal.md.
Include:
1. Executive summary (overall RAG with one-line reason, 3 bullets: landed this week, risks/watch items, decisions or approvals needed).
2. Committed deliverables by epic: table of Epic, Deliverable ID and name, Owner, State (planned/drafted/in_review/accepted), Approval (draft/approved), Approver, and weekly movement. Report deliverable acceptance separately from activity progress.
3. Ad hoc and cross-epic work: standalone or cross-cutting items active this week and which committed epics they support or draw capacity from.
4. Blockers, risks and human approvals needed: open blockers and awaiting_human sign-offs with owner and impact.
5. Next week's focus: next ready deliverables and stories across active epics.

Output 2: Personal and management weekly update (for my manager and direct team, filtered to <your name / owner handle>)
Include only my own activities:
1. Key outcomes landed this week (deliverables I own, reviews/approvals I completed, and key unblocking/leadership work).
2. Active work in progress (my planned deliverables vs unplanned/ad hoc/management time split).
3. Team, capacity or programme watch items (brief summary for my manager, including any private notes from *-personal.md).
4. Escalations or decisions needed from my manager.
5. My focus next week (top 3 to 5 priorities).

Output 3: Next week's refreshed Confluence check-in block
Generate the per-person bullet block (matching docs/templates/weekly-checkin-page.md) listing only non-accepted deliverables that are active or ready to start, carrying this week's one-line summary into each "(was: ...)" prompt. Never include audience: management items here.

Be concise and factual. Flag any deliverable accepted while approval is still draft, any epic whose activities are complete while deliverables remain in_review, and any active deliverable with no update this week.
```

## Report templates

### Output 1: Programme-wide weekly status report template

```markdown
# Weekly Status Report: Q2-FY27 (Week Ending YYYY-MM-DD)

Overall Status: AMBER (2 of 6 committed deliverables accepted; 1 waiting on sign-off; 1 blocked)

## Executive Summary

- Landed this week: D001 (Federation baseline) accepted; D058 (Trace schema) moved to in_review.
- At risk: D041 is blocked on vendor API credentials (WI-012-B1, open 5 days).
- Decisions and approvals needed: Sign-off on D058 by Architecture Lead to unblock D059 next week.

## Committed Deliverables (Q2-FY27)

| Epic | Deliverable | Owner | State | Approval | Approver | Weekly movement / notes |
|---|---|---|---|---|---|---|
| WI-010 Identity Platform | D001 Federation baseline | Jordan | accepted | approved | Security Lead | Moved in_review -> accepted |
| WI-010 Identity Platform | D012 Service token policy | Alex | drafted | approved | Security Lead | Drafted; review booked Tuesday |
| WI-012 API Gateway | D030 Rate-limit spec | Sam | accepted | approved | Platform Lead | Completed week 2 |
| WI-012 API Gateway | D041 Running rate limiter | Sam | planned | approved | Platform Lead | Blocked by WI-012-B1 |
| WI-014 Observability | D058 Trace schema | Sam | in_review | approved | Architecture Lead | All stories done; awaiting sign-off |
| WI-014 Observability | D059 Collector rollout | Alex | planned | approved | Platform Lead | Waiting on D058 |

Quarter baseline progress: 2/6 committed deliverables accepted (33%), 1 in_review, 1 drafted, 2 planned.

## Ad Hoc and Cross-Epic Work

| Work Item | Relates to | Status | Impact this week |
|---|---|---|---|
| WI-025 Shared logging library patch | WI-010, WI-014 | in_progress | Unplanned security fix; ~1.5 days capacity, unblocks D059 |
| WI-026 Q2 leadership briefing deck | Standalone | done | Completed and shared Thursday |

## Blockers, Risks and Approvals Needed

- WI-012-B1 (Blocker, D041): Waiting on vendor sandbox credentials. Owner: Platform Ops. Impact: delays D041 start.
- Approval needed (D058): Review and accept trace schema against quality criteria. Owner: Architecture Lead. Impact: unblocks D059.

## Next Week's Focus

- Close D012 review and move to accepted.
- Unblock WI-012-B1 and decompose D041 into sprint stories.
- Begin D059 once D058 is accepted.
```

### Output 2: Personal and management weekly update template

```markdown
# Weekly Update: <Your Name> (Week Ending YYYY-MM-DD)

## Landed this week
- Closed D001 (Federation baseline): accepted by Security Lead.
- Completed Q2 leadership briefing deck (WI-026) and shared ahead of Friday steering.
- Reviewed D012 service token policy draft with Alex and flagged the rotation-window question for the Security Lead.

## Active work and time split
- Planned deliverables: shifting focus from D001 into D012 review and Q2 capacity check.
- Unplanned / cross-epic / management (~30% of week): coordinated vendor escalation for WI-012-B1 and ran 1:1s plus Q3 hiring calibration.

## Watch items (team and programme)
- D041 is still waiting on Platform Ops for vendor sandbox credentials (5 days); if unresolved by Tuesday I will propose deferring a stretch item from Q2.
- D058 is sitting with Architecture Lead for sign-off; nudged Thursday.

## Escalations / asks for my manager
- None this week (flagging Platform Ops credentials turnaround as an early watch item; will escalate Tuesday if still stuck).

## My focus next week
- Get D012 through Security Lead review and accepted.
- Clear the WI-012-B1 vendor credentials blocker with Platform Ops.
- Run mid-quarter capacity sanity check across active Q2 deliverables before accepting any new ad hoc scope.
```

## Objective RAG rules

Derive status consistently from the files rather than by gut feel:

| Status | Criteria |
|---|---|
| GREEN | Committed deliverables are advancing along the product flow; no open blocker threatens a quarterly commitment; `in_review` sign-offs are within normal turnaround. |
| AMBER | One or more committed deliverables are stalled in `in_review`, delayed by an open blocker, or displaced by unplanned ad hoc work, with a clear recovery path inside the quarter. |
| RED | A committed (`approval: approved`) deliverable is likely to miss the quarter without scope trade-off, extra capacity or immediate leadership escalation. |

## Keeping unplanned work and scope changes visible

Weekly reporting breaks down when unplanned work is either hidden (making committed epics look inexplicably slow) or silently stuffed into committed epics (destroying your baseline):

- Committed baseline vs mid-quarter additions: mark agreed quarter-start deliverables `approval: approved`. Any deliverable added mid-quarter starts as `approval: draft` until formally agreed, so the weekly table shows baseline vs newly added scope at a glance.
- Standalone and cross-epic ad hoc items: keep them in their own `WI-NNN` folder (with optional `related_work_item_ids: [WI-010, WI-014]` when they span epics) and report them in the "Ad Hoc and Cross-Epic Work" table. Leadership sees both why capacity moved and which committed epics benefited.
- Optional snapshot archive: if your organisation expects a written record of weekly reports, save each generated Markdown report under a simple dated path (for example `change/reports/2026-W42-programme.md` and `change/reports/2026-W42-personal.md`) and commit the programme report alongside the week's `progress.yaml` updates.

## Checklist

- [ ] One permanent Confluence check-in page (per-person bullet blocks, active deliverables only) is pinned for the team
- [ ] Raw team updates reconciled into `progress.yaml` and `scope.md` by the agent before generating the reports
- [ ] Private management/people notes kept out of the shared Confluence page (in `*-personal.md` or `audience: management` items)
- [ ] Every committed epic carries the period's `planning_period`, each of its deliverables an `owner`, and baseline deliverables `approval: approved` where the planning bundle adds approval
- [ ] `bin/check.mjs` and `/work status` run before generating the reports
- [ ] Deliverable `state` is reported separately from story/activity completion
- [ ] Both the programme update and your personal/management update are generated from the same reconciled state, with no private leakage
- [ ] Next week's check-in block refreshed automatically and pasted to the top of the Confluence page
