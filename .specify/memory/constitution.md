# CONQUER Constitution — adapter
Version 1.0.0 · 2026-12-16

This file is a routing adapter, not a second decision register. Read the current versions of the canonical sources on the working branch before applying a principle:
- AGENTS.md — Git/CI/deployment and visual QA rules.
- docs/context/VISION.md — product identity, single simulation state, incremental delivery.
- docs/context/DECISIONS.md — approved design and architectural contracts, explicit conflicts.
- docs/context/PROTOCOL.md and PR-WORKFLOW.md — evidence, context updates and Definition of Done.
- docs/context/ROADMAP.md, STATUS.md, BACKLOG.md — current priorities, implementation and requirements.

## Principles
I. Preserve existing subsystem owners, simulation and persistence contracts; no competing engines.
II. Scope is the approved backlog/issue delta. Record unresolved product decisions; do not silently invent them.
III. Start from the live target SHA and inspect relevant code, tests and concurrent PRs.
IV. Acceptance is observable: reproduce failures, verify relevant regressions and browser/Lab when applicable; report non-executed tests.
V. Follow AGENTS.md for branch, CI, PR, deployment and context updates. Spec Kit cannot override it.

## Governance
Resolve conflicts using the canonical protocol and approved owner decisions. Change the canonical documents first if policy changes; amend this adapter only if routing changes. Never use constitution generation to overwrite the Context Pyramid. Do not copy entire canonical documents into this file.
