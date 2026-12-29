# About AI-Assisted Work

Background, vision, and design decisions for the project.

## Overview

AI-Assisted Work provides domain-agnostic AI agents for work management and productivity tasks. This project is designed to be:

- **Reusable** across any domain or project type
- **Installable** skill by skill into any repository, with `bin/skills.mjs`
- **Customizable** for organizational needs
- **Community-driven** with contributions welcome

## Contents

- [Vision](vision.md) - Why this project exists and where it's going
- [Design Decisions](design-decisions.md) - Key decisions and rationale
- [Organization Adoption](organization-adoption.md) - How organizations can adopt and customize
- [Roadmap](roadmap.md) - Development plans

## Relationship to Domain-Specific Projects

AI-Assisted Work holds a domain-agnostic work model, and it stands alone: it depends on no other bundle or ontology, and names none. Any other bundle may build on it, whatever its domain, by extending the work ontology or by using the installer.

```
┌──────────────────────┐   ┌──────────────────────┐   ┌──────────────────────┐
│  A planning bundle   │   │  A research bundle   │   │  Any other bundle    │
└──────────┬───────────┘   └──────────┬───────────┘   └──────────┬───────────┘
           │ may build on             │ may build on             │ may build on
           ▼                          ▼                          ▼
┌────────────────────────────────────────────────────────────────────────────┐
│                             AI-Assisted Work                               │
│       work skill   │   templates   │   work ontology   │   installer       │
└────────────────────────────────────────────────────────────────────────────┘
```
