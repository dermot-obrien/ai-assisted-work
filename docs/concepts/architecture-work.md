# Architecture Work Type Guide

This page covers work items with `type: architecture`: what such a work item holds in the work model, how its activities usually run, and what makes its decisions and business case reviewable. It defines no architecture element. What the architecture's elements are, where their documents live, and the standards and diagrams they follow come from whatever architecture framework or practice the workspace uses. This model depends on none, and an activity or epic names what it changes in `element_refs`.

---

## Overview

An architecture work item produces the artefacts that let stakeholders approve a direction and let delivery follow it. It is about what is needed and why (the elements, the decisions, the business case) rather than how one implementation builds it.

Its characteristics:

- Vendor-agnostic at the conceptual level, with products named only where a decision chooses one
- Organised by what the business needs to be able to do, in the terms the workspace's architecture uses
- Suitable for stakeholder review
- Traceable to delivery through decisions and a roadmap

---

## Deliverables

An architecture work item lists its deliverables in `progress.yaml` like any other work item, each with a type. The workspace's architecture practice says which kinds of deliverable it recognises and where each is written; the work item records the path it was written to. The deliverables that recur, whatever the practice:

| Deliverable | What it holds |
|-------------|---------------|
| Architecture documents | The elements the work defines or changes, in the bundle's own format |
| Decision records | Key decisions with the options considered |
| Roadmap | The phases, milestones and dependencies that take the change into delivery |
| Operating model | Team structures, responsibilities, governance and service levels |
| Business case | Costs, benefits and the return on the investment |
| Stakeholder presentation | The case and the ask, for review |
| Diagrams | The views the bundle's diagram standards ask for |

---

## Activity Pattern

Architecture work items usually follow this pattern. Adapt it to the scope.

### Phase 1: Foundation (parallel)

```
A1: Current and target state
    - Review the elements in scope against the bundle's standards
    - Record the current state and the target
A2: Element definitions
    - Write or update the architecture documents the work changes
    - Validate them with the bundle's own checks
A3: Operating model
    - Define team structures, responsibilities and governance
```

### Phase 2: Documentation (depends on Phase 1)

```
A4: Decision records
    Depends on: A1, A2, A3
    - Record each key decision with its options and consequences
A5: Roadmap
    Depends on: A1, A2, A3
    - Define the phases, milestones and success criteria
```

### Phase 3: Business case (can run beside Phase 1)

```
A6: Cost-benefit model
    - Define the cost model, the benefit categories and how each is measured
```

### Phase 4: Synthesis (depends on Phases 2 and 3)

```
A7: Stakeholder presentation
    Depends on: A4, A5, A6
A8: Diagrams
    Depends on: A2, A7 (can be pulled earlier)
```

### Dependency graph

```
A1 ──┬──> A4 (Decisions) ──┐
A2 ──┼──> A5 (Roadmap) ────┼──> A7 (Presentation) ──> A8 (Diagrams)
A3 ──┘                     │
A6 (Cost-benefit) ─────────┘
```

---

## Decision Records

An architecture work item typically produces three to seven decision records. Each one includes:

1. **Context**: why the decision is needed
2. **Options considered**: at least three, with their advantages and drawbacks
3. **Decision**: the option chosen
4. **Consequences**: the positive and negative effects
5. **Compliance**: how it fits the standards and governance that apply

---

## Business Case

| Part | Includes |
|------|----------|
| Cost model | Infrastructure, licensing, people and running costs |
| Benefits | Each benefit's category, how it is measured (baseline and target), and an example |
| Return | The investment and benefit timelines, the payback period, and the sensitivity to key assumptions |

---

## Stakeholder Presentation

| Section | Content |
|---------|---------|
| Summary | The ask, the key benefits, the timeline |
| Business case | The problem, the opportunity, the return |
| Architecture overview | The elements and decisions, using the bundle's diagrams |
| Delivery approach | Phases, milestones, risks |
| Investment and resources | Costs, teams, timeline |
| Recommendation | The ask and the next steps |

Keep the deck in version control as Markdown, and reference the diagrams rather than copying them.

---

## Verification Checklist

Before marking an architecture work item complete:

- [ ] Every deliverable in `progress.yaml` exists at its recorded path
- [ ] The architecture documents pass the workspace's own architecture checks
- [ ] Every key decision has a record, and each record has its options and consequences
- [ ] The roadmap has phases, milestones and dependencies
- [ ] The business case has costs, benefits and a return
- [ ] The presentation is ready for review
- [ ] Every deliverable's quality criteria are met
- [ ] `changes.md` lists every file created or changed

---

## When Not to Use This Guide

It does not apply to development work (code and tests), consultancy work without architecture artefacts, or small updates to existing documents. For solution-level design inside an implementation, follow the workspace's own guidance for that level.
