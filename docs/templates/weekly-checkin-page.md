# Template: weekly check-in page (Confluence)

Copy the block below into one permanent Confluence page (for example `Weekly Check-in: <Programme Name>`) and pin its URL in your team chat. Keep the same URL every week so nobody ever hunts for a new page: prepend the new week at the top and collapse or trim weeks older than a month (git keeps the permanent history).

Before pasting each week, let your agent pre-fill only each person's 1 to 3 active deliverables from your team's deliverables backlog, if a planning bundle keeps one (or `WI-*/progress.yaml`). Every deliverable line starts with its stable backlog identifier (`D001`, `D058`, etc.; `D-001` and `WI-001-D1` are also supported) so the reporting agent matches updates mechanically by ID even if someone shortens or renames the title. Anything without a committed `D###` ID goes under `Unplanned / ad hoc`.

## Recommended layout: per-person bullet blocks (lowest friction)

```markdown
# Weekly Check-in: <Programme Name>

Cutoff: Thursday 16:00.
Rules: 1 to 2 plain lines per item, rough notes are fine, mention any blocker or decision needed. No RAG, no % complete.
Keep each update under its D### deliverable ID; put anything without a committed D### ID under "Unplanned / ad hoc".

---

## Week ending YYYY-MM-DD (Q2-FY27)

### Alex
- D012 Service token policy (was: drafted, review booked Tue):
  - <type update here>
- Unplanned / ad hoc (anything without a committed D### ID):
  - <optional: anything unplanned that ate your week>

### Sam
- D058 Trace schema (was: in_review, waiting on Architecture Lead):
  - <type update here>
- D041 Running rate limiter (was: planned, blocked on vendor creds):
  - <type update here>
- Unplanned / ad hoc (anything without a committed D### ID):
  - <optional>

### <Your Name> (programme deliverables only)
- D001 Federation baseline (was: in_review):
  - <type update here>
- Unplanned / ad hoc (cross-team reviews, unblocking or programme ad hoc):
  - <type update here>

---

## Previous weeks (collapsed / keep last 2 to 4 weeks for quick context)

### Week ending YYYY-MM-DD
- (Move last week's block here when starting a new week, or let the agent carry one-line summaries forward into each "(was: ...)" prompt above.)
```

Note on privacy: keep management-only, people, hiring or sensitive leadership notes off the shared Confluence page. Drop those into a local private file (`change/reports/inputs/<YYYY-WNN>-personal.md`, or a work item tagged `audience: management`) so they feed only your personal and management weekly update.

## Alternative layout: slim 3-column table (when deliverables are co-owned)

Use a table only if multiple people routinely co-own the same deliverable and prefer grouping by deliverable rather than by person. Cap it strictly at 3 columns so it stays fast to edit on a laptop screen:

```markdown
## Week ending YYYY-MM-DD (Q2-FY27)

Cutoff: Thursday 16:00. One plain line in the right column; keep the D### ID intact.

| Deliverable (Owner) | Last week | This week + any blocker |
|---|---|---|
| D012 Service token policy (Alex) | Drafted; review booked Tue | |
| D058 Trace schema (Sam) | In review; waiting on Architecture Lead | |
| D041 Running rate limiter (Sam) | Planned; blocked on vendor creds | |
| Unplanned / ad hoc (Anyone) | Shared logging patch (1.5d) | |
```
